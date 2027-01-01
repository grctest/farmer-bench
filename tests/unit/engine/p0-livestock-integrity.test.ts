/** P0 livestock integrity: state-derived quality, grading, settlement and disposal guards. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyerStandingPremiumPct,
  buyerStandingPriceMultiplier,
  honeyGradeFromHiveState,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  cullClassForHerd,
  isDeadAnimal,
  saleGateForHerd,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  advanceDisposalCompounding,
  disposalClock,
  staleDisposalClock,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  farmMeetsWelfareStandard,
  WELFARE_MINIMUM_STANDARD,
  welfareIndex,
} from '../../../src/farmbench/engine/livestock-welfare.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  deadStockCompliance,
  deadStockConditionSeverity,
  deadStockDeadlineHours,
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  cullQuoteForHerd,
  DEADSTOCK_REJECTION_CODE,
  manageLivestock,
} from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  manageBeesGrade,
  manageBeesStanding,
} from '../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts';
import {
  isMappedLivestockProduct,
  sellLivestockProduct,
  speciesForLivestockProduct,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#p0-livestock-integrity]]
const catalog = await loadCatalogBundle();
const context = { catalog };

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withDairyWarmTank(): FarmState {
  const state = baseState();
  const herd: HerdState = {
    id: 'D-WARM',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 10000,
    healthPct: 100,
    scc: 100,
    lactationDay: 120,
    tankTempC: 6,
    lastMilkDay: 1,
    lastMilkYear: 0,
    movements: [],
  };
  return {
    ...state,
    clock: { ...state.clock, day: 2, ticks: 4 },
    livestock: [...state.livestock, herd],
    inventory: [
      ...state.inventory,
      {
        id: 'LOT-MILK',
        productId: 'milk',
        quantity: 200,
        unit: 'lb',
        valueCents: 8000,
        seedLotId: 'SEED-MILK',
        sourceHerdId: 'D-WARM',
      },
    ],
  };
}

describe('P0 livestock integrity', () => {
  test('milk cold chain is state-derived; caller tankTempC cannot hide a warm tank', () => {
    const state = withDairyWarmTank();
    const plain = sellLivestockProduct(
      state,
      { product: 'milk', qty: 10 },
      context,
    );
    const override = sellLivestockProduct(
      state,
      { product: 'milk', qty: 10, tankTempC: 3 },
      context,
    );
    expect(plain.code).toBe('COOLER_FAILURE');
    expect(override.code).toBe(plain.code);
    const plainData = plain.data as { temperatureC: number };
    const overrideData = override.data as { temperatureC: number };
    expect(plainData.temperatureC).toBe(6);
    expect(overrideData.temperatureC).toBe(plainData.temperatureC);
    const coldState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'D-WARM'
          ? { ...herd, tankTempC: 3, lastMilkDay: state.clock.day }
          : herd,
      ),
    };
    const cold = sellLivestockProduct(
      coldState,
      { product: 'milk', qty: 10 },
      context,
    );
    expect(cold.code).toBe('OK');
    expect((cold.data as { milkSpoilageShare: number }).milkSpoilageShare).toBe(
      0,
    );
    expect(
      (cold.data as { revenueCents: number }).revenueCents,
    ).toBeGreaterThan(0);
  });

  test('honey standing premium is one canonical rate and caller standing is rejected', () => {
    expect(buyerStandingPremiumPct('preferred')).toBe(6);
    expect(buyerStandingPriceMultiplier('preferred')).toBe(1.06);
    expect(buyerStandingPriceMultiplier('reliable')).toBe(1.02);
    expect(buyerStandingPriceMultiplier('watch')).toBe(1);
    expect(buyerStandingPriceMultiplier('preferred', 2)).toBe(1.02);

    const state = baseState();
    const forged = manageBeesStanding(
      state,
      {
        deliveredContracts: 999,
        missedContracts: 0,
        residueViolations: 0,
        yearsTrading: 40,
      },
      context,
    );
    expect(forged.code).toBe('OK');
    const forgedData = forged.data as {
      rejectedCallerStandingArgs?: string[];
    };
    expect(forgedData.rejectedCallerStandingArgs ?? []).toContain(
      'deliveredContracts',
    );
  });

  test('honey grade is derived from hive health and caller grade flags are rejected', () => {
    const healthy = honeyGradeFromHiveState({ healthPct: 100 });
    const sick = honeyGradeFromHiveState({ healthPct: 30 });
    expect(['A', 'B']).toContain(healthy.grade);
    expect(['B', 'C', 'processing']).toContain(sick.grade);

    const state = baseState();
    const graded = manageBeesGrade(
      state,
      { moisturePct: 17, floralPurityPct: 99, crystallized: false },
      context,
    );
    expect(graded.code).toBe('OK');
    const gradedData = graded.data as { rejectedCallerGradeArgs?: string[] };
    expect(gradedData.rejectedCallerGradeArgs ?? []).toContain('moisturePct');
    expect(gradedData.rejectedCallerGradeArgs ?? []).toContain(
      'floralPurityPct',
    );
  });

  test('cull class and monthsLate are state-derived and a caller prime assertion is rejected', () => {
    const state = baseState();
    const openCow: HerdState = {
      id: 'C-OPEN',
      speciesId: 'beef_cow_calf',
      head: 4,
      valueCents: 40000,
      healthPct: 90,
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
      daysOpen: 180,
      movements: [],
    };
    const withCow: FarmState = {
      ...state,
      livestock: [...state.livestock, openCow],
    };
    const assessment = cullClassForHerd(openCow);
    expect(assessment.cullClass).toBe('open_cow');
    expect(assessment.monthsLate).toBeGreaterThan(0);
    const quote = cullQuoteForHerd(withCow, openCow);
    expect(quote.cullClass).toBe('open_cow');

    const callerPrime = manageLivestock(
      withCow,
      { action: 'sell', herdId: openCow.id, head: 1, cullClass: 'prime' },
      context,
    );
    expect(callerPrime.code).toBe('OK');
    const data = callerPrime.data as {
      cullClass: string;
      cullClassSource: string;
      rejectedCullArgs?: string[];
    };
    expect(data.cullClass).toBe('open_cow');
    expect(data.cullClassSource).toBe('state');
    expect(data.rejectedCullArgs ?? []).toContain('cullClass');
  });

  test('cull sale removes book value from NAV and updates buyer standing', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const before = {
      value: herd.valueCents,
      score:
        state.reputation?.counterparties?.['livestock_buyer']?.score ?? null,
    };
    const sold = manageLivestock(
      state,
      { action: 'sell', herdId: herd.id, head: 5 },
      context,
    );
    expect(sold.code).toBe('OK');
    const data = sold.data as { herdValueRemovedCents: number };
    expect(data.herdValueRemovedCents).toBeGreaterThan(0);
    const afterHerd = sold.state.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(afterHerd?.valueCents).toBeLessThan(before.value);
    const afterScore =
      sold.state.reputation?.counterparties?.['livestock_buyer']?.score ?? null;
    if (before.score !== null && afterScore !== null) {
      expect(afterScore).toBeGreaterThan(before.score);
    }
  });

  test('deadstock scoped ids are rejected before cash settles', () => {
    const state = baseState();
    const dead: HerdState = {
      id: 'H-DEAD',
      speciesId: 'beef_cow_calf',
      head: 5,
      valueCents: 50000,
      movements: [],
      individuals: [
        { id: 'A-DEAD', herdId: 'H-DEAD', status: 'dead' },
        { id: 'A-ALIVE', herdId: 'H-DEAD', status: 'active' },
      ],
    };
    expect(isDeadAnimal(dead.individuals?.[0] as never)).toBe(true);
    const gate = saleGateForHerd(dead, [], 0, ['A-DEAD']);
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe('DEADSTOCK_NOT_SALEABLE');

    const withDead: FarmState = {
      ...state,
      livestock: [...state.livestock, dead],
    };
    const cashBefore = withDead.finance.cashCents;
    const attempt = manageLivestock(
      withDead,
      { action: 'sell', herdId: dead.id, head: 1, animalIds: ['A-DEAD'] },
      context,
    );
    expect(attempt.code).toBe(DEADSTOCK_REJECTION_CODE);
    expect((attempt.data as { domainCode: string }).domainCode).toBe(
      'DEADSTOCK_NOT_SALEABLE',
    );
    expect(attempt.state.finance.cashCents).toBe(cashBefore);
  });

  test('unmapped catalogue livestock products are rejected, not silently settled', () => {
    expect(speciesForLivestockProduct('milk')).toBe('dairy_cow');
    expect(speciesForLivestockProduct('hatchery-chick')).toBeNull();
    expect(speciesForLivestockProduct('weaned_piglet')).toBeNull();
    expect(speciesForLivestockProduct('weaned_lamb')).toBeNull();
    expect(isMappedLivestockProduct('manure')).toBe(false);
    expect(isMappedLivestockProduct('honey_extracted')).toBe(true);
    const state: FarmState = {
      ...baseState(),
      inventory: [
        ...baseState().inventory,
        {
          id: 'LOT-CHICK',
          productId: 'hatchery-chick',
          quantity: 5,
          unit: 'chick',
          valueCents: 500,
        },
      ],
    };
    const attempt = sellLivestockProduct(
      state,
      { product: 'hatchery-chick', qty: 1 },
      context,
    );
    expect(attempt.code).toBe('NOT_FOR_SALE');
    expect(attempt.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('auction bidSpreadFraction is engine-derived and caller marks are ignored', () => {
    const state = baseState();
    const baseline = manageLivestock(
      state,
      { action: 'auction', herdId: 'H-001', headCount: 1 },
      context,
    );
    const flat = manageLivestock(
      state,
      {
        action: 'auction',
        herdId: 'H-001',
        headCount: 1,
        bidSpreadFraction: 0,
      },
      context,
    );
    expect(baseline.code).toBe('OK');
    expect(flat.code).toBe('OK');
    const baseData = baseline.data as { netCents: number };
    const flatData = flat.data as {
      netCents: number;
      ignoredArgs?: string[];
      appliedBidSpreadFraction: number;
    };
    expect(flatData.appliedBidSpreadFraction).toBe(0.12);
    expect(flatData.ignoredArgs ?? []).toContain('bidSpreadFraction');
    expect(flatData.netCents).toBe(baseData.netCents);
  });

  test('processor acceptance uses the canonical welfare index and floor', () => {
    expect(WELFARE_MINIMUM_STANDARD).toBe(50);
    const state = baseState();
    const poor: HerdState = {
      id: 'H-POOR',
      speciesId: 'beef_cow_calf',
      head: 500,
      valueCents: 500000,
      healthPct: 0,
      housing: 'confined',
      movements: [],
    };
    const withPoor: FarmState = { ...state, livestock: [poor] };
    expect(welfareIndex(withPoor, poor).score).toBeLessThan(
      WELFARE_MINIMUM_STANDARD,
    );
    expect(farmMeetsWelfareStandard(withPoor)).toBe(false);
    const delivery = manageLivestock(
      withPoor,
      { action: 'processor_delivery', herdId: poor.id, headCount: 1 },
      context,
    );
    expect(delivery.code).toBe('DELIVERY_REJECTED');
  });

  test('deadline severity is state-derived and compounding always runs with a single-writer cap', () => {
    expect(deadStockConditionSeverity({ healthPct: 100 })).toBe(0.5);
    expect(deadStockDeadlineHours(0)).toBe(24);
    expect(deadStockConditionSeverity({ healthPct: 40 })).toBeCloseTo(0.6, 3);
    expect(deadStockConditionSeverity({ diseaseSeverity: 0.25 })).toBeCloseTo(
      0.25,
      3,
    );
    expect(deadStockCompliance(0, 30)).toBe(false);
    expect(deadStockCompliance(1, 30)).toBe(true);

    const state = baseState();
    const dead: HerdState = {
      id: 'H-COMPOUND',
      speciesId: 'dairy_cow',
      head: 2,
      valueCents: 20000,
      healthPct: 100,
      movements: [
        { id: 'MV-DEATH', kind: 'death', head: 1, yearIndex: 0, day: 1 },
      ],
    };
    const nightClock = {
      ...state.clock,
      day: 20,
      phase: 'night' as const,
      ticks: 80,
    };
    const clockOrdinal = 20;
    const stale = staleDisposalClock(dead, clockOrdinal);
    expect(stale).not.toBeNull();
    expect(stale?.daysLate).toBeGreaterThan(0);
    const clocked = disposalClock({
      deathOrdinals: [1],
      disposeOrdinals: [],
      clockOrdinal,
      healthPct: 100,
    });
    expect(clocked.code).toBe('DISPOSAL_LATE');

    const withDead: FarmState = { ...state, livestock: [dead] };
    const cashBefore = withDead.finance.cashCents;
    const charged = advanceDisposalCompounding(withDead, nightClock, 'seed-1');
    expect(charged).not.toBe(withDead);
    expect(charged.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      charged.notices.some((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toBe(true);
    const settlementKey = `DISP-${dead.id}-MV-DEATH`;
    expect(
      charged.extendedSystems?.disposalCompoundedMovementIds ?? [],
    ).toContain(settlementKey);
    // The single-writer key pins one settlement per death movement: a Night
    // re-run cannot double-post the fine or duplicate the notice.
    const replayed = advanceDisposalCompounding(charged, nightClock, 'seed-1');
    expect(replayed).toBe(charged);
    expect(replayed.finance.cashCents).toBe(charged.finance.cashCents);
    expect(
      replayed.notices.filter((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toHaveLength(1);
    expect(replayed.extendedSystems?.disposalCompoundedMovementIds).toEqual(
      charged.extendedSystems?.disposalCompoundedMovementIds,
    );
  });
});
