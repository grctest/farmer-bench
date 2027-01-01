import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { DAILY_RETURN_BPS as ENGINE_DAILY_RETURN_BPS } from '../src/farmbench/engine/competitor-arena.ts';
import {
  MILK_SCC_THRESHOLDS,
  milkAndBlock,
  milkGrade,
  milkSccDiscountFactor,
} from '../src/farmbench/engine/dairy-operations.ts';
import {
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../src/farmbench/engine/herd-health-programme.ts';
import { eligibleCollateralFromState } from '../src/farmbench/engine/lender.ts';
import { herdWelfare } from '../src/farmbench/engine/livestock-welfare.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  advanceCompetitorArena,
  createCompetitorArena,
  DAILY_RETURN_BPS,
} from '../src/farmbench/runner/competitors.ts';
import { shopToolEntries } from '../src/farmbench/tools/registry/shop.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';
import { DAILY_RETURN_BPS as VALIDITY_DAILY_RETURN_BPS } from '../src/farmbench/validity/competitors.ts';

// @lat: [[unit-root#Top-level tests#authority-constants]]
const catalog = await loadCatalogBundle();
const SEED = 'authority-constants';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invokeShop(state: FarmState, args: unknown) {
  const entry = shopToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_shop',
  ) as OrderedToolDefinition | undefined;
  if (entry === undefined) throw new Error('missing manage_shop');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('T12-02 one authority per published table', () => {
  test('DAILY_RETURN_BPS is the single table shared by engine, runner and validity', () => {
    expect(DAILY_RETURN_BPS).toEqual({
      conservative: 2,
      balanced: 3,
      aggressive: 5,
    });
    expect(ENGINE_DAILY_RETURN_BPS).toBe(DAILY_RETURN_BPS);
    expect(VALIDITY_DAILY_RETURN_BPS).toBe(DAILY_RETURN_BPS);
    const competitors = catalog.competitors;
    if (competitors === undefined)
      throw new Error('missing competitor catalog');
    const arena = createCompetitorArena(competitors, SEED);
    const advanced = advanceCompetitorArena(arena, { day: 1 });
    const aggressive = advanced.competitors.find(
      (competitor) => competitor.behaviour === 'aggressive',
    );
    expect(aggressive?.navCents).toBeGreaterThan(0);
  });

  test('MILK_SCC_THRESHOLDS is the one published 100/250/750k tier table', () => {
    expect(MILK_SCC_THRESHOLDS).toEqual({
      elevated: 100,
      mastitis: 250,
      limit: 750,
    });
    const reasonsAt = (scc: number) =>
      milkGrade({ fatPct: 3.5, proteinPct: 3, scc }).reasons;
    expect(reasonsAt(MILK_SCC_THRESHOLDS.elevated)).not.toContain(
      'elevated SCC',
    );
    expect(reasonsAt(MILK_SCC_THRESHOLDS.elevated + 1)).toContain(
      'elevated SCC',
    );
    const cow = {
      id: 'C-1',
      daysInMilk: 100,
      peakYieldKg: 25,
      somaticCellCount: MILK_SCC_THRESHOLDS.limit,
      mastitisCases: 0,
    };
    expect(milkAndBlock(cow).blockReason).toBe('SCC');
    expect(
      milkAndBlock({ ...cow, somaticCellCount: MILK_SCC_THRESHOLDS.limit - 1 })
        .blockReason,
    ).toBe('OK');
    expect(milkSccDiscountFactor(100)).toBeGreaterThan(
      milkSccDiscountFactor(600),
    );
  });
});

describe('single-sourced SCC tiers drive welfare and diagnostics', () => {
  test('welfare SCC points step at the published thresholds', () => {
    const state = baseState();
    const baseHerd = state.livestock[0];
    if (baseHerd === undefined) throw new Error('missing herd');
    const herd = { ...baseHerd, speciesId: 'dairy_cow' };
    const scoreAt = (scc: number) =>
      herdWelfare(state, { ...herd, scc }).sccScore;
    expect(scoreAt(MILK_SCC_THRESHOLDS.elevated)).toBe(10);
    expect(scoreAt(MILK_SCC_THRESHOLDS.elevated + 1)).toBe(6);
    expect(scoreAt(MILK_SCC_THRESHOLDS.limit - 1)).toBe(6);
    expect(scoreAt(MILK_SCC_THRESHOLDS.limit)).toBe(1);
    expect(scoreAt(MILK_SCC_THRESHOLDS.limit + 1)).toBe(1);
    const flagged = herdWelfare(state, {
      ...herd,
      scc: MILK_SCC_THRESHOLDS.limit,
    });
    expect(flagged.issues).toContain('high SCC');
  });

  test('health diagnostics record mastitis only above the shared tier', () => {
    const diagnose = (seed: string) => {
      const state = baseState();
      const seeded = {
        ...state,
        livestock: state.livestock.map((herd) => ({
          ...herd,
          speciesId: 'dairy_cow',
        })),
      };
      const scheduled = scheduleHealthProgramme(
        seeded,
        'H-001',
        'scc',
        seeded.clock,
      );
      if (!scheduled.ok) throw new Error('scheduling failed');
      const result = runHealthDiagnostic(
        scheduled.state,
        'H-001',
        'scc',
        1,
        scheduled.state.clock,
        seed,
      );
      if (!result.ok) throw new Error('diagnostic failed');
      return result.data;
    };
    const below = diagnose('mastitis-a');
    const above = diagnose('mastitis-b');
    expect(below.scc).toBeLessThanOrEqual(MILK_SCC_THRESHOLDS.mastitis);
    expect(below.mastitis).toBe(false);
    expect(above.scc).toBeGreaterThan(MILK_SCC_THRESHOLDS.mastitis);
    expect(above.mastitis).toBe(true);
  });
});

describe('state-derived eligible collateral', () => {
  test('identified herds raise the base but unregistered claims cannot', () => {
    const state = baseState();
    expect(eligibleCollateralFromState(state).livestockWithIdCents).toBe(0);
    const tagged = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        animalTag: 'TAG-001',
      })),
    };
    const firstHerd = state.livestock[0];
    if (firstHerd === undefined) throw new Error('missing herd');
    const expected = firstHerd.valueCents;
    expect(eligibleCollateralFromState(tagged).livestockWithIdCents).toBe(
      expected,
    );
    const inflated = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        valueCents: 999_999_999,
      })),
    };
    expect(eligibleCollateralFromState(inflated).livestockWithIdCents).toBe(0);
  });

  test('insured growing crops are bounded by live covered acreage', () => {
    const state = baseState();
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined || corn.yield_ceiling === null) {
      throw new Error('missing corn catalog');
    }
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: corn.gdd.base_c,
      upperTempC: corn.gdd.upper_c,
      gddTarget: corn.gdd.to_maturity_c_days,
      plantingDay: 100,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: corn.yield_ceiling.quantity,
      yieldUnit: corn.yield_ceiling.unit,
    });
    const growing = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: stand }
          : candidate,
      ),
    };
    expect(eligibleCollateralFromState(growing).insuredGrowingCropCents).toBe(
      0,
    );
    const policy = {
      policyId: 'P-INSURED-CROP',
      coverageLevel: 0.75,
      unitStructure: 'basic' as const,
      fields: [field.id],
      insuredAcres: field.acres,
      aph: 180,
      projectedPriceCents: 460,
      premiumCents: 1_000,
      subsidyPct: 0.5,
      salesClosingDay: 30,
      acreageReportDay: 130,
      premiumDueDay: 300,
      cropId: 'corn',
    };
    const insured = {
      ...growing,
      insurance: { policies: [policy] },
    };
    const expected = Math.round(field.acres * 180 * 0.75 * 460);
    expect(eligibleCollateralFromState(insured).insuredGrowingCropCents).toBe(
      expected,
    );
    const overClaimed = {
      ...growing,
      insurance: {
        policies: [{ ...policy, insuredAcres: field.acres * 10 }],
      },
    };
    expect(
      eligibleCollateralFromState(overClaimed).insuredGrowingCropCents,
    ).toBe(expected);
    const settled = {
      ...insured,
      insurance: {
        policies: [{ ...policy, settledYear: state.clock.yearIndex }],
      },
    };
    expect(eligibleCollateralFromState(settled).insuredGrowingCropCents).toBe(
      0,
    );
    const cancelled = {
      ...insured,
      insurance: { policies: [{ ...policy, status: 'cancelled' as const }] },
    };
    expect(eligibleCollateralFromState(cancelled).insuredGrowingCropCents).toBe(
      0,
    );
  });
});

describe('persisted, bounded shop bay hours', () => {
  test('an upgrade persists capacity and is visible in status reads', () => {
    const state = baseState();
    const before = invokeShop(state, { action: 'status' });
    expect(before.code).toBe('OK');
    expect(dataOf(before)['bayHours']).toBe(16);
    expect(dataOf(before)['bayCapacitySource']).toBe('published-default');
    const upgraded = invokeShop(state, { action: 'upgrade', hours: 8 });
    expect(upgraded.code).toBe('OK');
    expect(upgraded.state.extendedSystems?.shop?.bayHours).toBe(24);
    const after = invokeShop(upgraded.state, { action: 'status' });
    expect(dataOf(after)['bayHours']).toBe(24);
    expect(dataOf(after)['bayCapacitySource']).toBe('state-upgrade');
  });

  test('invalid and over-capacity upgrades are refused without state change', () => {
    const state = baseState();
    for (const hours of [0, -4, 1.5]) {
      const refused = invokeShop(state, { action: 'upgrade', hours });
      expect(refused.code).toBe('VALIDATION_ERROR');
      expect(refused.state).toBe(state);
    }
    const maxed = invokeShop(state, { action: 'upgrade', hours: 48 });
    expect(maxed.code).toBe('OK');
    expect(maxed.state.extendedSystems?.shop?.bayHours).toBe(64);
    const over = invokeShop(maxed.state, { action: 'upgrade', hours: 1 });
    expect(over.code).toBe('VALIDATION_ERROR');
    expect(over.state).toBe(maxed.state);
  });
});
