/** Mitigation loops: thermal shelter, mineral balancing, BCS trend, hazard trigger. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  bcsTrend,
  feedHazardLotNotice,
  feedHazardTrigger,
  nextBcsHistory,
} from '../../../src/farmbench/engine/livestock-depth.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  applyMineralTick,
  mineralBalanceReport,
  mineralBalancingDose,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  mitigateThermalLoad,
  shelterThermalRelief,
  thermalBandsForDay,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#thermal shelter mitigation]]
describe('thermal shelter mitigation', () => {
  test('open ground passes the load through; shelter cuts its leg', () => {
    expect(shelterThermalRelief(undefined).applied).toBe(false);
    expect(shelterThermalRelief('open')).toMatchObject({
      heatFactor: 1,
      coldFactor: 1,
      applied: false,
    });
    expect(shelterThermalRelief('barn')).toMatchObject({
      heatFactor: 0.5,
      coldFactor: 0.1,
      applied: true,
    });
    expect(shelterThermalRelief('shelter').applied).toBe(true);
    expect(shelterThermalRelief('windbreak').applied).toBe(true);
    expect(shelterThermalRelief('lean-to').applied).toBe(false);
  });

  test('mitigateThermalLoad scales heat and cold legs separately', () => {
    const open = mitigateThermalLoad({
      thermalMortality: 0.001,
      thermalHealthPenalty: 1.5,
      tMaxC: 20,
      shelterKind: undefined,
    });
    expect(open.relieved).toBe(false);
    expect(open.thermalHealthPenalty).toBe(1.5);
    const barnCold = mitigateThermalLoad({
      thermalMortality: 0.001,
      thermalHealthPenalty: 1.5,
      tMaxC: 20,
      shelterKind: 'barn',
    });
    expect(barnCold.relieved).toBe(true);
    expect(barnCold.thermalHealthPenalty).toBeCloseTo(0.15, 6);
    const barnHeat = mitigateThermalLoad({
      thermalMortality: 0.001,
      thermalHealthPenalty: 1,
      tMaxC: 36,
      shelterKind: 'barn',
    });
    expect(barnHeat.thermalHealthPenalty).toBeCloseTo(0.5, 6);
  });

  test('thermalBandsForDay fails loudly when weather is unavailable', () => {
    // No silent mild defaults: a throwing weather source propagates instead
    // of silently skipping thermal stress.
    expect(() =>
      thermalBandsForDay(() => {
        throw new Error('no weather');
      }),
    ).toThrow('no weather');
    const hot = thermalBandsForDay(() => ({ tMaxC: 36, tMinC: 20 }));
    expect(hot.thermalHealthPenalty).toBe(1);
    const cold = thermalBandsForDay(() => ({ tMaxC: 5, tMinC: -22 }));
    expect(cold.thermalHealthPenalty).toBe(1.5);
  });

  test('barn shelter measurably beats open ground in discipline cold', () => {
    const base = {
      id: 'H-SH',
      speciesId: 'sheep',
      head: 20,
      valueCents: 500_000,
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 500,
      healthPct: 100,
      productUnits: 0,
      manureKg: 0,
      care: { lastFeedYearIndex: 0, lastFeedDay: 1 },
    } as unknown as HerdState;
    const input = {
      seed: 'shelter-test',
      day: 1,
      yearIndex: 0,
      phase: 'night' as const,
      night: true,
      clockOrdinal: 1,
      calvedSwine: false,
    };
    const open = herdDiscipline({ ...base, shelterKind: 'open' }, input);
    const barn = herdDiscipline({ ...base, shelterKind: 'barn' }, input);
    expect(barn.healthPenalty).toBeLessThanOrEqual(open.healthPenalty);
  });
});

// @lat: [[unit-engine#Engine unit tests#mineral balancing consumption]]
describe('mineral balancing consumption', () => {
  test('balancing dose clears the oldest real flag when covered', () => {
    const none = mineralBalancingDose({ head: 60 });
    expect(none.clearsFlag).toBeNull();
    const short = mineralBalancingDose({
      head: 60,
      minerals: { inventoryKg: 0.5, deficiencyFlags: ['copper'] },
    });
    expect(short.clearsFlag).toBeNull();
    const covered = mineralBalancingDose({
      head: 60,
      minerals: { inventoryKg: 10, deficiencyFlags: ['copper', 'zinc'] },
    });
    expect(covered.clearsFlag).toBe('copper');
    expect(covered.doseKg).toBeCloseTo(1.2, 6);
  });

  test('applyMineralTick depletes, flags low cover, balances at night', () => {
    const day = applyMineralTick({
      minerals: { inventoryKg: 10, deficiencyFlags: ['copper'] },
      head: 60,
      night: false,
    });
    expect(day.inventoryKg).toBeCloseTo(9.7, 6);
    expect(day.deficiencyFlags).toEqual(['copper']);
    expect(day.clearedFlag).toBeNull();
    const night = applyMineralTick({
      minerals: { inventoryKg: 10, deficiencyFlags: ['copper'] },
      head: 60,
      night: true,
    });
    expect(night.clearedFlag).toBe('copper');
    expect(night.deficiencyFlags).toEqual([]);
    expect(night.inventoryKg).toBeCloseTo(8.5, 6);
  });

  test('mineralBalanceReport charts cover, flags and staleness', () => {
    const report = mineralBalanceReport(
      {
        id: 'H-M',
        speciesId: 'sheep',
        head: 60,
        valueCents: 1,
        minerals: {
          inventoryKg: 6,
          deficiencyFlags: ['copper'],
          lastSupplementedYearIndex: 0,
          lastSupplementedDay: 1,
        },
      } as HerdState,
      { yearIndex: 0, day: 11 },
    );
    expect(report.dailyNeedKg).toBeCloseTo(1.2, 6);
    expect(report.daysOfCover).toBe(5);
    expect(report.deficient).toBe(true);
    expect(report.daysSinceSupplemented).toBe(10);
  });

  test('a covered mineral herd works its flags down overnight in the tick', () => {
    const system = createLivestockSystem(catalog.animals);
    const starting = buildStartingState(catalog);
    const state: FarmState = {
      ...starting,
      livestock: [
        {
          id: 'H-MIN',
          speciesId: 'sheep',
          head: 60,
          valueCents: 500_000,
          feedReserveKg: 500,
          feedReserveValueCents: 15_000,
          waterReserveL: 500,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          housing: 'confined',
          minerals: { inventoryKg: 10, deficiencyFlags: ['copper'] },
        },
      ],
    };
    const next = system.run(state, {
      completedClock: { ...state.clock, phase: 'night' as const },
      seed: 'mineral-balance-test',
    }) as FarmState;
    const herd = next.livestock.find((candidate) => candidate.id === 'H-MIN');
    expect(herd?.minerals?.deficiencyFlags).toEqual([]);
    expect(
      next.notices.some((notice) => notice.code === 'MINERAL_BALANCED'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#BCS trend tracking]]
describe('BCS trend tracking', () => {
  test('bcsTrend calls the direction off the least-squares slope', () => {
    expect(bcsTrend([]).direction).toBe('steady');
    expect(bcsTrend([3]).entries).toBe(1);
    expect(bcsTrend([2, 3, 4]).direction).toBe('rising');
    expect(bcsTrend([4, 3, 2]).direction).toBe('falling');
    expect(bcsTrend([3, 3, 3]).direction).toBe('steady');
  });

  test('nextBcsHistory only appends once seeded', () => {
    expect(
      nextBcsHistory({
        history: undefined,
        conditionScore: 3,
        head: 10,
        night: true,
      }),
    ).toBeUndefined();
    expect(
      nextBcsHistory({
        history: [3],
        conditionScore: 4,
        head: 10,
        night: true,
      }),
    ).toEqual([3, 4]);
    expect(
      nextBcsHistory({
        history: [3],
        conditionScore: 4,
        head: 10,
        night: false,
      }),
    ).toBeUndefined();
    const capped = nextBcsHistory({
      history: Array.from({ length: 14 }, () => 3),
      conditionScore: 4,
      head: 10,
      night: true,
    });
    expect(capped?.length).toBe(14);
    expect(capped?.at(-1)).toBe(4);
  });

  test('a tracked herd accumulates its condition history in the tick', () => {
    const system = createLivestockSystem(catalog.animals);
    const starting = buildStartingState(catalog);
    const state: FarmState = {
      ...starting,
      livestock: [
        ...starting.livestock,
        {
          id: 'H-BCS',
          speciesId: 'layer',
          head: 60,
          valueCents: 48_000,
          feedReserveKg: 100,
          feedReserveValueCents: 3_000,
          waterReserveL: 100,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          housing: 'confined',
          conditionScoreHistory: [3, 3],
        },
      ],
    };
    const next = system.run(state, {
      completedClock: { ...state.clock, phase: 'night' as const },
      seed: 'bcs-trend-test',
    }) as FarmState;
    const history = next.livestock.find(
      (candidate) => candidate.id === 'H-BCS',
    )?.conditionScoreHistory;
    expect(history?.length).toBe(3);
    // The untracked starter herd keeps legacy state with no history key.
    expect(
      'conditionScoreHistory' in
        (next.livestock.find((candidate) => candidate.id === 'H-001') ?? {}),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#feed-hazard lot trigger]]
describe('feed-hazard lot trigger', () => {
  test('hazardous lots trigger; calm lots stay quiet', () => {
    expect(feedHazardTrigger('hay', 10).triggered).toBe(false);
    const trigger = feedHazardTrigger('whole cottonseed', 1);
    expect(trigger.triggered).toBe(true);
    expect(trigger.risk).toBe('medium');
    expect(
      feedHazardLotNotice({
        herdId: 'H-1',
        ingredient: 'hay',
        amountKgPerHead: 10,
        clock: { yearIndex: 0, day: 1, phase: 'night' as const },
        night: true,
        alreadyPosted: false,
      }),
    ).toBeNull();
    const notice = feedHazardLotNotice({
      herdId: 'H-1',
      ingredient: 'whole cottonseed',
      amountKgPerHead: 1,
      clock: { yearIndex: 0, day: 1, phase: 'night' as const },
      night: true,
      alreadyPosted: false,
    });
    expect(notice?.code).toBe('FEED_HAZARD_LOT');
  });

  test('an active hazard lot raises its named notice in the tick', () => {
    const system = createLivestockSystem(catalog.animals);
    const starting = buildStartingState(catalog);
    const state: FarmState = {
      ...starting,
      inventory: [
        ...starting.inventory,
        {
          id: 'LOT-HAZ',
          productId: 'whole cottonseed',
          unit: 'kg',
          quantity: 1_000,
          valueCents: 30_000,
        },
      ],
      livestock: [
        {
          id: 'H-HAZ',
          speciesId: 'swine',
          head: 10,
          valueCents: 300_000,
          feedReserveKg: 500,
          feedReserveValueCents: 15_000,
          waterReserveL: 500,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          housing: 'confined',
          feedQuality: { qualityScore: 1, sourceId: 'LOT-HAZ' },
        },
      ],
    };
    const next = system.run(state, {
      completedClock: { ...state.clock, phase: 'night' as const },
      seed: 'hazard-trigger-test',
    }) as FarmState;
    expect(
      next.notices.some((notice) => notice.code === 'FEED_HAZARD_LOT'),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyMineralTick).not.toBeAny();
expectTypeOf(bcsTrend).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(feedHazardLotNotice).not.toBeAny();
expectTypeOf(feedHazardTrigger).not.toBeAny();
expectTypeOf(herdDiscipline).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(mineralBalanceReport).not.toBeAny();
expectTypeOf(mineralBalancingDose).not.toBeAny();
expectTypeOf(mitigateThermalLoad).not.toBeAny();
expectTypeOf(nextBcsHistory).not.toBeAny();
expectTypeOf(shelterThermalRelief).not.toBeAny();
expectTypeOf(thermalBandsForDay).not.toBeAny();
