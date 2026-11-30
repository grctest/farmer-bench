/**
 * Sensor-informed irrigation advice.
 *
 * The reading is the field's true moisture plus a bounded, seeded error whose
 * size falls when an installed soil probe is active. The engine never reveals
 * the exact hidden moisture; the agent pays for a better instrument to act on.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { publishedSensorNoiseMultiplier } from './info-sensors.ts';
import type { InfoDate } from './info-state.ts';
import type { FieldState } from './state/field-state.ts';
import type { SensorState } from './state/sensing-state.ts';

/** Target share of field capacity after irrigation. */
export const IRRIGATION_TARGET_FRACTION = 0.75;

/** Maximum error in millimetres with no sensor coverage. */
export const BASE_MOISTURE_ERROR_MM = 12;

/** Upper bound on one irrigation recommendation. */
export const MAX_ADVISED_IRRIGATION_MM = 50;

/** One sensor-informed irrigation recommendation. */
export interface IrrigationAdvice {
  readonly advisedMm: number;
  readonly uncappedDeficitMm: number;
  readonly observedMoistureMm: number;
  readonly noiseMultiplier: number;
  readonly confidencePct: number;
}

/** Noise multiplier of the active field sensors relevant to moisture. */
export function moistureNoiseMultiplier(
  sensors: readonly SensorState[] | undefined,
  fieldId: string,
  current: InfoDate,
): number {
  let multiplier = 1;
  for (const sensor of sensors ?? []) {
    if (sensor.active !== true) continue;
    if (
      sensor.kind !== 'soil_probe' &&
      sensor.kind !== 'soil_moisture' &&
      sensor.kind !== 'weather_station'
    ) {
      continue;
    }
    if (sensor.fieldId !== undefined && sensor.fieldId !== fieldId) continue;
    if (
      sensor.outageUntilYearIndex !== undefined &&
      sensor.outageUntilDay !== undefined &&
      (current.yearIndex < sensor.outageUntilYearIndex ||
        (current.yearIndex === sensor.outageUntilYearIndex &&
          current.day < sensor.outageUntilDay))
    ) {
      continue;
    }
    const published = publishedSensorNoiseMultiplier(sensor.sensorId);
    const noise =
      published ?? Math.max(0.15, Math.min(1, sensor.accuracy ?? 1));
    multiplier *= Math.max(0.15, Math.min(1, noise));
  }
  return Math.max(0.15, Math.min(1, multiplier));
}

// @lat: [[land-water#Farm utilities]]
/** Returns advice from a noisy reading of field moisture. */
export function sensorIrrigationAdvice(
  field: FieldState,
  sensors: readonly SensorState[] | undefined,
  current: InfoDate,
  seed: string,
): IrrigationAdvice {
  const noise = moistureNoiseMultiplier(sensors, field.id, current);
  const draw = uniform(
    seed,
    'sensors',
    current.day,
    rngPhaseCoordinate(current.yearIndex, 'morning', 'moisture', field.id),
    0,
  );
  const errorMm = (draw * 2 - 1) * BASE_MOISTURE_ERROR_MM * noise;
  const observedMoistureMm = Math.max(0, field.soil.waterMm + errorMm);
  const targetMm = field.soil.fieldCapacityMm * IRRIGATION_TARGET_FRACTION;
  const uncappedDeficitMm = Math.round(targetMm - observedMoistureMm);
  const advisedMm = Math.max(
    0,
    Math.min(MAX_ADVISED_IRRIGATION_MM, uncappedDeficitMm),
  );
  return {
    advisedMm,
    uncappedDeficitMm,
    observedMoistureMm: Math.round(observedMoistureMm * 10) / 10,
    noiseMultiplier: noise,
    confidencePct: Math.round((1 - noise) * 100),
  };
}
