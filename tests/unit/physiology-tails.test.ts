/** Focused paired regressions for crop/livestock/bee physiology tails. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createApiarySystem,
  SMOKE_TAINT_MITIGATION_PCT,
  winterFeedRationKg,
} from '../../src/farmbench/engine/bees.ts';
import { settleApiaryWinterAndStorage } from '../../src/farmbench/engine/bees-winter-storage.ts';
import {
  calibratedWinterRationKg,
  winterLossFraction,
} from '../../src/farmbench/engine/calibrated-livestock.ts';
import {
  COOLER_DEFAULT_CAPACITY_C_PER_TICK,
  requiredCoolerCapacityCPerTick,
  servicedCoolerCapacityCPerTick,
} from '../../src/farmbench/engine/dairy-operations.ts';
import {
  advanceForageNight,
  DROUGHT_WITHER_SHARE_PER_DAY,
  setPastureAcres,
  witherGrazedForage,
} from '../../src/farmbench/engine/forage.ts';
import {
  BEDDING_DRY_DAYS,
  effectiveWaterHeated,
  FLY_WINDOW_DAYS,
  footbathOrdinalFor,
  herdDiscipline,
  recordFootbath,
  winterBeddingShortfall,
} from '../../src/farmbench/engine/livestock-husbandry.ts';
import {
  DISPOSAL_METHODS,
  predationRiskView,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock-bees.ts';

// @lat: [[unit#Unit test suite#physiology-tails]]
const catalog = await loadCatalogBundle();

function beeState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 80,
          population: 20_000,
          honeyKg: 0,
          miteLevel: 0,
        },
        valueCents: 25_000,
      },
    ],
    inventory: [
      ...base.inventory,
      {
        id: 'INV-SYRUP-TAIL',
        productId: 'sugar-syrup',
        quantity: 100,
        unit: 'kg',
        valueCents: 10_000,
        grade: null,
      },
    ],
  };
}

describe('livestock cold and water discipline', () => {
  test('bedding dry window has one published basis', () => {
    expect(BEDDING_DRY_DAYS).toBe(7);
    const fresh = winterBeddingShortfall({
      speciesId: 'sheep',
      beddingAgeDays: BEDDING_DRY_DAYS,
      tMinC: -4,
    });
    const stale = winterBeddingShortfall({
      speciesId: 'sheep',
      beddingAgeDays: BEDDING_DRY_DAYS + 1,
      tMinC: -4,
    });
    expect(fresh.active).toBe(false);
    expect(stale.active).toBe(true);
    expect(
      winterBeddingShortfall({
        speciesId: 'sheep',
        beddingAgeDays: 30,
        tMinC: 12,
      }).active,
    ).toBe(false);
  });

  test('careful bedding beats a shortfall for a ruminant at the same weather', () => {
    const baseHerd = {
      id: 'H-SHEEP',
      speciesId: 'sheep',
      head: 20,
      valueCents: 100_000,
      shelterKind: 'barn' as const,
      daysSinceBirth: 0,
    };
    const input = {
      seed: 'physiology-bedding',
      day: 20,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: 20,
    };
    const careful = herdDiscipline(
      {
        ...baseHerd,
        care: {
          lastBeddingYearIndex: 0,
          lastBeddingDay: 18,
          recentTasks: [],
        },
      },
      input,
    );
    const control = herdDiscipline(
      {
        ...baseHerd,
        care: {
          lastBeddingYearIndex: 0,
          lastBeddingDay: 1,
          recentTasks: [],
        },
      },
      input,
    );
    expect(careful.healthPenalty).toBeLessThan(control.healthPenalty);
    expect(careful.gainMultiplier).toBeGreaterThan(control.gainMultiplier);
  });

  test('one heating authority honours herd, housing and water-ops levers', () => {
    const herd = {
      id: 'H-1',
      paddockId: 'P-1',
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: false },
    };
    expect(effectiveWaterHeated({ herd })).toBe(false);
    expect(
      effectiveWaterHeated({
        herd: {
          ...herd,
          waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
        },
      }),
    ).toBe(true);
    expect(
      effectiveWaterHeated({
        herd,
        paddocks: [{ id: 'P-1', waterHeated: true }],
      }),
    ).toBe(true);
    expect(
      effectiveWaterHeated({
        herd,
        paddocks: [{ id: 'P-OTHER', waterHeated: true }],
      }),
    ).toBe(false);
    expect(
      effectiveWaterHeated({ herd, waterOps: { heatedTroughs: ['H-1'] } }),
    ).toBe(true);
  });

  test('fly control is a 90-day window with a resettable footbath stamp', () => {
    expect(FLY_WINDOW_DAYS).toBe(90);
    const herd = {
      id: 'H-FLY',
      speciesId: 'sheep',
      head: 10,
      valueCents: 10_000,
    };
    expect(footbathOrdinalFor(herd)).toBeNull();
    const stamped = recordFootbath(herd, {
      yearIndex: 1,
      day: 10,
      phase: 'night' as const,
      ticks: 375,
    });
    expect(footbathOrdinalFor(stamped)).toBe(375);
    expect(
      footbathOrdinalFor(
        recordFootbath(stamped, {
          yearIndex: 1,
          day: 40,
          phase: 'night' as const,
          ticks: 405,
        }),
      ),
    ).toBe(405);
  });

  test('a serviced cooler meets the live heat load', () => {
    const required = requiredCoolerCapacityCPerTick(35);
    expect(required).toBeGreaterThan(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
    expect(servicedCoolerCapacityCPerTick(35)).toBeGreaterThanOrEqual(required);
  });
});

describe('forage and predation tails', () => {
  test('drought withers standing grazed forage and acreage writes are bounded', () => {
    expect(witherGrazedForage(100, false)).toBe(100);
    expect(witherGrazedForage(100, true)).toBeLessThan(100);
    expect(DROUGHT_WITHER_SHARE_PER_DAY).toBeGreaterThan(0);
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    expect(field).toBeDefined();
    if (field === undefined) return;
    const written = setPastureAcres(state, field.id, field.acres * 4);
    expect(written.fields[0]?.pastureAcres).toBe(field.acres);
    expect(setPastureAcres(state, 'MISSING', 5)).toBe(state);
    const droughtState = setPastureAcres(
      {
        ...state,
        fields: state.fields.map((candidate, index) =>
          index === 0 ? { ...candidate, forageKgHa: 100 } : candidate,
        ),
        climate: {
          ...state.climate,
          regime: {
            id: 'DROUGHT-TAIL',
            regimeId: 'drought-tail',
            kind: 'drought',
            startedYearIndex: 0,
            startedDay: 1,
            endsYearIndex: 1,
            endsDay: 365,
            severity: 1,
          },
        },
        extendedSystems: {
          ...state.extendedSystems,
          forage: {
            fields: [
              {
                fieldId: field.id,
                cropId: 'alfalfa',
                cutYearIndex: 0,
                cutDay: 1,
                moisturePct: 18,
                qualityPct: 90,
                rainHits: 0,
                status: 'baled',
              },
            ],
            lots: [],
            tests: [],
          },
        },
      },
      field.id,
      5,
    );
    const withered = advanceForageNight(
      droughtState,
      { ...droughtState.clock, phase: 'night' },
      'drought-wither-tail',
    );
    expect(withered.fields[0]?.forageKgHa).toBeLessThan(100);
  });

  test('predation risk is observable and disposal method maps disease correctly', () => {
    const state = buildStartingState(catalog);
    const views = predationRiskView(state, 'predation-tail');
    expect(Array.isArray(views)).toBe(true);
    expect(DISPOSAL_METHODS.render.diseaseFactor).toBeLessThan(
      DISPOSAL_METHODS.bury.diseaseFactor,
    );
    expect(DISPOSAL_METHODS.compost.diseaseFactor).toBeLessThan(
      DISPOSAL_METHODS.bury.diseaseFactor,
    );
  });
});

describe('bee winter and smoke tails', () => {
  test('one ration basis is shared by engine and feed tool', async () => {
    expect(catalog.apiary.colony.winter_feed_target_kg).toBeCloseTo(
      calibratedWinterRationKg(),
      1,
    );
    expect(
      winterFeedRationKg(catalog.apiary.colony.winter_feed_target_kg),
    ).toBe(catalog.apiary.colony.winter_feed_target_kg);
    expect(winterFeedRationKg(undefined)).toBe(calibratedWinterRationKg());
    const state = beeState();
    const colony = state.apiary[0];
    expect(colony).toBeDefined();
    if (colony === undefined) return;
    const syrup = state.inventory.find(
      (lot) => lot.productId === 'sugar-syrup',
    );
    expect(syrup).toBeDefined();
    if (syrup === undefined) return;
    const result = manageBees(
      state,
      {
        action: 'feed',
        colonyId: colony.colony.id,
        inventoryLotId: syrup.id,
        quantityKg: 2,
      },
      { seed: 'ration-parity', catalog },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { winterRationKg?: number }).winterRationKg).toBe(
      winterFeedRationKg(catalog.apiary.colony.winter_feed_target_kg),
    );
  });

  test('feeding before the day-365 draw changes winter survivors', async () => {
    const apiarySystem = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        annual_queen_failure_probability: 0,
      },
    });
    const base = buildStartingState(catalog);
    const colonies = Array.from({ length: 16 }, (_, index) => ({
      id: `B-${String(index + 1).padStart(3, '0')}`,
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0,
      waterL: 960,
    }));
    function winterState(wellFed: boolean): FarmState {
      const deficit = wellFed ? 0 : 15;
      const syrupReserveKg = wellFed ? 40 : 0;
      return {
        ...base,
        apiary: colonies.map((colony) => ({
          colony,
          valueCents: 25_000,
          winterFeedDeficitKg: deficit,
          syrupReserveKg,
          syrupReserveValueCents: syrupReserveKg * 100,
        })),
      };
    }
    const seed = 'def-probe-2';
    const run = (wellFed: boolean) =>
      apiarySystem.run(winterState(wellFed), {
        completedClock: {
          yearIndex: 0,
          day: 365,
          phase: 'night',
          ticks: 1_459,
        },
        seed,
      });
    const starved = run(false);
    const fedResult = run(true);
    expect(fedResult.apiary.length).toBeGreaterThan(starved.apiary.length);
    expect(
      winterLossFraction({ feedDeficitKg: 15, rationKg: 15 }),
    ).toBeGreaterThan(winterLossFraction({ feedDeficitKg: 0, rationKg: 15 }));
  });

  test('day-60 pollination offers project the current bloom year', () => {
    const base = beeState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 2, day: 60 },
    };
    const result = manageApiaryContracts(
      state,
      { action: 'offers' },
      { seed: 'pollination-tail', catalog },
    );
    const offers = (
      result.data as { offers?: readonly { yearIndex: number }[] }
    ).offers;
    expect(offers?.length).toBeGreaterThan(0);
    expect(offers?.every((offer) => offer.yearIndex === 2)).toBe(true);
  });

  test('a smoke-taint mitigation lever lifts the state-derived grade', async () => {
    const state = beeState();
    const colony = state.apiary[0];
    expect(colony).toBeDefined();
    if (colony === undefined) return;
    const tainted: FarmState = {
      ...state,
      apiary: state.apiary.map((entry, index) =>
        index === 0 ? { ...entry, smokeTaintPct: 60 } : entry,
      ),
    };
    const cleaned = manageBees(tainted, {
      action: 'clean_storage',
      colonyId: colony.colony.id,
    });
    expect(cleaned.code).toBe('OK');
    expect(cleaned.state.apiary[0]?.smokeTaintPct).toBe(
      60 - SMOKE_TAINT_MITIGATION_PCT,
    );
    expect(cleaned.state.finance.cashCents).toBeLessThan(
      tainted.finance.cashCents,
    );
    const stored = manageBees(tainted, {
      action: 'storage',
      smokeTaintPct: 0,
    });
    expect((stored.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'smokeTaintPct',
    );
  });

  test('settlement consumes the deficit only after the loss draw', () => {
    const colony = {
      id: 'B-002',
      healthPct: 80,
      population: 10_000,
      honeyKg: 0,
      miteLevel: 0,
    };
    const entry = {
      colony,
      valueCents: 10_000,
      storageTempC: 15,
      storageHumidityPct: 55,
      storageDays: 0,
    };
    const settled = settleApiaryWinterAndStorage({
      day: 365,
      night: true,
      colony,
      entry,
      syrupReserveKg: 0,
      winterFeedDeficitKg: 15,
      starvationTicks: 0,
      calibratedRationKg: 15,
      winterPhaseCount: 736,
      inNectarSeason: false,
      smokeIndex: 0,
      wx: {
        day: 365,
        tMaxC: 5,
        tMinC: -2,
        precipMm: 0,
        et0Mm: 0,
        solarMj: 5,
        windMs: 2,
        windDirectionDeg: 0,
        relativeHumidityPct: 60,
      },
      blooming: false,
      nectarSeasonStartDay: 60,
      bloomActive: false,
      starvationGraceTicks: 28,
      starvationHealthPerTick: 0.25,
      smokeTaintOnsetIndex: 60,
    });
    expect(settled.colony.population).toBeLessThan(10_000);
    expect(settled.winterFeedDeficitKg).toBe(0);
  });
});
