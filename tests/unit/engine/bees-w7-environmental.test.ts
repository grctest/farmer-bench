/** W7 apiary/environment integration: mites, winter, forage, smoke, contracts, siting. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  apiaryObservationProjection,
  droughtDesiccationFactor,
  forageIndex,
  honeyGrade,
  honeyGradeFromHiveState,
  smokeForageFactor,
  varroaSeasonFactor,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import type { ApiaryState } from '../../../src/farmbench/engine/bees.ts';
import {
  beeDriftExposureFactor,
  createApiarySystem,
  updateColony,
} from '../../../src/farmbench/engine/bees.ts';
import {
  apiaryWinterSurvivors,
  CALIBRATED_APIARY,
  calibratedPollinationFeeCentsPerHive,
  calibratedWinterRationKg,
  winterLossFraction,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import { beesToolEntries } from '../../../src/farmbench/tools/livestock/bees.ts';

// @lat: [[unit-engine#Engine unit tests#bees-w7-environmental]]
const catalog = await loadCatalogBundle();

function colony(overrides: Record<string, unknown> = {}) {
  return {
    id: 'B-001',
    healthPct: 100,
    population: 20_000,
    honeyKg: 5,
    miteLevel: 0.1,
    ...overrides,
  };
}

function withApiary(
  entry: FarmState['apiary'][number],
  overrides: Partial<FarmState> = {},
): FarmState {
  return {
    ...buildStartingState(catalog),
    apiary: [entry],
    ...overrides,
  };
}

function tick(
  state: FarmState,
  day: number,
  phase: (typeof PHASES)[number],
  seed = 'w7-environment',
): FarmState {
  const system = createApiarySystem(catalog.apiary);
  const ticks = (day - 1) * PHASES.length + PHASES.indexOf(phase);
  return system.run(state, {
    completedClock: { yearIndex: 0, day, phase, ticks },
    seed,
  });
}

describe('W7 seasonal Varroa', () => {
  test('warm-brood growth dwarfs winter carry and is never zeroed by full health', () => {
    expect(varroaSeasonFactor(190, 28)).toBeGreaterThan(
      varroaSeasonFactor(15, 0) * 5,
    );
    const base = colony();
    const summer = updateColony(base, {
      nectarFlow: 0,
      miteGrowth:
        catalog.apiary.colony.daily_mite_growth * varroaSeasonFactor(190, 28),
      mortalityRate: 0,
      forageWeather: 1,
    });
    const winter = updateColony(base, {
      nectarFlow: 0,
      miteGrowth:
        catalog.apiary.colony.daily_mite_growth * varroaSeasonFactor(15, 0),
      mortalityRate: 0,
      forageWeather: 1,
    });
    expect(summer.miteLevel - base.miteLevel).toBeGreaterThan(
      (winter.miteLevel - base.miteLevel) * 5,
    );
    expect(summer.miteLevel).toBeGreaterThan(base.miteLevel);
  });

  test('an untreated colony reaches an actionable mite load over a season', () => {
    let state = withApiary({
      colony: colony({ honeyKg: 0 }),
      valueCents: 25_000,
      syrupReserveKg: 80,
      syrupReserveValueCents: 8_000,
    });
    for (let day = 1; day <= 240; day += 1) {
      for (const phase of PHASES) state = tick(state, day, phase);
    }
    expect(state.apiary[0]?.colony.miteLevel ?? 0).toBeGreaterThan(0.25);
  });
});

describe('W7 winter survival and rations', () => {
  test('calibrated helpers bind the published bands', () => {
    expect(apiaryWinterSurvivors(100)).toBeCloseTo(70);
    expect(calibratedWinterRationKg()).toBeGreaterThan(25);
    expect(calibratedPollinationFeeCentsPerHive()).toBeGreaterThan(
      catalog.apiary.colony.pollination_fee_cents_per_colony,
    );
    expect(winterLossFraction({ queenStatus: 'queenless' })).toBeGreaterThan(
      winterLossFraction({ queenStatus: 'queenright' }),
    );
    expect(CALIBRATED_APIARY.winterLossPct.min).toBe(25);
  });

  test('winter settlement removes colonies and records survivors', () => {
    const unprepared = withApiary({
      colony: colony({ honeyKg: 0, miteLevel: 0.6 }),
      valueCents: 10_000,
      queenStatus: 'queenless',
      winterFeedDeficitKg: 40,
    });
    const after = tick(unprepared, 365, 'night');
    expect(after.apiary.length).toBe(0);
    expect(
      after.notices.some((notice) => notice.code === 'APIARY_WINTER_LOSS'),
    ).toBe(true);
  });

  test('a fed, treated, queenright colony survives the same winter', () => {
    const prepared = withApiary({
      colony: colony({ honeyKg: 40, miteLevel: 0.02 }),
      valueCents: 25_000,
      queenStatus: 'queenright',
      syrupReserveKg: 80,
      syrupReserveValueCents: 8_000,
    });
    const after = tick(prepared, 365, 'night');
    expect(after.apiary.length).toBe(1);
    expect(after.apiary[0]?.springSurvivors).toBe(1);
  });

  test('an empty feed reserve weakens a winter colony within a week', () => {
    let state = withApiary({
      colony: colony({ honeyKg: 0 }),
      valueCents: 25_000,
      winterFeedDeficitKg: 0,
    });
    const before = state.apiary[0]?.colony.healthPct ?? 100;
    for (let day = 300; day <= 307; day += 1) {
      state = tick(state, day, 'morning');
    }
    expect(state.apiary[0]?.colony.healthPct ?? 0).toBeLessThan(before);
    expect(state.apiary[0]?.starvationTicks ?? 0).toBeGreaterThan(0);
  });
});

describe('W7 forage, smoke and siting', () => {
  test('drought and smoke suppress forage; a cut field still gets a dearth floor', () => {
    const clean = forageIndex({
      tMaxC: 24,
      tMinC: 12,
      windMs: 2,
      precipMm: 0,
      blooming: true,
    });
    expect(droughtDesiccationFactor(1)).toBeLessThan(1);
    expect(smokeForageFactor(90)).toBeLessThan(smokeForageFactor(40));
    expect(
      forageIndex({
        tMaxC: 24,
        tMinC: 12,
        windMs: 2,
        precipMm: 0,
        blooming: true,
        smokeIndex: 90,
        droughtSeverity: 1,
      }),
    ).toBeLessThan(clean);
    expect(
      forageIndex({
        tMaxC: 24,
        tMinC: 12,
        windMs: 2,
        precipMm: 0,
        blooming: false,
      }),
    ).toBeGreaterThan(0);
  });

  test('smoke taint downgrades honey grade and price', () => {
    const clean = honeyGrade({ moisturePct: 17, floralPurityPct: 95 });
    const tainted = honeyGrade({
      moisturePct: 17,
      floralPurityPct: 95,
      smokeTaintPct: 40,
    });
    expect(tainted.priceMultiplier).toBeLessThan(clean.priceMultiplier);
    expect(tainted.issues).toContain('smoke taint');
  });

  test('a hazardous site earns less honey and hive value than a yard site', () => {
    const yard = withApiary(
      { colony: colony(), valueCents: 25_000 },
      { apiarySeams: [{ colonyId: 'B-001', siteKind: 'yard' }] },
    );
    const route = withApiary(
      { colony: colony(), valueCents: 25_000 },
      { apiarySeams: [{ colonyId: 'B-001', siteKind: 'stock_route' }] },
    );
    const yardDay = tick(yard, 120, 'evening');
    const routeDay = tick(route, 120, 'evening');
    expect(routeDay.apiary[0]?.colony.honeyKg ?? 0).toBeLessThan(
      yardDay.apiary[0]?.colony.honeyKg ?? 0,
    );
    expect(routeDay.apiary[0]?.sitingHazardFactor ?? 0).toBeGreaterThan(0);
    expect(
      routeDay.notices.some((notice) => notice.code === 'HIVE_STOCK_HAZARD'),
    ).toBe(true);
  });
});

describe('W7 pollination and treatment guard', () => {
  function contractState(stage: string, day: number): FarmState {
    const fieldId = 'F-001';
    const stand = {
      cropId: 'pumpkin',
      gddAccrued: 100,
      gddTarget: 100,
      stage,
    } as unknown as CropStand;
    return withApiary(
      { colony: colony(), valueCents: 25_000 },
      {
        apiarySeams: [{ colonyId: 'B-001', fieldId }],
        fields: buildStartingState(catalog).fields.map((field) =>
          field.id === fieldId ? { ...field, cropStand: stand } : field,
        ),
        apiaryContracts: [
          {
            id: 'POLL-W7',
            yearIndex: 0,
            startDay: day,
            endDay: day + 1,
            feeCentsPerHive: 10_000,
            colonyIds: ['B-001'],
            acceptedYearIndex: 0,
            acceptedDay: 1,
            status: 'accepted' as const,
          },
        ],
      },
    );
  }

  test('a flowering target settles above a vegetative one', () => {
    const flowering = tick(contractState('flowering', 100), 100, 'morning');
    const vegetative = tick(contractState('vegetative', 100), 100, 'morning');
    const settledFlower = tick(flowering, 101, 'night');
    const settledVeg = tick(vegetative, 101, 'night');
    expect(settledFlower.apiaryContracts?.[0]?.status).toBe('settled');
    expect(
      settledFlower.apiaryContracts?.[0]?.settlementCents ?? 0,
    ).toBeGreaterThan(settledVeg.apiaryContracts?.[0]?.settlementCents ?? 0);
    expect(
      settledFlower.apiaryContracts?.[0]?.bloomOverlapDays ?? 0,
    ).toBeGreaterThan(0);
  });

  test('a beekeeper notice suppresses bloom-spray standing and health loss', () => {
    const fieldId = 'F-001';
    const sprayOrder = {
      id: 'WO-spray',
      operation: 'spray',
      fieldId,
      acres: 1,
      machineId: 'sprayer',
      operatorId: 'operator',
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'active',
      progressPct: 50,
      totalDistanceKm: 1,
      remainingDistanceKm: 0.5,
      areaRateAcH: 10,
      startedTick: 1,
      lastProgressTick: 396,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
    } as FarmState['workOrders'][number];
    const beekeeper = {
      id: 'N-bee',
      name: 'Neighbour beekeeper',
      kind: 'beekeeper' as const,
      acres: 0,
      distanceKm: 0.5,
      bearing: 'north' as const,
      sensitiveCrop: false,
      waterBody: false,
      standing: 50,
      complaints: 0,
    };
    const base = withApiary(
      { colony: colony(), valueCents: 25_000, placement: 'spray_adjacent' },
      { workOrders: [sprayOrder], neighbours: [beekeeper] },
    );
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const context = {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'morning' as const,
        ticks: 396,
      },
      seed: 'w7-coordination',
    };
    const unnotified = system.run(base, context);
    const notified = system.run(
      {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          sprayerHygiene: {
            machines: [],
            rinsate: [],
            notices: [
              {
                id: 'POLL-W7',
                fieldId,
                apiaryId: 'B-001',
                yearIndex: 0,
                day: 100,
              },
            ],
            storage: [],
            contaminationByField: {},
          },
        },
      },
      context,
    );
    expect(unnotified.neighbours?.[0]?.standing ?? 50).toBeLessThan(50);
    expect(notified.neighbours?.[0]?.standing).toBe(50);
    expect(unnotified.apiary[0]?.colony.healthPct ?? 100).toBeLessThan(
      notified.apiary[0]?.colony.healthPct ?? 100,
    );
  });

  test('treatment guard reads colony state rather than caller defaults', () => {
    const guard = beesToolEntries.find(
      (entry) => entry.tool.name === 'get_bee_treatment_guard',
    );
    if (guard === undefined) throw new Error('guard tool missing');
    const state = withApiary({
      colony: colony({ honeyKg: 12, miteLevel: 0.6 }),
      valueCents: 25_000,
    });
    const result = guard.tool.invoke(state, { colonyId: 'B-001' });
    expect(result.data).toMatchObject({
      colonyId: 'B-001',
      miteLevel: 0.6,
      honeyKg: 12,
      supersOn: true,
      condemns: true,
    });
  });
});

describe('W7 seeded drift geometry authority', () => {
  function sprayState(placement: 'yard' | 'spray_adjacent'): FarmState {
    const sprayOrder = {
      id: 'WO-spray',
      operation: 'spray',
      fieldId: 'F-001',
      acres: 1,
      machineId: 'sprayer',
      operatorId: 'operator',
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'active',
      progressPct: 50,
      totalDistanceKm: 1,
      remainingDistanceKm: 0.5,
      areaRateAcH: 10,
      startedTick: 1,
      lastProgressTick: 396,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
    } as FarmState['workOrders'][number];
    const beekeeper = {
      id: 'N-bee',
      name: 'Neighbour beekeeper',
      kind: 'beekeeper' as const,
      acres: 0,
      distanceKm: 0.5,
      bearing: 'north' as const,
      sensitiveCrop: false,
      waterBody: false,
      standing: 50,
      complaints: 0,
    };
    return withApiary(
      { colony: colony(), valueCents: 25_000, placement },
      { workOrders: [sprayOrder], neighbours: [beekeeper] },
    );
  }

  test('the published apiary exposure is the seeded deposition factor', () => {
    const seed = 'w7-coordination';
    const context = {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'morning' as const,
        ticks: 396,
      },
      seed,
    };
    const wx = weatherForRunDay({ seed, yearIndex: 0, day: 100 });
    const expected = beeDriftExposureFactor({
      seed,
      yearIndex: 0,
      day: 100,
      colonyId: 'B-001',
      windMs: wx.windMs,
      windDirectionDeg: wx.windDirectionDeg,
      sourceFieldId: 'F-001',
      placement: 'spray_adjacent',
    });
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const after = system.run(sprayState('spray_adjacent'), context);
    expect(expected).toBeGreaterThan(0);
    expect(after.apiary[0]?.driftExposureFactor).toBe(expected);
    expect(after.apiary[0]?.lastDriftExposureOrdinal).toBe(100);
    expect(after.neighbours?.[0]?.standing ?? 50).toBeLessThan(50);
  });

  test('a placement with no spray source publishes zero exposure and no drift', () => {
    const context = {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'morning' as const,
        ticks: 396,
      },
      seed: 'w7-coordination',
    };
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const state = withApiary(
      { colony: colony(), valueCents: 25_000, placement: 'spray_adjacent' },
      {
        neighbours: [
          {
            id: 'N-bee',
            name: 'Neighbour beekeeper',
            kind: 'beekeeper' as const,
            acres: 0,
            distanceKm: 0.5,
            bearing: 'north' as const,
            sensitiveCrop: false,
            waterBody: false,
            standing: 50,
            complaints: 0,
          },
        ],
      },
    );
    const after = system.run(state, context);
    expect(after.apiary[0]?.driftExposureFactor).toBe(0);
    expect(after.apiary[0]?.lastDriftExposureOrdinal).toBeUndefined();
    expect(after.neighbours?.[0]?.standing).toBe(50);
  });
});

describe('W7 canonical apiary projection', () => {
  test('the projection is a pure read of live colony state', () => {
    const state = withApiary({
      colony: colony({ waterL: 0 }),
      valueCents: 25_000,
      honeyMoisturePct: 21,
      honeyFloralPurityPct: 95,
      forageDearthTicks: 30,
    });
    const base = state.apiary[0] as ApiaryState;
    const projected = apiaryObservationProjection(base, state);
    expect(projected.colonyId).toBe('B-001');
    expect(projected.waterStressed).toBe(true);
    expect(projected.forageDearth).toBe(true);
    expect(projected.honeyGrade).toEqual(
      honeyGradeFromHiveState({
        honeyMoisturePct: 21,
        honeyFloralPurityPct: 95,
        healthPct: 100,
      }),
    );
    expect(apiaryObservationProjection(base, state)).toEqual(projected);
    const watered = apiaryObservationProjection(
      { ...base, colony: { ...base.colony, waterL: 4 } },
      state,
    );
    expect(watered.waterStressed).toBe(false);
  });
});
