/** Fixed crop-year calendar. */
import { describe, expect, test } from 'bun:test';
import {
  calendarDateFromRunDay,
  daylightHoursForRunDay,
  runDayFromCalendarDate,
  seasonForRunDay,
  weekdayForRunDay,
} from '../../../src/farmbench/core/calendar.ts';

describe('fixed crop-year calendar', () => {
  test('maps every month to the frozen March-start run-day table', () => {
    const monthStarts = [
      [3, 1],
      [4, 32],
      [5, 62],
      [6, 93],
      [7, 123],
      [8, 154],
      [9, 185],
      [10, 215],
      [11, 246],
      [12, 276],
      [1, 307],
      [2, 338],
    ] as const;
    for (const [month, runDay] of monthStarts) {
      expect(runDayFromCalendarDate(month, 1)).toBe(runDay);
      expect(calendarDateFromRunDay(runDay)).toEqual({ month, day: 1 });
    }
    expect(calendarDateFromRunDay(365)).toEqual({ month: 2, day: 28 });
  });

  test('labels seasons and advances weekdays across crop-year boundaries', () => {
    expect(seasonForRunDay(1)).toBe('spring');
    expect(seasonForRunDay(93)).toBe('summer');
    expect(seasonForRunDay(185)).toBe('fall');
    expect(seasonForRunDay(276)).toBe('winter');
    expect(weekdayForRunDay(1, 0)).toBe('Monday');
    expect(weekdayForRunDay(1, 1)).toBe('Tuesday');
    expect(weekdayForRunDay(365, 6)).toBe('Sunday');
  });

  test('returns plausible deterministic 42-degree daylight lengths', () => {
    const springEquinox = daylightHoursForRunDay(21);
    const summerSolstice = daylightHoursForRunDay(113);
    const winterSolstice = daylightHoursForRunDay(296);
    expect(springEquinox).toBeCloseTo(12, 0);
    expect(summerSolstice).toBeGreaterThan(15);
    expect(winterSolstice).toBeLessThan(9);
    expect(daylightHoursForRunDay(113)).toBe(summerSolstice);
  });

  test('rejects dates outside the fixed no-leap calendar', () => {
    expect(() => calendarDateFromRunDay(0)).toThrow(RangeError);
    expect(() => calendarDateFromRunDay(366)).toThrow(RangeError);
    expect(() => runDayFromCalendarDate(2, 29)).toThrow(RangeError);
  });
});
