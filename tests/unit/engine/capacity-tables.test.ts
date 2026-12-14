/** Phase capacity tables against Plan 01 and 09. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { daylightHoursForRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  initialClock,
  PHASES,
  phaseWindow,
  type SimClock,
} from '../../../src/farmbench/engine/clock.ts';
import {
  overlapWithDaylight,
  phaseCapacity,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';

const resources = { crew: 2, machines: 1, trucks: 1 };

/** At. */
function at(day: number, phase: SimClock['phase']): SimClock {
  return { ...initialClock(), day, phase };
}

// @lat: [[unit-engine#Engine unit tests#phase capacity tables against Plan 01 and 09]]
describe('phase capacity tables against Plan 01 and 09', () => {
  test('published phase windows and hours match the canonical table', () => {
    const expected = {
      morning: {
        startHour: 6,
        endHour: 12,
        interactive: true,
        maxRounds: 10,
      },
      afternoon: {
        startHour: 12,
        endHour: 17,
        interactive: true,
        maxRounds: 10,
      },
      evening: {
        startHour: 17,
        endHour: 21,
        interactive: true,
        maxRounds: 10,
      },
      night: {
        startHour: 21,
        endHour: 6,
        interactive: false,
        maxRounds: 0,
      },
    } as const;
    const expectedHours = {
      morning: 6,
      afternoon: 5,
      evening: 4,
      night: 9,
    } as const;
    for (const phase of PHASES) {
      const window = phaseWindow(phase);
      expect(window).toMatchObject(expected[phase]);
      expect((window.endHour - window.startHour + 24) % 24).toBe(
        expectedHours[phase],
      );
    }
  });

  test('crew, machine and truck hours scale with resource counts', () => {
    const clock = at(172, 'morning');
    const cases = [
      {
        crew: 0,
        machines: 0,
        trucks: 0,
        crewHours: 6,
        machineHours: 0,
        truckHours: 0,
      },
      {
        crew: 1,
        machines: 2,
        trucks: 3,
        crewHours: 6,
        machineHours: 12,
        truckHours: 18,
      },
      {
        crew: 4,
        machines: 3,
        trucks: 2,
        crewHours: 24,
        machineHours: 18,
        truckHours: 12,
      },
    ] as const;
    for (const entry of cases) {
      const capacity = phaseCapacity(clock, entry);
      expect(capacity.windowHours).toBe(6);
      expect(capacity.crewHours).toBe(entry.crewHours);
      expect(capacity.machineHours).toBe(entry.machineHours);
      expect(capacity.truckHours).toBe(entry.truckHours);
      expect(capacity.fieldHours).toBe(
        overlapWithDaylight(6, 12, daylightHoursForRunDay(172)),
      );
    }
  });

  test('daylight overlap matches each interactive window by season', () => {
    for (const day of [1, 92, 172, 276, 355]) {
      const daylight = daylightHoursForRunDay(day);
      for (const phase of ['morning', 'afternoon', 'evening'] as const) {
        const window = phaseWindow(phase);
        const capacity = phaseCapacity(at(day, phase), resources);
        expect(capacity.fieldHours).toBeCloseTo(
          overlapWithDaylight(window.startHour, window.endHour, daylight),
          12,
        );
      }
    }
    expect(phaseCapacity(at(172, 'morning'), resources).fieldHours).toBe(6);
    expect(phaseCapacity(at(172, 'afternoon'), resources).fieldHours).toBe(5);
    expect(phaseCapacity(at(326, 'evening'), resources).fieldHours).toBe(0);
  });

  test('night is only a field window when lights are fitted', () => {
    for (const day of [1, 172, 355]) {
      const dark = phaseCapacity(at(day, 'night'), resources);
      const lit = phaseCapacity(at(day, 'night'), {
        ...resources,
        nightLights: true,
      });
      expect(dark.windowHours).toBe(9);
      expect(dark.fieldHours).toBe(0);
      expect(lit.fieldHours).toBe(9);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PHASES).not.toBeAny();
expectTypeOf(daylightHoursForRunDay).not.toBeAny();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(overlapWithDaylight).not.toBeAny();
expectTypeOf(phaseCapacity).not.toBeAny();
expectTypeOf(phaseWindow).not.toBeAny();
