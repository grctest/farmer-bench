/** Calendar-only bloom and nectar-season helpers shared by the apiary tick and readouts. */

import {
  DAYS_PER_CROP_YEAR,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import { APIARY_BLOOM_CALENDAR } from './calibrated-livestock.ts';

/** Days after a forage cut that mown flowers stay out of nectar. */
export const FORAGE_CUT_NECTAR_WINDOW_DAYS = 45;

/** Converts a calendar month/day to its one-based March-origin crop-year run day. */
export function calendarMonthDayToRunDay(month: number, day: number): number {
  return runDayFromCalendarDate(month, day);
}

/** True when a one-based run day falls inside a possibly year-wrapping window. */
export function inSeasonWindow(
  day: number,
  startDay: number,
  endDay: number,
): boolean {
  return startDay <= endDay
    ? day >= startDay && day <= endDay
    : day >= startDay || day <= endDay;
}

/** True when a calendar day falls inside any calibrated bloom window. */
export function apiaryBloomActive(day: number): boolean {
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    return false;
  }
  return APIARY_BLOOM_CALENDAR.some((window) => {
    const start = calendarMonthDayToRunDay(window.startMonth, window.startDay);
    const end = calendarMonthDayToRunDay(window.endMonth, window.endDay);
    return inSeasonWindow(day, start, end);
  });
}

/** One calibrated bloom window projected to run days and a named forage. */
export interface BloomCalendarBand {
  readonly forage: string;
  readonly startDay: number;
  readonly endDay: number;
  readonly active: boolean;
}

/** The calibrated wildflower calendar with forage names and run-day bounds. */
export function bloomCalendarBands(day: number): readonly BloomCalendarBand[] {
  return APIARY_BLOOM_CALENDAR.map((window) => {
    const startDay = calendarMonthDayToRunDay(
      window.startMonth,
      window.startDay,
    );
    const endDay = calendarMonthDayToRunDay(window.endMonth, window.endDay);
    return {
      forage: window.forage,
      startDay,
      endDay,
      active: inSeasonWindow(day, startDay, endDay),
    };
  });
}

/** Next calibrated bloom window to open after `day`, wrapping to next spring. */
export function nextBloomWindow(
  day: number,
): { readonly forage: string; readonly startDay: number } | undefined {
  const bands = [...bloomCalendarBands(day)].sort(
    (left, right) => left.startDay - right.startDay,
  );
  const opening = bands.find((band) => band.startDay > day);
  const chosen = opening ?? bands[0];
  return chosen === undefined
    ? undefined
    : { forage: chosen.forage, startDay: chosen.startDay };
}

/** Structured nectar-season window published by apiary readouts. */
export interface NectarSeasonView {
  readonly startDay: number;
  readonly endDay: number;
  readonly active: boolean;
  readonly dailyNectarFlowKg: number;
}

/** Builds the published nectar-season window for one run day. */
export function nectarSeasonView(input: {
  readonly day: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly dailyNectarFlowKg: number;
}): NectarSeasonView {
  return {
    startDay: input.startDay,
    endDay: input.endDay,
    active: inSeasonWindow(input.day, input.startDay, input.endDay),
    dailyNectarFlowKg: input.dailyNectarFlowKg,
  };
}

/** Normalises a mown-field blackout end to a (yearIndex, day) pair. */
export function cutBlackoutUntilDate(input: {
  readonly cutYearIndex: number;
  readonly cutDay: number;
}): { readonly untilYearIndex: number; readonly untilDay: number } {
  const absoluteDay =
    input.cutYearIndex * DAYS_PER_CROP_YEAR +
    input.cutDay -
    1 +
    FORAGE_CUT_NECTAR_WINDOW_DAYS;
  const untilYearIndex = Math.floor(absoluteDay / DAYS_PER_CROP_YEAR);
  return {
    untilYearIndex,
    untilDay: absoluteDay - untilYearIndex * DAYS_PER_CROP_YEAR + 1,
  };
}
