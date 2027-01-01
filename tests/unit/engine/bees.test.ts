/** Pollination. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { pollinationForageWeather } from '../../../src/farmbench/engine/agronomy.ts';
import { splitGate } from '../../../src/farmbench/engine/apiary-gates.ts';
import {
  forageGateFactors,
  forageIndex,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  activePollinationContractColonyIds,
  beeDriftExposureFactor,
  CALIBRATED_APIARY,
  COLONY_WATER_DEFAULT_L,
  COLONY_WATER_L_PER_TICK,
  colonyWaterHaulCostCents,
  createApiarySystem,
  deriveWinterRisk,
  effectiveHives,
  forageWeatherFactor,
  HIVE_POPULATION_REFERENCE,
  inSeasonWindow,
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationFactor,
  pollinationHiveDeficit,
  pollinationSensitivity,
  requiredHivesPerAcre,
  SPLIT_MIN_POPULATION,
  SPLIT_MIN_SYRUP_KG,
  WATER_HAUL_CENTS_PER_L,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#pollination]]
describe('pollination', () => {
  test('hive credit follows colony population', () => {
    const hives = (population: number) => [
      {
        colony: {
          id: `B-${population}`,
          healthPct: 100,
          population,
          honeyKg: 0,
          miteLevel: 0,
        },
        valueCents: 0,
      },
    ];
    expect(effectiveHives(hives(HIVE_POPULATION_REFERENCE))).toBe(1);
    expect(effectiveHives(hives(HIVE_POPULATION_REFERENCE / 2))).toBe(0.5);
  });

  test('counts each colony once, scaled by health', () => {
    expect(
      effectiveHives([
        {
          colony: {
            id: 'B-001',
            healthPct: 80,
            population: 25_000,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 0,
        },
      ]),
    ).toBe(0.8);
    expect(
      effectiveHives([
        {
          colony: {
            id: 'B-dead',
            healthPct: 100,
            population: 0,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 0,
        },
      ]),
    ).toBe(0);
    expect(
      effectiveHives([
        {
          colony: {
            id: 'B-near-bloom',
            healthPct: 80,
            population: 25_000,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 0,
          placementFactor: 1.15,
        },
      ]),
    ).toBeCloseTo(0.92);
  });

  test('applies crop-specific coverage and sensitivity bounds', () => {
    const pumpkin = {
      cropId: 'pumpkin',
      acres: 1,
      forageWeather: 1,
    };
    expect(pollinationFactor({ ...pumpkin, effectiveHives: 0 })).toBeCloseTo(
      0.85,
    );
    expect(pollinationFactor({ ...pumpkin, effectiveHives: 1 })).toBeCloseTo(
      1.15,
    );
    expect(
      pollinationFactor({
        ...pumpkin,
        cropId: 'soybean',
        effectiveHives: 0,
      }),
    ).toBeCloseTo(0.9625);
    expect(
      pollinationFactor({
        ...pumpkin,
        cropId: 'dry_bean',
        effectiveHives: 0,
      }),
    ).toBe(1);
  });

  test('grades forage weather by rain, temperature and wind', () => {
    expect(forageWeatherFactor(0)).toBe(1);
    expect(forageWeatherFactor(0.1)).toBeCloseTo(0.996, 3);
    expect(forageWeatherFactor({ precipMm: 20 })).toBeCloseTo(0.25, 3);
    expect(
      forageWeatherFactor({ precipMm: 0, tMinC: 8, tMaxC: 12, windMs: 10 }),
    ).toBeLessThan(0.5);
    expect(() => forageWeatherFactor(-1)).toThrow(RangeError);
  });

  test('knows pollination-sensitive broadacre and forage crops', () => {
    expect(pollinationSensitivity('alfalfa')).toBeGreaterThan(0);
    expect(requiredHivesPerAcre('dry_bean')).toBeGreaterThan(0);
    expect(pollinationSensitivity('corn')).toBe(0);
  });

  test('keeps seasonal honey production in the supplied per-hive range', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    let state: FarmState = {
      ...initial,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 80,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.1,
            waterL: 240 * PHASES.length * COLONY_WATER_L_PER_TICK,
          },
          valueCents: 25_000,
          syrupReserveKg: 80,
          syrupReserveValueCents: 8_000,
        },
      ],
    };
    const apiarySystem = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        annual_queen_failure_probability: 0,
      },
    });
    for (let day = 1; day <= 240; day += 1) {
      for (let phaseIndex = 0; phaseIndex < PHASES.length; phaseIndex += 1) {
        const phase = PHASES[phaseIndex];
        if (phase === undefined) throw new Error('test phase is missing');
        state = apiarySystem.run(state, {
          completedClock: {
            yearIndex: 0,
            day,
            phase,
            ticks: (day - 1) * PHASES.length + phaseIndex,
          },
          seed: 'honey-season-baseline',
        });
      }
    }

    const honeyKg = state.apiary[0]?.colony.honeyKg ?? 0;
    const pounds = honeyKg * 2.2046226218487757;
    // The shipped nectar flow must let a healthy unseamed season reach the
    // published calibrated surplus-honey band.
    expect(pounds).toBeGreaterThanOrEqual(
      CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.min,
    );
    expect(pounds).toBeLessThanOrEqual(
      CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.max,
    );
  });

  test('winter feed is consumed and a sustained shortfall harms colony viability', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem(catalog.apiary);
    const colony = {
      id: 'B-001',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0.1,
    };
    const fedState = {
      ...initial,
      apiary: [
        {
          colony,
          valueCents: 26_800,
          syrupReserveKg: 15,
          syrupReserveValueCents: 1_800,
        },
      ],
    };
    const fed = apiarySystem.run(fedState, {
      completedClock: {
        yearIndex: 0,
        day: 241,
        phase: 'morning',
        ticks: 960,
      },
      seed: 'winter-feed',
    });
    expect(fed.apiary[0]?.syrupReserveKg).toBeLessThan(15);
    expect(
      fed.ledger.accounts.find((account) => account.accountId === 'feed')
        ?.debitsCents,
    ).toBeGreaterThan(0);

    const honeyState = {
      ...initial,
      apiary: [
        {
          colony: { ...colony, honeyKg: 15 },
          valueCents: 20_000,
        },
      ],
    };
    const honeyFed = apiarySystem.run(honeyState, {
      completedClock: {
        yearIndex: 0,
        day: 241,
        phase: 'morning',
        ticks: 960,
      },
      seed: 'winter-honey',
    });
    expect(honeyFed.apiary[0]?.colony.honeyKg).toBeLessThan(15);
    expect(honeyFed.apiary[0]?.winterFeedDeficitKg).toBe(0);

    const underfedState = {
      ...initial,
      apiary: [
        {
          colony,
          valueCents: 25_000,
          winterFeedDeficitKg: 15,
        },
      ],
    };
    const underfed = apiarySystem.run(underfedState, {
      completedClock: {
        yearIndex: 1,
        day: 60,
        phase: 'night',
        ticks: 1_439,
      },
      seed: 'winter-shortfall',
    });
    expect(underfed.apiary[0]?.colony.healthPct).toBeLessThan(81);
    expect(underfed.apiary[0]?.colony.population).toBeLessThan(20_000);
    expect(underfed.apiary[0]?.winterFeedDeficitKg).toBe(0);
  });

  test('feed ETA persists on the tick and decrements as reserves drain', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem(catalog.apiary);
    const colony = {
      id: 'B-001',
      healthPct: 100,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0.1,
    };
    let state: FarmState = {
      ...initial,
      apiary: [
        {
          colony,
          valueCents: 26_800,
          syrupReserveKg: 15,
          syrupReserveValueCents: 1_800,
        },
      ],
    };
    const etas: number[] = [];
    for (let tick = 0; tick < 4; tick += 1) {
      state = apiarySystem.run(state, {
        completedClock: {
          yearIndex: 0,
          day: 241,
          phase: 'morning',
          ticks: 960 + tick,
        },
        seed: 'winter-feed-eta',
      });
      const eta = state.apiary[0]?.beeFeedTicksRemaining;
      expect(Number.isFinite(eta)).toBe(true);
      etas.push(eta ?? Number.NaN);
    }
    // Reserves drain every winter tick, so the ETA never climbs.
    for (let etaIndex = 1; etaIndex < etas.length; etaIndex += 1) {
      expect(etas[etaIndex] ?? 0).toBeLessThanOrEqual(etas[etaIndex - 1] ?? 0);
    }
    expect(etas[0] ?? 0).toBeGreaterThan(etas[etas.length - 1] ?? 0);
  });

  test('mite treatment applies the 48-hour knockdown and completes its efficacy cycle', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const startTick = 99 * PHASES.length;
    const apiarySystem = createApiarySystem(catalog.apiary);
    let state: FarmState = {
      ...initial,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.4,
          },
          valueCents: 25_000,
          miteTreatment: {
            startedAtTick: startTick,
            startingMiteLevel: 0.4,
            accumulatedMiteGrowth: 0,
            immediateKnockdownApplied: false,
          },
          honeyWithdrawalUntilTick:
            startTick +
            (catalog.apiary.colony.mite_treatment_days +
              catalog.apiary.colony.mite_post_treatment_withdrawal_days) *
              PHASES.length,
        },
      ],
    };
    let miteLevelAt48Hours = 0;
    const cycleTicks =
      catalog.apiary.colony.mite_treatment_days * PHASES.length;
    for (let elapsedTicks = 1; elapsedTicks <= cycleTicks; elapsedTicks += 1) {
      const ticks = startTick + elapsedTicks;
      const day = Math.floor((ticks - 1) / PHASES.length) + 1;
      const phase = PHASES[(ticks - 1) % PHASES.length];
      if (phase === undefined) throw new Error('test phase is missing');
      state = apiarySystem.run(state, {
        completedClock: { yearIndex: 0, day, phase, ticks },
        seed: 'mite-treatment-cycle',
      });
      if (elapsedTicks === 2 * PHASES.length) {
        miteLevelAt48Hours = state.apiary[0]?.colony.miteLevel ?? 1;
      }
    }

    const completed = state.apiary[0];
    expect(miteLevelAt48Hours).toBeLessThan(0.4);
    expect(completed?.colony.miteLevel).toBeLessThan(0.4);
    expect(completed?.colony.miteLevel).toBeGreaterThanOrEqual(
      0.4 * (1 - catalog.apiary.colony.mite_cumulative_efficacy),
    );
    expect(completed?.miteTreatment).toBeUndefined();
  });

  test('queen failure is seeded, queenless colonies decline, and requeening recovers', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const apiaryEntry = {
      colony: {
        id: 'B-001',
        healthPct: 100,
        population: 20_000,
        honeyKg: 0,
        miteLevel: 0.1,
      },
      valueCents: 25_000,
      queenStatus: 'queenright' as const,
    };
    const guaranteedFailureSystem = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        annual_queen_failure_probability: 1,
      },
    });
    const failed = guaranteedFailureSystem.run(
      { ...initial, apiary: [apiaryEntry] },
      {
        completedClock: {
          yearIndex: 0,
          day: 30,
          phase: 'morning',
          ticks: 29 * PHASES.length + 1,
        },
        seed: 'queen-failure',
      },
    );
    expect(failed.apiary[0]?.queenStatus).toBe('queenless');

    const startTick = 99 * PHASES.length;
    const apiarySystem = createApiarySystem(catalog.apiary);
    let queenlessState: FarmState = {
      ...initial,
      apiary: [
        {
          colony: apiaryEntry.colony,
          valueCents: apiaryEntry.valueCents,
          queenStatus: 'queenless',
        },
      ],
    };
    for (
      let elapsedTicks = 1;
      elapsedTicks <= 7 * PHASES.length;
      elapsedTicks += 1
    ) {
      const ticks = startTick + elapsedTicks;
      const day = Math.floor((ticks - 1) / PHASES.length) + 1;
      const phase = PHASES[(ticks - 1) % PHASES.length];
      if (phase === undefined) throw new Error('test phase is missing');
      queenlessState = apiarySystem.run(queenlessState, {
        completedClock: { yearIndex: 0, day, phase, ticks },
        seed: 'queenless-decline',
      });
    }
    expect(queenlessState.apiary[0]?.colony.population).toBeLessThan(19_000);
    expect(queenlessState.apiary[0]?.colony.population).toBeGreaterThan(18_000);
    expect(queenlessState.apiary[0]?.colony.honeyKg).toBe(0);

    let recoveringState: FarmState = {
      ...initial,
      apiary: [
        {
          colony: { ...apiaryEntry.colony, population: 18_500 },
          valueCents: apiaryEntry.valueCents,
          queenStatus: 'recovering',
          requeenUntilTick:
            startTick +
            catalog.apiary.colony.requeening_recovery_days * PHASES.length,
          queenPopulationRecoveryCap: catalog.apiary.colony.starting_population,
        },
      ],
    };
    const recoveryTicks =
      catalog.apiary.colony.requeening_recovery_days * PHASES.length;
    let populationAtRecovery = 0;
    for (
      let elapsedTicks = 1;
      elapsedTicks <= recoveryTicks + 7 * PHASES.length;
      elapsedTicks += 1
    ) {
      const ticks = startTick + elapsedTicks;
      const day = Math.floor((ticks - 1) / PHASES.length) + 1;
      const phase = PHASES[(ticks - 1) % PHASES.length];
      if (phase === undefined) throw new Error('test phase is missing');
      recoveringState = apiarySystem.run(recoveringState, {
        completedClock: { yearIndex: 0, day, phase, ticks },
        seed: 'queen-recovery',
      });
      if (elapsedTicks === recoveryTicks) {
        populationAtRecovery =
          recoveringState.apiary[0]?.colony.population ?? 0;
      }
    }
    expect(recoveringState.apiary[0]?.queenStatus).toBe('queenright');
    expect(recoveringState.apiary[0]?.requeenUntilTick).toBeUndefined();
    expect(populationAtRecovery).toBeGreaterThan(18_500);
    expect(recoveringState.apiary[0]?.colony.population).toBe(20_000);
    expect(recoveringState.apiary[0]?.queenPopulationRecoveryCap).toBe(20_000);
  });

  test('spray-adjacent colonies take at most one seeded drift penalty per day', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const sprayWorkOrder: FarmState['workOrders'][number] = {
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
    };
    const state: FarmState = {
      ...initial,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
          queenStatus: 'queenright',
          placement: 'spray_adjacent',
          placementFactor: 1,
          placementConfigured: true,
        },
      ],
      workOrders: [sprayWorkOrder],
    };
    const exposed = apiarySystem.run(state, {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'morning',
        ticks: 396,
      },
      seed: 'spray-drift',
    });
    expect(exposed.apiary[0]?.colony.healthPct).toBe(95);
    expect(exposed.apiary[0]?.lastDriftExposureOrdinal).toBe(100);

    const sameDay = apiarySystem.run(exposed, {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'afternoon',
        ticks: 397,
      },
      seed: 'spray-drift',
    });
    expect(sameDay.apiary[0]?.colony.healthPct).toBe(96);

    const nextDay = apiarySystem.run(sameDay, {
      completedClock: {
        yearIndex: 0,
        day: 101,
        phase: 'morning',
        ticks: 400,
      },
      seed: 'spray-drift',
    });
    expect(nextDay.apiary[0]?.colony.healthPct).toBe(92);
    expect(nextDay.apiary[0]?.lastDriftExposureOrdinal).toBe(101);
  });

  test('near-bloom placement increases honey flow on a rain-free day', async () => {
    const catalog = await loadCatalogBundle();
    const seed = 'near-bloom-honey';
    let dryDay: number | undefined;
    for (let day = 60; day <= 240; day += 1) {
      if (dailyWeather(seed, day).precipMm === 0) {
        dryDay = day;
        break;
      }
    }
    if (dryDay === undefined) throw new Error('test seed has no dry bloom day');

    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem(catalog.apiary);
    const colony = {
      id: 'B-001',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0.1,
    };
    const context = {
      completedClock: {
        yearIndex: 0,
        day: dryDay,
        phase: 'morning' as const,
        ticks: (dryDay - 1) * PHASES.length,
      },
      seed,
    };
    const yard = apiarySystem.run(
      {
        ...initial,
        apiary: [{ colony, valueCents: 25_000, placementFactor: 1 }],
      },
      context,
    );
    const nearBloom = apiarySystem.run(
      {
        ...initial,
        apiary: [{ colony, valueCents: 25_000, placementFactor: 1.15 }],
      },
      context,
    );
    expect(nearBloom.apiary[0]?.colony.honeyKg).toBeCloseTo(
      (yard.apiary[0]?.colony.honeyKg ?? 0) * 1.15,
    );
  });

  test('rented colonies stop contributing to on-farm pollination and honey flow', async () => {
    const catalog = await loadCatalogBundle();
    const seed = 'pollination-rental';
    let dryDay: number | undefined;
    for (let day = 60; day <= 240; day += 1) {
      if (dailyWeather(seed, day).precipMm === 0) {
        dryDay = day;
        break;
      }
    }
    if (dryDay === undefined) throw new Error('test seed has no dry bloom day');

    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem(catalog.apiary);
    const contract = {
      id: 'POLL-0-60-240',
      yearIndex: 0,
      startDay: 60,
      endDay: 240,
      feeCentsPerHive: 5_000,
      colonyIds: ['B-001'],
      acceptedYearIndex: 0,
      acceptedDay: 1,
      status: 'accepted' as const,
    };
    const colony = {
      id: 'B-001',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0.1,
    };
    const context = {
      completedClock: {
        yearIndex: 0,
        day: dryDay,
        phase: 'morning' as const,
        ticks: (dryDay - 1) * PHASES.length,
      },
      seed,
    };
    const yard = apiarySystem.run(
      { ...initial, apiary: [{ colony, valueCents: 25_000 }] },
      context,
    );
    const rentedState = {
      ...initial,
      apiary: [{ colony, valueCents: 25_000 }],
      apiaryContracts: [contract],
    };
    const rented = apiarySystem.run(rentedState, context);
    const excluded = activePollinationContractColonyIds(
      rentedState.apiaryContracts,
      0,
      dryDay,
    );
    expect(effectiveHives(rentedState.apiary, excluded)).toBe(0);
    expect(yard.apiary[0]?.colony.honeyKg).toBeGreaterThan(0);
    expect(rented.apiary[0]?.colony.honeyKg).toBe(0);
  });

  test('settles pollination fees only for colonies alive at the end of the window', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const contract = {
      id: 'POLL-0-60-60',
      yearIndex: 0,
      startDay: 60,
      endDay: 60,
      feeCentsPerHive: 5_000,
      colonyIds: ['B-001', 'B-002'],
      acceptedYearIndex: 0,
      acceptedDay: 1,
      status: 'accepted' as const,
    };
    const colony = {
      id: 'B-001',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0.1,
    };
    const system = createApiarySystem(catalog.apiary);
    const settled = system.run(
      {
        ...initial,
        apiary: [
          { colony, valueCents: 25_000 },
          {
            colony: {
              ...colony,
              id: 'B-002',
              healthPct: 0,
              population: 0,
            },
            valueCents: 0,
          },
        ],
        apiaryContracts: [contract],
      },
      {
        completedClock: {
          yearIndex: 0,
          day: 60,
          phase: 'night',
          ticks: (60 - 1) * PHASES.length + (PHASES.length - 1),
        },
        seed: 'pollination-settlement',
      },
    );

    expect(settled.apiaryContracts?.[0]).toMatchObject({
      status: 'settled',
      pollinationDelivered: false,
      settlementNote:
        'booking fee only: no field pollination delivery recorded',
    });
    const bookingFee = Math.round(
      contract.feeCentsPerHive *
        contract.colonyIds.length *
        POLLINATION_BOOKING_FEE_SHARE,
    );
    expect(bookingFee).toBe(2_500);
    expect(settled.apiaryContracts?.[0]?.settlementCents).toBe(bookingFee);
    expect(settled.finance.cashCents).toBe(
      initial.finance.cashCents - bookingFee,
    );
    expect(accountBalanceCents(settled.ledger, 'cash')).toBe(
      settled.finance.cashCents,
    );
  });
});

describe('split gate readiness and winter risk', () => {
  const readyEntry = {
    colony: {
      id: 'B-SPLIT',
      healthPct: 90,
      population: SPLIT_MIN_POPULATION,
      honeyKg: 10,
      miteLevel: 0.05,
    },
    valueCents: 25_000,
    queenStatus: 'queenright' as const,
    syrupReserveKg: SPLIT_MIN_SYRUP_KG,
    honeyWithdrawalUntilTick: 40,
  };

  test('splitReady requires queenright, population, stores and no withdrawal', () => {
    expect(splitGate(readyEntry, 40).ready).toBe(true);
    expect(splitGate(readyEntry, 41).ready).toBe(true);
    expect(splitGate(readyEntry, 39).ready).toBe(false);
    expect(
      splitGate({ ...readyEntry, queenStatus: 'queenless' }, 40).ready,
    ).toBe(false);
    expect(
      splitGate(
        {
          ...readyEntry,
          colony: {
            ...readyEntry.colony,
            population: SPLIT_MIN_POPULATION - 1,
          },
        },
        40,
      ).ready,
    ).toBe(false);
    expect(
      splitGate({ ...readyEntry, syrupReserveKg: SPLIT_MIN_SYRUP_KG - 1 }, 40)
        .ready,
    ).toBe(false);
    expect(
      splitGate(
        { ...readyEntry, colony: { ...readyEntry.colony, healthPct: 40 } },
        40,
      ).ready,
    ).toBe(false);
  });

  test('winterRisk bands feed, mite and queenless signals', () => {
    expect(deriveWinterRisk(readyEntry)).toBe('low');
    expect(
      deriveWinterRisk({
        ...readyEntry,
        queenStatus: 'queenless',
      }),
    ).toBe('medium');
    expect(
      deriveWinterRisk({
        ...readyEntry,
        colony: { ...readyEntry.colony, miteLevel: 0.3 },
      }),
    ).toBe('medium');
    expect(
      deriveWinterRisk({
        ...readyEntry,
        colony: { ...readyEntry.colony, miteLevel: 0.3 },
        winterFeedDeficitKg: 1,
      }),
    ).toBe('high');
    expect(
      deriveWinterRisk({
        ...readyEntry,
        springSurvivors: 0,
      }),
    ).toBe('low');
  });
});

describe('seeded bee drift geometry authority', () => {
  const baseInput = {
    seed: 'spray-drift',
    yearIndex: 0,
    day: 100,
    colonyId: 'B-001',
    windMs: 6,
    windDirectionDeg: 180,
    sourceFieldId: 'F-001',
    placement: 'spray_adjacent' as const,
  };

  test('exposure is derived from deposition geometry for every placement', () => {
    const adjacent = beeDriftExposureFactor(baseInput);
    const nearBloom = beeDriftExposureFactor({
      ...baseInput,
      placement: 'near_bloom',
    });
    const yard = beeDriftExposureFactor({ ...baseInput, placement: 'yard' });
    expect(adjacent).toBeGreaterThan(0);
    expect(adjacent).toBeLessThanOrEqual(1);
    expect(nearBloom).toBeGreaterThan(0);
    expect(nearBloom).toBeLessThan(adjacent);
    expect(yard).toBeGreaterThan(0);
    expect(yard).toBeLessThan(nearBloom);
  });

  test('wind buffer, missing source and zero severity remove exposure', () => {
    expect(beeDriftExposureFactor({ ...baseInput, windMs: 25 })).toBe(0);
    expect(beeDriftExposureFactor({ ...baseInput, severity: 0 })).toBe(0);
    expect(beeDriftExposureFactor({ ...baseInput, sourceFieldId: '' })).toBe(0);
    expect(beeDriftExposureFactor({ ...baseInput, windMs: Number.NaN })).toBe(
      0,
    );
  });

  test('severity scales exposure and identical geometry replays identically', () => {
    const full = beeDriftExposureFactor(baseInput);
    expect(beeDriftExposureFactor({ ...baseInput, severity: 0.5 })).toBeCloseTo(
      full / 2,
      3,
    );
    expect(beeDriftExposureFactor(baseInput)).toBe(full);
    expect(beeDriftExposureFactor({ ...baseInput, windMs: 12 })).not.toBe(full);
  });
});

describe('colony water haul pricing', () => {
  test('the haul charge is deterministic, bounded and state-independent', () => {
    const litres = 7;
    expect(colonyWaterHaulCostCents(litres)).toBe(
      Math.round(litres * WATER_HAUL_CENTS_PER_L),
    );
    expect(colonyWaterHaulCostCents(litres)).toBe(
      colonyWaterHaulCostCents(litres),
    );
    const capL = COLONY_WATER_DEFAULT_L * 75;
    expect(colonyWaterHaulCostCents(capL * 10)).toBe(
      colonyWaterHaulCostCents(capL),
    );
    expect(colonyWaterHaulCostCents(0)).toBe(0);
    expect(colonyWaterHaulCostCents(-1)).toBe(0);
    expect(colonyWaterHaulCostCents(Number.NaN)).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PHASES).not.toBeAny();
expectTypeOf(beeDriftExposureFactor).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(activePollinationContractColonyIds).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createApiarySystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(effectiveHives).not.toBeAny();
expectTypeOf(forageWeatherFactor).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(pollinationFactor).not.toBeAny();

describe('forage gate breakdown', () => {
  test('the per-gate terms explain the index and driving rain grounds', () => {
    const optimal = forageGateFactors({
      tMaxC: 25,
      tMinC: 15,
      windMs: 2,
      precipMm: 0,
      blooming: true,
    });
    expect(optimal.grounded).toBe(false);
    expect(optimal.temperature).toBe(1);
    expect(optimal.rain).toBe(1);
    const storm = forageGateFactors({
      tMaxC: 25,
      tMinC: 15,
      windMs: 2,
      precipMm: 8,
      blooming: true,
    });
    expect(storm.grounded).toBe(true);
    expect(
      forageIndex({
        tMaxC: 25,
        tMinC: 15,
        windMs: 2,
        precipMm: 8,
        blooming: true,
      }),
    ).toBe(0);
    const lightRain = forageIndex({
      tMaxC: 25,
      tMinC: 15,
      windMs: 2,
      precipMm: 2.5,
      blooming: true,
    });
    expect(lightRain).toBeGreaterThan(0);
    expect(lightRain).toBeLessThan(1);
  });
});

describe('one pollination flight curve', () => {
  test('the agronomy helper delegates to the bees weather factor', () => {
    const weather = { tMinC: 12, tMaxC: 28, windMs: 3, precipMm: 1 };
    expect(pollinationForageWeather(weather)).toBe(
      forageWeatherFactor(weather),
    );
    expect(pollinationForageWeather({ ...weather, windMs: 12 })).toBeLessThan(
      pollinationForageWeather(weather),
    );
  });
});

describe('wrapped nectar season', () => {
  test('a season spanning the year boundary is in season on both sides', () => {
    expect(inSeasonWindow(355, 350, 20)).toBe(true);
    expect(inSeasonWindow(10, 350, 20)).toBe(true);
    expect(inSeasonWindow(100, 350, 20)).toBe(false);
    // A normal window keeps the plain interval.
    expect(inSeasonWindow(60, 60, 240)).toBe(true);
    expect(inSeasonWindow(59, 60, 240)).toBe(false);
  });
});

describe('per-acre hive requirement', () => {
  test('the deficit scales with field acres, not a bare total', () => {
    const perAcre = requiredHivesPerAcre('dry_bean');
    expect(perAcre).toBeGreaterThan(0);
    const small = pollinationHiveDeficit({
      cropId: 'dry_bean',
      acres: 10,
      effectiveHives: 10,
    });
    expect(small.requiredHives).toBe(Math.ceil(perAcre * 10));
    expect(small.deficit).toBe(false);
    // The same total hives is not enough for a ten-times larger field.
    const large = pollinationHiveDeficit({
      cropId: 'dry_bean',
      acres: 100,
      effectiveHives: 10,
    });
    expect(large.requiredHives).toBe(Math.ceil(perAcre * 100));
    expect(large.deficit).toBe(true);
  });
});

describe('potato pollination contract', () => {
  test('potato blooms without a hive requirement; a pollinated crop still needs hives', () => {
    // Catalog potato.json publishes pollination_effect: null, so the table
    // deliberately carries no potato entry even though it is a bloom crop.
    expect(requiredHivesPerAcre('potato')).toBe(0);
    expect(requiredHivesPerAcre('pumpkin')).toBeGreaterThan(0);
  });
});
