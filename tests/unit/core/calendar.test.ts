/** Fixed crop-year calendar. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type {
  CalendarDate,
  Season,
  Weekday,
} from '../../../src/farmbench/core/calendar.ts';
import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  daylightHoursForRunDay,
  janDayOfYearFromRunDay,
  monthDayToOrdinal,
  runDayFromCalendarDate,
  runDayFromJanDayOfYear,
  seasonForRunDay,
  weekdayForRunDay,
} from '../../../src/farmbench/core/calendar.ts';

// @lat: [[unit-core#Core unit tests#fixed crop-year calendar]]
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

  test('converts run days to Jan-based day-of-year for published-date tables', () => {
    // May 1 (corn optimum) is run day 62 and Jan day 121.
    expect(janDayOfYearFromRunDay(62)).toBe(121);
    // Oct 1 (wheat optimum) is run day 215 and Jan day 274.
    expect(janDayOfYearFromRunDay(215)).toBe(274);
    expect(janDayOfYearFromRunDay(1)).toBe(60);
    expect(janDayOfYearFromRunDay(365)).toBe(59);
    expect(() => janDayOfYearFromRunDay(0)).toThrow(RangeError);
  });

  test('wraps multi-year run days past 365', () => {
    expect(janDayOfYearFromRunDay(366)).toBe(60);
    expect(janDayOfYearFromRunDay(365 + 62)).toBe(121);
  });

  test('maps month/day to a real-month-length ordinal across crop years', () => {
    expect(monthDayToOrdinal(10, 15)).toBe(229);
    expect(monthDayToOrdinal(2, 28)).toBe(365);
    expect(monthDayToOrdinal(10, 15)).not.toBe((10 - 1) * 30 + 15);
    expect(monthDayToOrdinal(3, 1, 1)).toBe(366);
    expect(monthDayToOrdinal(2, 28, 1)).toBe(730);
    for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
      const date = calendarDateFromRunDay(day);
      expect(monthDayToOrdinal(date.month, date.day)).toBe(day);
    }
    expect(() => monthDayToOrdinal(2, 29)).toThrow(RangeError);
    expect(() => monthDayToOrdinal(13, 1)).toThrow(RangeError);
    expect(() => monthDayToOrdinal(3, 1, -1)).toThrow(RangeError);
  });

  test('inverts Jan day-of-year back to run days', () => {
    expect(runDayFromJanDayOfYear(121)).toBe(62);
    expect(runDayFromJanDayOfYear(274)).toBe(215);
    expect(runDayFromJanDayOfYear(60)).toBe(1);
    expect(runDayFromJanDayOfYear(59)).toBe(365);
    for (let jan = 1; jan <= 365; jan += 1) {
      expect(janDayOfYearFromRunDay(runDayFromJanDayOfYear(jan))).toBe(jan);
    }
    expect(() => runDayFromJanDayOfYear(0)).toThrow(RangeError);
    expect(() => runDayFromJanDayOfYear(366)).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DAYS_PER_CROP_YEAR).not.toBeAny();
expectTypeOf<typeof DAYS_PER_CROP_YEAR>().toEqualTypeOf<365>();
expectTypeOf(calendarDateFromRunDay).not.toBeAny();
expectTypeOf(calendarDateFromRunDay).returns.toEqualTypeOf<CalendarDate>();
expectTypeOf(daylightHoursForRunDay).not.toBeAny();
expectTypeOf(daylightHoursForRunDay).returns.toBeNumber();
expectTypeOf(janDayOfYearFromRunDay).not.toBeAny();
expectTypeOf(monthDayToOrdinal).not.toBeAny();
expectTypeOf(monthDayToOrdinal).returns.toBeNumber();
expectTypeOf(runDayFromCalendarDate).not.toBeAny();
expectTypeOf(runDayFromCalendarDate).returns.toBeNumber();
expectTypeOf(runDayFromJanDayOfYear).not.toBeAny();
expectTypeOf(seasonForRunDay).not.toBeAny();
expectTypeOf(seasonForRunDay).returns.toEqualTypeOf<Season>();
expectTypeOf(seasonForRunDay(1)).toEqualTypeOf<Season>();
expectTypeOf(weekdayForRunDay).not.toBeAny();
expectTypeOf(weekdayForRunDay).returns.toEqualTypeOf<Weekday>();
