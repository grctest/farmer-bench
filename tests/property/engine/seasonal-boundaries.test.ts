/** Seasonal and clock boundaries. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  calendarDateFromRunDay,
  daylightHoursForRunDay,
  seasonForRunDay,
  type Weekday,
  weekdayForRunDay,
} from '../../../src/farmbench/core/calendar.ts';
import {
  advancePhase,
  clockAtTick,
  initialClock,
  PHASES,
} from '../../../src/farmbench/engine/clock.ts';

const TICKS_PER_YEAR = 365 * PHASES.length;

// @lat: [[property-engine#Engine property tests#seasonal and clock boundaries]]
describe('seasonal and clock boundaries', () => {
  test('clockAtTick agrees with iterative phase advancement for a full year', () => {
    let clock = initialClock();
    for (let tick = 0; tick <= TICKS_PER_YEAR; tick += 1) {
      expect(clockAtTick(tick)).toEqual(clock);
      if (tick < TICKS_PER_YEAR) {
        const next = advancePhase(clock);
        expect(next.ticks).toBe(clock.ticks + 1);
        expect(
          next.yearIndex * TICKS_PER_YEAR +
            (next.day - 1) * 4 +
            PHASES.indexOf(next.phase),
        ).toBe(tick + 1);
        clock = next;
      }
    }
    expect(clockAtTick(TICKS_PER_YEAR)).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: TICKS_PER_YEAR,
    });
  });

  test('phase progression is monotonic and rolls day/year exactly once', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: TICKS_PER_YEAR - 1 }), (tick) => {
        const clock = clockAtTick(tick);
        const next = advancePhase(clock);
        expect(next.ticks).toBe(tick + 1);
        expect(
          next.yearIndex * TICKS_PER_YEAR + next.day * 4,
        ).toBeGreaterThanOrEqual(
          clock.yearIndex * TICKS_PER_YEAR + clock.day * 4,
        );
        if (clock.phase !== 'night') {
          expect(next.day).toBe(clock.day);
          expect(next.yearIndex).toBe(clock.yearIndex);
          const phaseIndex = PHASES.indexOf(clock.phase);
          const expectedPhase = PHASES[phaseIndex + 1];
          if (expectedPhase === undefined)
            throw new Error('missing next phase');
          expect(next.phase).toBe(expectedPhase);
        } else if (clock.day < 365) {
          expect(next.day).toBe(clock.day + 1);
          expect(next.phase).toBe('morning');
          expect(next.yearIndex).toBe(clock.yearIndex);
        } else {
          expect(next.day).toBe(1);
          expect(next.phase).toBe('morning');
          expect(next.yearIndex).toBe(clock.yearIndex + 1);
        }
      }),
    );
  });

  test('season boundaries map to the published day ranges', () => {
    expect(seasonForRunDay(1)).toBe('spring');
    expect(seasonForRunDay(92)).toBe('spring');
    expect(seasonForRunDay(93)).toBe('summer');
    expect(seasonForRunDay(184)).toBe('summer');
    expect(seasonForRunDay(185)).toBe('fall');
    expect(seasonForRunDay(275)).toBe('fall');
    expect(seasonForRunDay(276)).toBe('winter');
    expect(seasonForRunDay(365)).toBe('winter');
    expect(calendarDateFromRunDay(1)).toEqual({ month: 3, day: 1 });
    expect(calendarDateFromRunDay(365)).toEqual({ month: 2, day: 28 });
  });

  test('weekdays stay continuous across crop-year rollover', () => {
    const lastDay = weekdayForRunDay(365, 0);
    const firstDayNextYear = weekdayForRunDay(1, 1);
    expect(WEEKDAY_AFTER[lastDay]).toBe(firstDayNextYear);
    for (let day = 1; day < 365; day += 1) {
      expect(weekdayForRunDay(day + 1, 0)).toBe(
        WEEKDAY_AFTER[weekdayForRunDay(day, 0)],
      );
    }
  });

  test('daylight is continuous and winter is materially shorter than summer', () => {
    let previous = daylightHoursForRunDay(1);
    for (let day = 2; day <= 365; day += 1) {
      const current = daylightHoursForRunDay(day);
      expect(current).toBeGreaterThan(0);
      expect(current).toBeLessThanOrEqual(24);
      expect(Math.abs(current - previous)).toBeLessThan(0.5);
      previous = current;
    }
    expect(daylightHoursForRunDay(172)).toBeGreaterThan(13.4);
    expect(daylightHoursForRunDay(355)).toBeLessThan(11);
    expect(daylightHoursForRunDay(172)).toBeGreaterThan(
      daylightHoursForRunDay(355),
    );
  });
});

const WEEKDAY_AFTER: Readonly<Record<Weekday, Weekday>> = {
  Monday: 'Tuesday',
  Tuesday: 'Wednesday',
  Wednesday: 'Thursday',
  Thursday: 'Friday',
  Friday: 'Saturday',
  Saturday: 'Sunday',
  Sunday: 'Monday',
};

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PHASES).not.toBeAny();
expectTypeOf(advancePhase).not.toBeAny();
expectTypeOf(calendarDateFromRunDay).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(daylightHoursForRunDay).not.toBeAny();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(seasonForRunDay).not.toBeAny();
expectTypeOf(weekdayForRunDay).not.toBeAny();
