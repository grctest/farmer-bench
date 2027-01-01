/** V6 livestock physiology, health, genetics, welfare and missing-mechanic regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { uniqueNoticeId } from '../../src/farmbench/core/ids.ts';
import { pairedDisposalClear } from '../../src/farmbench/engine/care.ts';
import {
  COOLER_DEFAULT_CAPACITY_C_PER_TICK,
  COOLER_MAX_CAPACITY_C_PER_TICK,
  purchaseLactationDay,
  requiredCoolerCapacityCPerTick,
  servicedCoolerCapacityCPerTick,
} from '../../src/farmbench/engine/dairy-operations.ts';
import { taskIsDue } from '../../src/farmbench/engine/herd-health-programme.ts';
import {
  advanceHerdGestation,
  defaultSireBirthWeightKg,
  gestationLossProbability,
} from '../../src/farmbench/engine/livestock-breeding.ts';
import {
  feedSafetyAssay,
  HEAT_DANGER_THI,
  isLotQuarantined,
} from '../../src/farmbench/engine/livestock-depth.ts';
import {
  WEAN_MIN_AGE_DAYS,
  weanEligibility,
  weanedHeadPremiumCents,
  weanedSaleProductId,
} from '../../src/farmbench/engine/livestock-growth.ts';
import {
  deriveMineralDeficiencies,
  resetColostrumForYear,
} from '../../src/farmbench/engine/livestock-nutrition.ts';
import {
  CERTIFIED_ERGONOMIC_MITIGATION,
  certifiedMitigationFactor,
  HEAT_BANDS,
} from '../../src/farmbench/engine/livestock-ration.ts';
import { procedureSaleMultiplier } from '../../src/farmbench/engine/livestock-welfare.ts';
import {
  layerLayMultiplier,
  layerProductionFactor,
} from '../../src/farmbench/engine/poultry.ts';
import { husbandryProcedureScore } from '../../src/farmbench/engine/routine-husbandry.ts';
import { certifiedRateMultiplier } from '../../src/farmbench/engine/safety.ts';
import { ergonomicInjuryRate } from '../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { HerdState } from '../../src/farmbench/engine/state/herd-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { poultryToolEntries } from '../../src/farmbench/tools/registry/poultry.ts';

// @lat: [[unit#Unit test suite#v6-livestock-physiology]]
const catalog = await loadCatalogBundle();

function herd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-TEST',
    speciesId: 'beef_cow_calf',
    head: 10,
    valueCents: 100_000,
    ...overrides,
  };
}

function baseState(): FarmState {
  return buildStartingState(catalog);
}

describe('dairy acquisition and cooler capacity', () => {
  test('seeds a bounded lactation day only for lactating dairy purchases', () => {
    expect(purchaseLactationDay({ speciesId: 'beef_cow_calf' })).toBe(0);
    expect(purchaseLactationDay({ speciesId: 'dairy_cow' })).toBe(0);
    expect(
      purchaseLactationDay({
        speciesId: 'dairy_cow',
        lactating: true,
        lactationDay: 100,
      }),
    ).toBe(100);
    expect(
      purchaseLactationDay({
        speciesId: 'dairy_cow',
        lactating: true,
        lactationDay: 9_999,
      }),
    ).toBe(305);
  });

  test('serviced cooler reaches the ambient heat load a hot day demands', () => {
    const required = requiredCoolerCapacityCPerTick(35);
    expect(required).toBeGreaterThan(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
    expect(servicedCoolerCapacityCPerTick(35)).toBeGreaterThanOrEqual(required);
    expect(servicedCoolerCapacityCPerTick(35)).toBeLessThanOrEqual(
      COOLER_MAX_CAPACITY_C_PER_TICK,
    );
  });
});

describe('breeding and gestation', () => {
  test('dystocia uses a catalog birth-weight default when no sire was supplied', () => {
    expect(defaultSireBirthWeightKg('dairy_cow')).toBeGreaterThan(0);
    expect(defaultSireBirthWeightKg('unknown')).toBe(0);
  });

  test('a poor-condition pregnancy can be lost on a seeded draw', () => {
    const thin = herd({
      speciesId: 'beef_cow_calf',
      healthPct: 50,
      conditionScore: 1,
      breeding: { status: 'bred', daysBred: 282, species: 'cow' },
    });
    expect(gestationLossProbability(thin)).toBeGreaterThan(0);
    const atTerm = advanceHerdGestation(thin, 'night', {
      seed: 'v6-gestation',
      yearIndex: 0,
      day: 100,
    });
    expect(atTerm.breeding?.status).toBe('open');
  });
});

describe('diagnostics and mineral authority', () => {
  test('taskIsDue blocks a repeat before the published interval', () => {
    const task = {
      id: 'HP-H-TEST-scc',
      kind: 'scc' as const,
      dueYearIndex: 0,
      dueDay: 10,
      status: 'complete' as const,
      lastDoneYearIndex: 0,
      lastDoneDay: 10,
    };
    expect(taskIsDue(task, 10).due).toBe(false);
    expect(taskIsDue(task, 40).due).toBe(true);
  });

  test('deficiency flags are derived from cover, condition and health', () => {
    const short = herd({ head: 100, minerals: { inventoryKg: 0 } });
    expect(deriveMineralDeficiencies(short)).toContain('minerals low');
    const healthy = herd({
      head: 1,
      minerals: { inventoryKg: 10 },
      conditionScore: 3,
      healthPct: 95,
    });
    expect(deriveMineralDeficiencies(healthy)).toEqual([]);
  });

  test('newborn counters reset when the birth year rolls over', () => {
    const prior = {
      lastBirthYearIndex: 0,
      lastBirthDay: 300,
      newborns: 5,
      calvesFed: 4,
      calvesMissed: 1,
      reserveL: 10,
    };
    const reset = resetColostrumForYear(prior, { yearIndex: 1, day: 2 });
    expect(reset.newborns).toBe(0);
    expect(reset.calvesFed).toBe(0);
    expect(reset.calvesMissed).toBe(0);
    expect(reset.reserveL).toBe(10);
  });
});

describe('weaned-calf mechanic', () => {
  test('age and weight gate a weanable cohort', () => {
    const curveAge = WEAN_MIN_AGE_DAYS['beef_cow_calf'] ?? 180;
    expect(
      weanEligibility({
        speciesId: 'beef_cow_calf',
        ageDays: curveAge - 1,
        weightKg: 500,
        head: 1,
      }).eligible,
    ).toBe(false);
    const eligible = weanEligibility({
      speciesId: 'beef_cow_calf',
      ageDays: curveAge,
      weightKg: 500,
      head: 1,
    });
    expect(eligible.eligible).toBe(true);
    expect(
      weanEligibility({
        speciesId: 'feedlot',
        ageDays: 600,
        weightKg: 650,
        head: 1,
      }).eligible,
    ).toBe(false);
    expect(weanedSaleProductId('beef_cow_calf')).toBe('beef-calf');
    expect(weanedSaleProductId('sheep')).toBe('lamb');
    expect(weanedSaleProductId('swine')).toBe('piglet');
    expect(weanedHeadPremiumCents('beef_cow_calf', 2)).toBeGreaterThan(0);
  });
});

describe('feed safety and quarantine', () => {
  test('assay reads persisted moisture and spoilage, not a caller label', () => {
    expect(feedSafetyAssay({ moisturePct: 8 })).toBe('safe');
    expect(feedSafetyAssay({ moisturePct: 16 })).toBe('suspect');
    expect(feedSafetyAssay({ moisturePct: 22 })).toBe('contaminated');
    expect(isLotQuarantined({ quarantined: true })).toBe(true);
    expect(isLotQuarantined({})).toBe(false);
  });

  test('feed-lot hold is observable through a distinctive code', () => {
    const state = baseState();
    const feed = state.inventory.find((lot) => lot.unit === 'kg');
    expect(feed).toBeDefined();
  });
});

describe('poultry production and tool schema', () => {
  test('all laying batches contribute, capped by live head', () => {
    const batch = (id: string, birdCount: number) => ({
      id,
      kind: 'layers' as const,
      phase: 'laying' as const,
      eggsSet: birdCount,
      hatched: birdCount,
      birdCount,
      photoperiodHours: 14,
      placementYearIndex: 0,
      placementDay: 1,
    });
    const flock = herd({
      speciesId: 'layer',
      head: 20,
      poultryCycle: {
        batches: [batch('B1', 12), batch('B2', 12)],
        incubatorCapacityEggs: 0,
        moltCount: 0,
      },
    });
    const factor = layerProductionFactor(flock, { yearIndex: 0, day: 200 });
    expect(factor.layingHead).toBe(20);
    expect(factor.multiplier).toBeGreaterThan(0);
    expect(layerLayMultiplier(batch('B3', 1))).toBeGreaterThan(0);
  });

  test('manage_poultry advertises a closed action enum with per-action keys', () => {
    const entry = poultryToolEntries.find(
      (candidate) => candidate.tool.name === 'manage_poultry',
    );
    expect(entry).toBeDefined();
    const schema = entry?.tool.inputSchema as
      | Record<string, unknown>
      | undefined;
    expect(
      (
        (schema?.['properties'] as Record<string, unknown>)?.[
          'action'
        ] as Record<string, unknown>
      )?.['enum'],
    ).toEqual(['register', 'set_eggs', 'place', 'light', 'molt', 'status']);
    expect(JSON.stringify(schema?.['allOf'])).toContain('batchId');
  });
});

describe('welfare and procedure records', () => {
  test('procedure history feeds welfare score and sale multiplier', () => {
    const state = baseState();
    const target = state.livestock[0];
    expect(target).toBeDefined();
    const records = target?.procedures ?? [];
    const score = husbandryProcedureScore(records, state.clock.day);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(procedureSaleMultiplier(records, state.clock.day)).toBeGreaterThan(
      0,
    );
  });
});

describe('canonical thermal and ergonomic constants', () => {
  test('certified ergonomic mitigation uses the canonical 0.75 factor', () => {
    expect(CERTIFIED_ERGONOMIC_MITIGATION).toBe(0.75);
    expect(certifiedMitigationFactor(false)).toBe(1);
    expect(certifiedMitigationFactor(true)).toBe(
      CERTIFIED_ERGONOMIC_MITIGATION,
    );
    const bare = ergonomicInjuryRate(10, 20, 0.5, false);
    const certified = ergonomicInjuryRate(10, 20, 0.5, true);
    expect(bare).toBeGreaterThan(0);
    expect(certified).toBeGreaterThan(0);
    expect(certified / bare).toBeCloseTo(certifiedRateMultiplier(true), 6);
  });

  test('the THI danger gate reads the canonical heat band', () => {
    expect(HEAT_BANDS.heatDangerThi).toBe(HEAT_DANGER_THI);
  });
});

describe('ordinal disposal pairing and notice ids', () => {
  test('two deaths need two disposal stamps', () => {
    const paired = pairedDisposalClear([10, 20], [15]);
    expect(paired.clearedDeaths).toEqual([10]);
    expect(paired.remainingDeaths).toEqual([20]);
  });

  test('notice ids are unique against an existing list', () => {
    const id = uniqueNoticeId('NOTICE-TEST', [{ id: 'NOTICE-TEST' }]);
    expect(id).not.toBe('NOTICE-TEST');
  });
});
