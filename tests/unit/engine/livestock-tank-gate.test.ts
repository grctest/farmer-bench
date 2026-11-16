/** Graded tank-temperature gate: stored bulk-tank state drives warm-tank dumps. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dairyTankTick,
  milkGrade,
  milkSpoilageShare,
  nextTankTempC,
  TANK_TEMP_AMBIENT_C,
  TANK_TEMP_TARGET_C,
  tankDumpNotice,
  tankDumpShare,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    lactationDay: 150,
    scc: 150,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function coolerEvent(state: FarmState) {
  return {
    id: 'EV-TEST-cooler_failure',
    eventId: 'cooler_failure',
    name: 'cooler_failure',
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    phase: state.clock.phase,
    startTick: state.clock.ticks,
    expiresAtTick: state.clock.ticks + 100,
    severity: 'medium' as const,
    affectedSystems: [],
  };
}

// @lat: [[unit-engine#Engine unit tests#graded tank-temperature gate]]
describe('graded tank-temperature gate', () => {
  test('failure warms the tank toward ambient; recovery cools to target', () => {
    expect(nextTankTempC(3, { coolerFailure: true })).toBe(6);
    expect(nextTankTempC(6, { coolerFailure: true })).toBe(9);
    expect(nextTankTempC(TANK_TEMP_AMBIENT_C, { coolerFailure: true })).toBe(
      TANK_TEMP_AMBIENT_C,
    );
    expect(nextTankTempC(9, { coolerFailure: false })).toBe(7.5);
    expect(nextTankTempC(3.5, { coolerFailure: false })).toBe(
      TANK_TEMP_TARGET_C,
    );
    expect(() => nextTankTempC(Number.NaN, { coolerFailure: true })).toThrow(
      RangeError,
    );
  });

  test('dump share is graded between the safe and full-dump marks', () => {
    expect(tankDumpShare(3)).toBe(0);
    expect(tankDumpShare(4)).toBe(0);
    expect(tankDumpShare(6)).toBe(0.4);
    expect(tankDumpShare(9)).toBe(1);
    expect(tankDumpShare(25)).toBe(1);
    expect(() => tankDumpShare(Number.NaN)).toThrow(RangeError);
  });

  test('dairyTankTick holds non-dairy tanks at the passing target', () => {
    expect(dairyTankTick({ isDairy: false, coolerFailure: true })).toEqual({
      tankTempC: TANK_TEMP_TARGET_C,
      dumpShare: 0,
    });
    expect(
      dairyTankTick({
        isDairy: true,
        priorTankTempC: 3,
        coolerFailure: true,
      }),
    ).toEqual({ tankTempC: 6, dumpShare: 0.4 });
  });

  test('tankDumpNotice stays quiet when nothing dumps', () => {
    expect(
      tankDumpNotice({
        herdId: 'H-D01',
        isDairy: true,
        night: true,
        coolerFailure: false,
        dumpShare: 0,
        productUnits: 10,
        tankTempC: 3,
      }),
    ).toBeNull();
    expect(
      tankDumpNotice({
        herdId: 'H-D01',
        isDairy: false,
        night: true,
        coolerFailure: true,
        dumpShare: 1,
        productUnits: 10,
        tankTempC: 9,
      }),
    ).toBeNull();
    const cooler = tankDumpNotice({
      herdId: 'H-D01',
      isDairy: true,
      night: true,
      coolerFailure: true,
      dumpShare: 0.4,
      productUnits: 10,
      tankTempC: 6,
    });
    expect(cooler?.code).toBe('COOLER_FAILURE');
    const warm = tankDumpNotice({
      herdId: 'H-D01',
      isDairy: true,
      night: true,
      coolerFailure: false,
      dumpShare: 0.4,
      productUnits: 10,
      tankTempC: 6,
    });
    expect(warm?.code).toBe('WARM_TANK');
  });

  test('milk grade labels the priced component economics', () => {
    expect(milkGrade({ fatPct: 3.5, proteinPct: 3.0, scc: 100 }).grade).toBe(
      'premium',
    );
    expect(milkGrade({ fatPct: 3.0, proteinPct: 2.8, scc: 300 }).grade).toBe(
      'standard',
    );
    expect(milkGrade({ fatPct: 2.6, proteinPct: 2.5, scc: 900 }).grade).toBe(
      'utility',
    );
  });

  test('spoilage grows with warmth and uncollected hours', () => {
    expect(milkSpoilageShare(3, 24)).toBe(0);
    expect(milkSpoilageShare(6, 0)).toBe(0);
    const short = milkSpoilageShare(6, 6);
    const long = milkSpoilageShare(6, 24);
    expect(short).toBeGreaterThan(0);
    expect(long).toBeGreaterThan(short);
    expect(milkSpoilageShare(9, 24)).toBe(1);
  });

  test('a cooler failure dumps gradually: partial first, full when hot', () => {
    const system = createLivestockSystem(catalog.animals);
    const starting = buildStartingState(catalog);
    const failed: FarmState = {
      ...starting,
      events: [coolerEvent(starting)],
      livestock: [dairyHerd()],
    };
    const afterFirst = system.run(failed, {
      completedClock: { ...failed.clock, phase: 'night' as const },
      seed: 'tank-gate-test',
    }) as FarmState;
    const firstHerd = afterFirst.livestock.find((herd) => herd.id === 'H-D01');
    // First failure tick warms 3 -> 6 C: a graded partial dump, not a wipe.
    expect(firstHerd?.tankTempC).toBe(6);
    const partialMilk = firstHerd?.productUnits ?? 0;
    expect(partialMilk).toBeGreaterThan(0);
    expect(
      afterFirst.notices.some((notice) => notice.code === 'COOLER_FAILURE'),
    ).toBe(true);

    const second = system.run(afterFirst, {
      completedClock: {
        ...afterFirst.clock,
        phase: 'night' as const,
        ticks: afterFirst.clock.ticks,
      },
      seed: 'tank-gate-test',
    }) as FarmState;
    const secondHerd = second.livestock.find((herd) => herd.id === 'H-D01');
    // Sustained failure reaches the full-dump mark and zeroes the tank.
    expect(secondHerd?.tankTempC).toBe(9);
    expect(secondHerd?.productUnits).toBe(0);
  });

  test('a healthy tank keeps the full milking and recovers after failure', () => {
    const system = createLivestockSystem(catalog.animals);
    const starting = buildStartingState(catalog);
    const healthy: FarmState = {
      ...starting,
      livestock: [dairyHerd()],
    };
    const runHealthy = system.run(healthy, {
      completedClock: { ...healthy.clock, phase: 'night' as const },
      seed: 'tank-gate-test',
    }) as FarmState;
    const healthyHerd = runHealthy.livestock.find(
      (herd) => herd.id === 'H-D01',
    );
    expect(healthyHerd?.tankTempC).toBe(3);
    expect(healthyHerd?.productUnits ?? 0).toBeGreaterThan(0);

    // A warm tank with the event over cools back toward target.
    const recovering: FarmState = {
      ...starting,
      livestock: [dairyHerd({ tankTempC: 9 })],
    };
    const runRecovering = system.run(recovering, {
      completedClock: { ...recovering.clock, phase: 'night' as const },
      seed: 'tank-gate-test',
    }) as FarmState;
    expect(
      runRecovering.livestock.find((herd) => herd.id === 'H-D01')?.tankTempC,
    ).toBe(7.5);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(TANK_TEMP_AMBIENT_C).not.toBeAny();
expectTypeOf(TANK_TEMP_TARGET_C).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dairyTankTick).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(milkGrade).not.toBeAny();
expectTypeOf(milkSpoilageShare).not.toBeAny();
expectTypeOf(nextTankTempC).not.toBeAny();
expectTypeOf(tankDumpNotice).not.toBeAny();
expectTypeOf(tankDumpShare).not.toBeAny();
