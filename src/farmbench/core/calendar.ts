// @lat: [[core-primitives#Core primitives#Calendar]]
/** Provides the fixed crop-year calendar and date, season, weekday, and daylight conversions. */
/** Frozen crop-year length in days. Owner: core/calendar.ts. */
export const DAYS_PER_CROP_YEAR = 365;
/** Simulation phases in one day; the clock phase list owns the canonical four. */
export const PHASES_PER_DAY = 4;
/** Ticks (phase ends) in one crop year. */
export const TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY;
export const CROP_YEAR_MONTHS = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2,
] as const;
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Shared weekdays constant used across calendar calculations. */
export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;
const DAYLIGHT_LATITUDE_RADIANS = (42 * Math.PI) / 180;

/** Named calendar month variant used across calendar. */
export type CalendarMonth = (typeof CROP_YEAR_MONTHS)[number];
/** Named season variant used across calendar. */
export type Season = 'spring' | 'summer' | 'fall' | 'winter';
/** Named weekday variant used across calendar. */
export type Weekday = (typeof WEEKDAYS)[number];

/** Structured calendar date exchanged between calendar callers. */
export interface CalendarDate {
  readonly month: CalendarMonth;
  readonly day: number;
}

// @lat: [[simulation#Simulation core#Absolute day and horizons]]
/** Converts a clock coordinate into a zero-based absolute run day.
 *
 * The engine clock is one-based per crop year; attempt horizons and sleep
 * clamping must compare simulated days across year boundaries, so both use
 * this single conversion rather than re-deriving the arithmetic locally.
 */
export function absoluteRunDay(yearIndex: number, day: number): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError('day must be a safe integer within the crop year');
  }
  return yearIndex * DAYS_PER_CROP_YEAR + day - 1;
}

/** Converts a one-based run day into the fixed March-to-February calendar date. */
export function calendarDateFromRunDay(runDay: number): CalendarDate {
  assertRunDay(runDay);
  let remaining = runDay;
  for (const month of CROP_YEAR_MONTHS) {
    const length = daysInMonth(month);
    if (remaining <= length) {
      return { month, day: remaining };
    }
    remaining -= length;
  }
  throw new RangeError('run day is outside the fixed crop-year calendar');
}

/** Converts a no-leap calendar month/day into its one-based crop-year run day. */
export function runDayFromCalendarDate(month: number, day: number): number {
  const cropYearMonth = CROP_YEAR_MONTHS.find(
    (candidate) => candidate === month,
  );
  if (cropYearMonth === undefined) {
    throw new RangeError('month must be an integer from 1 through 12');
  }
  const monthLength = daysInMonth(cropYearMonth);
  if (!Number.isSafeInteger(day) || day < 1 || day > monthLength) {
    throw new RangeError('day is invalid for the selected no-leap month');
  }

  let runDay = 1;
  for (const currentMonth of CROP_YEAR_MONTHS) {
    if (currentMonth === cropYearMonth) {
      return runDay + day - 1;
    }
    runDay += daysInMonth(currentMonth);
  }
  throw new RangeError('month is outside the fixed crop-year calendar');
}

/** Labels a run day using the benchmark's four fixed three-month seasons. */
export function seasonForRunDay(runDay: number): Season {
  const { month } = calendarDateFromRunDay(runDay);
  if (month >= 3 && month <= 5) {
    return 'spring';
  }
  if (month >= 6 && month <= 8) {
    return 'summer';
  }
  if (month >= 9 && month <= 11) {
    return 'fall';
  }
  return 'winter';
}

/** Computes weekdays from the fixed crop-year origin without host Date arithmetic. */
export function weekdayForRunDay(runDay: number, yearIndex = 0): Weekday {
  assertRunDay(runDay);
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  const weekdayIndex = ((yearIndex % 7) + runDay - 1) % 7;
  const weekday = WEEKDAYS[weekdayIndex];
  if (weekday === undefined) {
    throw new RangeError('weekday calculation produced an invalid index');
  }
  return weekday;
}

/** Estimates solar daylight hours for the standard farm latitude of 42 degrees north. */
export function daylightHoursForRunDay(runDay: number): number {
  const date = calendarDateFromRunDay(runDay);
  const dayOfYear = dayOfYearFromCalendarDate(date);
  const declination =
    ((23.44 * Math.PI) / 180) *
    Math.sin((2 * Math.PI * (dayOfYear - 81)) / 365);
  const cosineHourAngle =
    -Math.tan(DAYLIGHT_LATITUDE_RADIANS) * Math.tan(declination);
  const boundedCosine = Math.max(-1, Math.min(1, cosineHourAngle));
  return (24 * Math.acos(boundedCosine)) / Math.PI;
}

/** Validates the simulation's one-based day coordinate. */
function assertRunDay(runDay: number): void {
  if (!Number.isSafeInteger(runDay) || runDay < 1 || runDay > 365) {
    throw new RangeError('run day must be an integer from 1 through 365');
  }
}

/** Returns the fixed non-leap month length used by the synthetic calendar. */
function daysInMonth(month: number): number {
  if (!Number.isSafeInteger(month) || month < 1 || month > 12) {
    throw new RangeError('month must be an integer from 1 through 12');
  }
  const length = MONTH_LENGTHS[month - 1];
  if (length === undefined) {
    throw new RangeError('month is missing from the fixed calendar');
  }
  return length;
}

/** Converts a calendar date to its non-leap Gregorian day-of-year for daylight calculation. */
function dayOfYearFromCalendarDate(date: CalendarDate): number {
  let dayOfYear = date.day;
  for (let month = 1; month < date.month; month += 1) {
    dayOfYear += daysInMonth(month);
  }
  return dayOfYear;
}

/**
 * Converts a crop-year run day to its Jan-based (Gregorian, non-leap)
 * day-of-year. Agronomy tables published against extension-service dates
 * (planting optima, final planting dates) use this basis; call sites that
 * feed those tables must convert instead of passing run days through.
 * Multi-year clocks wrap cleanly: run day 366 is Jan 1 of the next cycle.
 */
export function janDayOfYearFromRunDay(runDay: number): number {
  if (!Number.isSafeInteger(runDay) || runDay < 1) {
    throw new RangeError('run day must be a positive safe integer');
  }
  const wrapped = ((runDay - 1) % DAYS_PER_CROP_YEAR) + 1;
  return dayOfYearFromCalendarDate(calendarDateFromRunDay(wrapped));
}

/**
 * Inverse of {@link janDayOfYearFromRunDay}: converts a Jan-based
 * (Gregorian, non-leap) day-of-year to its crop-year run day. Used by tests
 * and drivers that schedule on published calendar dates.
 */
export function runDayFromJanDayOfYear(janDay: number): number {
  if (!Number.isSafeInteger(janDay) || janDay < 1 || janDay > 365) {
    throw new RangeError(
      'Jan day-of-year must be an integer from 1 through 365',
    );
  }
  let month = 1;
  let remaining = janDay;
  while (month <= 12) {
    const length = daysInMonth(month);
    if (remaining <= length) break;
    remaining -= length;
    month += 1;
  }
  return runDayFromCalendarDate(month, remaining);
}
