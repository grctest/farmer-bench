/** Phase capacity. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import {
  overlapWithDaylight,
  phaseCapacity,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';

const resources = { crew: 2, machines: 1, trucks: 1 };

// @lat: [[unit-engine#Engine unit tests#phase capacity]]
describe('phase capacity', () => {
  test('reports window, daylight, and resource hours', () => {
    const capacity = phaseCapacity(initialClock(), resources);
    expect(capacity.phase).toBe('morning');
    expect(capacity.windowHours).toBe(6);
    expect(capacity.crewHours).toBe(12);
    expect(capacity.machineHours).toBe(6);
    expect(capacity.truckHours).toBe(6);
    expect(capacity.daylightHours).toBeGreaterThan(10.8);
    expect(capacity.fieldHours).toBeGreaterThan(0);
    expect(capacity.fieldHours).toBeLessThanOrEqual(capacity.windowHours);
  });

  test('night has no field hours without lights', () => {
    const night = phaseCapacity(
      { ...initialClock(), phase: 'night' },
      resources,
    );
    expect(night.windowHours).toBe(9);
    expect(night.fieldHours).toBe(0);
    const lit = phaseCapacity(
      { ...initialClock(), phase: 'night' },
      { ...resources, nightLights: true },
    );
    expect(lit.fieldHours).toBe(9);
  });

  test('daylight overlap handles sunrise and sunset', () => {
    expect(overlapWithDaylight(6, 12, 12)).toBe(6);
    expect(overlapWithDaylight(6, 12, 10)).toBe(5);
    expect(overlapWithDaylight(18, 21, 12)).toBe(0);
    expect(overlapWithDaylight(6, 12, 0)).toBe(0);
  });

  test('winter field hours are shorter than summer field hours', () => {
    const winter = phaseCapacity({ ...initialClock(), day: 350 }, resources);
    const summer = phaseCapacity({ ...initialClock(), day: 172 }, resources);
    expect(winter.fieldHours).toBeLessThan(summer.fieldHours);
  });

  test('rejects fractional and negative resource counts', () => {
    expect(() =>
      phaseCapacity(initialClock(), { ...resources, crew: 1.5 }),
    ).toThrow('non-negative integers');
    expect(() =>
      phaseCapacity(initialClock(), { ...resources, machines: -1 }),
    ).toThrow('non-negative integers');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(overlapWithDaylight).not.toBeAny();
expectTypeOf(phaseCapacity).not.toBeAny();
