/**
 * Projects a field's soil temperature a few weeks forward from the seeded
 * weather so a contractor-week scan can require both free crew-days and a
 * plantable seedbed instead of sending an agent to a cold week.
 */
import type { ClimateCatalog } from '../catalog/schemas.ts';
import { runDayFromJanDayOfYear } from '../core/calendar.ts';
import { projectSoilTemperatureC } from './soil.ts';
import type { FarmState } from './state/types.ts';
import {
  finalPlantingDayForCrop,
  timingSlopeForCrop,
} from './timing-curves.ts';
import { fieldWeatherProfileForField, weatherForField } from './weather.ts';

/** Fallback soil-temperature gate when no crop slope is published. */
export const DEFAULT_PLANTING_MIN_SOIL_TEMP_C = 4;

/** Longest horizon (days) a soil-temperature projection is trusted for. */
export const SOIL_TEMP_PROJECTION_HORIZON_DAYS = 56;

/** Minimum seedbed soil temperature for a crop, or the published default. */
export function plantingMinSoilTempC(cropId?: string): number {
  if (cropId === undefined || cropId.length === 0) {
    return DEFAULT_PLANTING_MIN_SOIL_TEMP_C;
  }
  return (
    timingSlopeForCrop(cropId)?.slope.minSoilTempC ??
    DEFAULT_PLANTING_MIN_SOIL_TEMP_C
  );
}

/** Jan-based first day of a 0-based crop-year week. */
export function weekStartJanDay(weekIndex: number): number {
  return Math.min(365, Math.max(1, weekIndex * 7 + 1));
}

/**
 * Published planting-window bounds for a crop: the cold gate and the final
 * planting day. `null` marks an unpublished deadline so a scan stays
 * capacity-only for that crop.
 */
export function plantingWindowGateForCrop(cropId?: string): {
  readonly minSoilTempC: number;
  readonly finalPlantingDay: number | null;
  readonly finalPlantingRunDay: number | null;
} {
  const normalized =
    cropId === undefined || cropId.length === 0 ? undefined : cropId;
  const finalPlantingDay =
    normalized === undefined ? null : finalPlantingDayForCrop(normalized);
  return {
    minSoilTempC: plantingMinSoilTempC(normalized),
    finalPlantingDay,
    finalPlantingRunDay:
      finalPlantingDay === null
        ? null
        : runDayFromJanDayOfYear(finalPlantingDay),
  };
}

/** True when a 0-based week starts on or before the crop's final planting day. */
export function plantingWindowAllowsWeek(
  cropId: string | undefined,
  weekIndex: number,
): boolean {
  if (cropId === undefined || cropId.length === 0) return true;
  const finalDay = finalPlantingDayForCrop(cropId);
  if (finalDay === null) return true;
  return weekStartJanDay(weekIndex) <= finalDay;
}

/** Projects a field's soil temperature to the start of an absolute run day. */
export function projectedSoilTemperatureCForDay(
  state: FarmState,
  field: FarmState['fields'][number],
  seed: string,
  day: number,
  yearIndex: number = state.clock.yearIndex,
  climateCatalog?: ClimateCatalog,
): number {
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const targetOrdinal = yearIndex * 365 + day;
  if (targetOrdinal <= nowOrdinal) return field.soil.temperatureC;
  const span = Math.min(
    SOIL_TEMP_PROJECTION_HORIZON_DAYS,
    targetOrdinal - nowOrdinal,
  );
  const profile = fieldWeatherProfileForField(field);
  const dailyMeans: number[] = [];
  for (let offset = 1; offset <= span; offset += 1) {
    const ordinal = nowOrdinal + offset;
    const weather = weatherForField({
      seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      ...(climateCatalog === undefined ? {} : { climateCatalog }),
      yearIndex: Math.floor(ordinal / 365),
      day: (ordinal % 365) + 1,
      fieldId: field.id,
      profile,
    });
    dailyMeans.push((weather.tMinC + weather.tMaxC) / 2);
  }
  return projectSoilTemperatureC(field.soil.temperatureC, dailyMeans);
}

/**
 * Builds a week-acceptance predicate that requires the field's projected soil
 * temperature for that week to clear the crop's cold gate. Returns `undefined`
 * when the field is unknown so callers fall back to capacity-only scans.
 */
export function plantingSoilTempPredicate(
  state: FarmState,
  options: {
    readonly fieldId: string;
    readonly cropId?: string;
    readonly seed: string;
    readonly climateCatalog?: ClimateCatalog;
  },
): ((weekIndex: number) => boolean) | undefined {
  const field = state.fields.find(
    (candidate) => candidate.id === options.fieldId,
  );
  if (field === undefined) return undefined;
  const minSoilTempC = plantingMinSoilTempC(options.cropId);
  return (weekIndex: number) => {
    if (!plantingWindowAllowsWeek(options.cropId, weekIndex)) return false;
    const day = weekStartJanDay(weekIndex);
    const projected = projectedSoilTemperatureCForDay(
      state,
      field,
      options.seed,
      day,
      state.clock.yearIndex,
      options.climateCatalog,
    );
    return projected >= minSoilTempC;
  };
}
