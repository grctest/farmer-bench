// @lat: [[core-primitives#Core primitives#Calendar]]
/** Provides the fixed crop-year calendar and date, season, weekday, and daylight conversions. */
/**
 * Frozen crop-year length in days (365, no leap day).
 *
 * Purpose: the single horizon used by the clock, absoluteRunDay, attempt
 * horizons and the 1460-tick year golden runs assume. Owner: core/calendar.ts.
 * Sync: TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY; the clock
 * owns the four phase boundaries. Changing this breaks date conversions and
 * golden comparability.
 */
export const DAYS_PER_CROP_YEAR = 365;
/**
 * Phase boundaries in one simulated day; the clock owns the canonical four.
 *
 * Purpose: scales a crop year into addressable phase ends for attempt
 * horizons and sleep clamps. Owner: engine/clock.ts owns the phase list; this
 * mirror lives in core/calendar.ts. Sync: must equal the clock's phase count;
 * changing it changes TICKS_PER_CROP_YEAR and every golden run.
 */
export const PHASES_PER_DAY = 4;
/**
 * Number of phase-end ticks in one crop year (1460).
 *
 * Purpose: bounds attempt horizons, Night-close cadence and retention windows
 * without callers re-deriving the product. Owner: core/calendar.ts.
 * Sync: must stay DAYS_PER_CROP_YEAR * PHASES_PER_DAY; a change invalidates
 * golden hashes and all tick-addressed evidence.
 */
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

/**
 * Axial tilt in degrees used by the daylight declination.
 * Owner: core/calendar.ts. Sync: degrees; frozen for comparability.
 */
const AXIAL_TILT_DEGREES = 23.44;
/**
 * Spring-equinox day offset (Jan-based, non-leap).
 * Owner: core/calendar.ts. Sync: days in the declination sine; frozen.
 */
const SPRING_EQUINOX_DAY_OFFSET = 81;
/**
 * Hours in one day, scaling the daylight-hours acos result.
 * Owner: core/calendar.ts. Sync: hours; frozen for comparability.
 */
const HOURS_PER_DAY = 24;
/**
 * Week length for the fixed-origin weekday math.
 * Owner: core/calendar.ts. Sync: days; keep aligned with WEEKDAYS.
 */
const DAYS_PER_WEEK = 7;
/**
 * Bounds for the daylight cosine hour angle before acos.
 * Owner: core/calendar.ts. Sync: unitless clamps; frozen for comparability.
 */
const COSINE_CLAMP_MIN = -1;
const COSINE_CLAMP_MAX = 1;

/** Fixed March-to-February, no-leap crop-year month order; sync with CROP_YEAR_MONTHS. */
export type CalendarMonth = (typeof CROP_YEAR_MONTHS)[number];
/** The four fixed three-month seasons returned by seasonForRunDay. */
export type Season = 'spring' | 'summer' | 'fall' | 'winter';
/** Monday-first weekday order used by weekdayForRunDay; no host Date arithmetic. */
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

// @lat: [[core-primitives#Core primitives#Calendar]]
export function monthDayToOrdinal(
  month: number,
  day: number,
  yearIndex = 0,
): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  return yearIndex * DAYS_PER_CROP_YEAR + runDayFromCalendarDate(month, day);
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
  const weekdayIndex =
    ((yearIndex % DAYS_PER_WEEK) + runDay - 1) % DAYS_PER_WEEK;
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
    ((AXIAL_TILT_DEGREES * Math.PI) / 180) *
    Math.sin(
      (2 * Math.PI * (dayOfYear - SPRING_EQUINOX_DAY_OFFSET)) /
        DAYS_PER_CROP_YEAR,
    );
  const cosineHourAngle =
    -Math.tan(DAYLIGHT_LATITUDE_RADIANS) * Math.tan(declination);
  const boundedCosine = Math.max(
    COSINE_CLAMP_MIN,
    Math.min(COSINE_CLAMP_MAX, cosineHourAngle),
  );
  return (HOURS_PER_DAY * Math.acos(boundedCosine)) / Math.PI;
}

/** Validates the simulation's one-based day coordinate. */
function assertRunDay(runDay: number): void {
  if (
    !Number.isSafeInteger(runDay) ||
    runDay < 1 ||
    runDay > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(
      `run day must be an integer from 1 through ${DAYS_PER_CROP_YEAR}`,
    );
  }
}

/** Returns the fixed non-leap month length used by the synthetic calendar. */
export function daysInMonth(month: number): number {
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
  if (
    !Number.isSafeInteger(janDay) ||
    janDay < 1 ||
    janDay > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(
      `Jan day-of-year must be an integer from 1 through ${DAYS_PER_CROP_YEAR}`,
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
