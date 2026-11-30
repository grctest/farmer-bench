/**
 * Sensor-informed irrigation advice.
 *
 * The reading is the field's true moisture plus a bounded, seeded error whose
 * size falls when an installed soil probe is active. The engine never reveals
 * the exact hidden moisture; the agent pays for a better instrument to act on.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { publishedSensorNoiseMultiplier } from './info-sensors.ts';
import type { InfoDate } from './info-state.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FieldState } from './state/field-state.ts';
import type { SensorState } from './state/sensing-state.ts';
import type { FarmState } from './state/types.ts';

/** Target share of field capacity after irrigation. */
export const IRRIGATION_TARGET_FRACTION = 0.75;

/** Maximum error in millimetres with no sensor coverage. */
export const BASE_MOISTURE_ERROR_MM = 12;

/** Upper bound on one irrigation recommendation. */
export const MAX_ADVISED_IRRIGATION_MM = 50;

/** Priced cost of one sensor recalibration visit (integer cents). */
export const SENSOR_RECALIBRATION_COST_CENTS = 3_500;

/**
 * Share of residual drift retained after one priced recalibration.
 * Purpose: recalibration writes drift toward zero but never fully erases it,
 * so repeated visits have diminishing returns. Owner: sensor-irrigation;
 * Sync: drift itself is generated/aged by the sensing seam; this is only the
 * priced recovery curve read through `accuracy` by `moistureNoiseMultiplier`.
 */
export const SENSOR_RECALIBRATION_DRIFT_RETAINED_SHARE = 0.25;

/** Accuracy points recovered toward perfect per recalibration (0..1). */
export const SENSOR_RECALIBRATION_ACCURACY_RECOVERY_SHARE = 0.5;

/**
 * Bounded drift accrued per elapsed day on an installed moisture sensor.
 * Purpose: the drift-generation rate the audit found missing — probes foul
 * and stations ice over time, so advice error widens until the priced
 * recalibration below writes it back toward zero. Provisional
 * (estimate/low) until probe-fouling logs calibrate it.
 */
export const SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02;

/**
 * Drift after elapsed days without service, bounded 0..1. Pure: the
 * sensing seam owns when to call it per Night tick; recalibrateSensor owns
 * the only recovery. Both ends clamp so drift never escapes the unit
 * interval the invariants enforce.
 */
export function accrueSensorDrift(driftBefore: number, daysElapsed: number): number {
  const drift = Number.isFinite(driftBefore)
    ? Math.max(0, Math.min(1, driftBefore))
    : 0;
  const days =
    Number.isFinite(daysElapsed) && daysElapsed > 0 ? daysElapsed : 0;
  return (
    Math.round(Math.min(1, drift + days * SENSOR_DRIFT_ACCRUAL_PER_DAY) * 1000) / 1000
  );
}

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

/** Sensor kinds whose drift feeds the moisture advice error. */
const RECALIBRABLE_SENSOR_KINDS: readonly SensorState['kind'][] = [
  'soil_probe',
  'soil_moisture',
  'weather_station',
];

/**
 * Priced recalibration effect curve: drift written toward zero, accuracy
 * partially recovered. Purpose: the single published recovery so advice error
 * shrinks through `moistureNoiseMultiplier` without touching the sensing
 * seam that generates drift. Both outputs clamp to [0,1].
 */
export function sensorRecalibrationEffect(driftBefore: number): {
  readonly driftAfter: number;
  readonly accuracyGain: number;
} {
  const drift = Number.isFinite(driftBefore)
    ? Math.max(0, Math.min(1, driftBefore))
    : 0;
  const driftAfter =
    Math.round(drift * SENSOR_RECALIBRATION_DRIFT_RETAINED_SHARE * 1000) / 1000;
  const accuracyGain =
    Math.round((1 - driftAfter) * SENSOR_RECALIBRATION_ACCURACY_RECOVERY_SHARE * 1000) /
    1000;
  return { driftAfter, accuracyGain };
}

/** Result of a priced sensor recalibration. */
export type SensorRecalibrationResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly sensorId: string;
        readonly driftBefore: number;
        readonly driftAfter: number;
        readonly costCents: number;
      };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code:
        | 'UNKNOWN_SENSOR'
        | 'NOT_ACTIVE'
        | 'UNSUPPORTED_KIND'
        | 'INSUFFICIENT_FUNDS';
    };

/**
 * Priced sensor recalibration writing drift toward zero.
 * Purpose: gives drifted moisture sensors a bounded paid recovery with one
 * named price instead of a free reset; the effect curve above decides the new
 * drift/accuracy, never the caller. Owner: sensor-irrigation; Sync: drift
 * generation/aging stays in the sensing seam — this only spends cash and
 * writes the recovered values the advice multiplier already reads.
 */
export function recalibrateSensor(
  state: FarmState,
  sensorId: string,
  clock: SimClock,
): SensorRecalibrationResult {
  const index = (state.sensors ?? []).findIndex(
    (sensor) => sensor.id === sensorId,
  );
  const sensor = state.sensors?.[index];
  if (sensor === undefined) return { ok: false, state, code: 'UNKNOWN_SENSOR' };
  if (sensor.active !== true) return { ok: false, state, code: 'NOT_ACTIVE' };
  if (!RECALIBRABLE_SENSOR_KINDS.includes(sensor.kind)) {
    return { ok: false, state, code: 'UNSUPPORTED_KIND' };
  }
  if (state.finance.cashCents < SENSOR_RECALIBRATION_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const driftBefore = sensor.drift ?? 0;
  const effect = sensorRecalibrationEffect(driftBefore);
  const accuracyBefore = sensor.accuracy ?? 1;
  const accuracy = Math.max(
    0,
    Math.min(1, accuracyBefore + effect.accuracyGain),
  );
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Sensor recalibration ${sensorId}`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: SENSOR_RECALIBRATION_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: SENSOR_RECALIBRATION_COST_CENTS,
      },
    ],
  );
  const sensors = [...(state.sensors ?? [])];
  sensors[index] = {
    ...sensor,
    drift: effect.driftAfter,
    accuracy: Math.round(accuracy * 1000) / 1000,
  };
  return {
    ok: true,
    state: {
      ...state,
      sensors,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      sensorId,
      driftBefore,
      driftAfter: effect.driftAfter,
      costCents: SENSOR_RECALIBRATION_COST_CENTS,
    },
  };
}
