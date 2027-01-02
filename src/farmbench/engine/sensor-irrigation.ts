/**
 * Sensor-informed irrigation advice.
 *
 * The reading is the field's true moisture plus a bounded, seeded error whose
 * size falls when an installed soil probe is active. The engine never reveals
 * the exact hidden moisture; the agent pays for a better instrument to act on.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import {
  catalogSensorCoversMoisture,
  coverageScaledNoise,
  publishedSensorNoiseMultiplier,
  sensorCatalogExpiry,
  sensorCoverageShare,
  sensorServiceNoiseMultiplier,
} from './info-sensors.ts';
import {
  compareInfoDates,
  type InfoDate,
  infoNotExpired,
} from './info-state.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FieldState } from './state/field-state.ts';
import type { SensorState } from './state/sensing-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Land, leases, and water#Farm utilities#Irrigation sensing and water delivery]]
declare module './state/sensing-state.ts' {
  interface SensorState {
    /** Last Night drift accrual, so repeated ticks in a day cannot stack. */
    readonly lastDriftYearIndex?: number;
    readonly lastDriftDay?: number;
    /** Catalog lifetime expiry mirrored from the installed record. */
    readonly expiresYearIndex?: number;
    readonly expiresDay?: number;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Registered tool that resolves this notice; agent-facing only. */
    readonly enablingTool?: string;
  }
}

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
export function accrueSensorDrift(
  driftBefore: number,
  daysElapsed: number,
): number {
  const drift = Number.isFinite(driftBefore)
    ? Math.max(0, Math.min(1, driftBefore))
    : 0;
  const days =
    Number.isFinite(daysElapsed) && daysElapsed > 0 ? daysElapsed : 0;
  return (
    Math.round(
      Math.min(1, drift + days * SENSOR_DRIFT_ACCRUAL_PER_DAY) * 1000,
    ) / 1000
  );
}

/** Night notice code for a moisture sensor whose drift now needs service. */
export const SENSOR_DRIFT_NOTICE_CODE = 'SENSOR_DRIFT_DUE';

/** Enabling tool that prices drift recovery. */
export const SENSOR_RECALIBRATION_ENABLING_TOOL = 'recalibrate_sensor';

/**
 * Drops installed sensor records past their catalogue lifetime from both the
 * rich `infoNetwork.sensors` list and the bounded `state.sensors` mirror.
 * Purpose: expiry is otherwise only consulted at read time, so a multi-year
 * run accumulates dead records until the mirror's bounded-array invariant
 * trips as a harness error. Owner: engine/sensor-irrigation.ts. Sync:
 * `sensorCatalogExpiry`/the mirrored expiry is the one lifetime authority, so
 * pruning and the advice multiplier agree on the last active day.
 */
export function pruneExpiredInstalledSensors(
  state: FarmState,
  current: InfoDate,
): FarmState {
  const info = state.extendedSystems?.infoNetwork;
  const installed = info?.sensors ?? [];
  const liveInstalled = installed.filter((sensor) =>
    infoNotExpired(
      {
        expiresYearIndex: sensor.expiresYearIndex,
        expiresDay: sensor.expiresDay,
      },
      current,
    ),
  );
  const mirror = state.sensors ?? [];
  const liveMirror = mirror.filter((sensor) => {
    if (
      sensor.expiresYearIndex !== undefined &&
      sensor.expiresDay !== undefined
    ) {
      return infoNotExpired(
        {
          expiresYearIndex: sensor.expiresYearIndex,
          expiresDay: sensor.expiresDay,
        },
        current,
      );
    }
    const expires = sensorCatalogExpiry(
      { yearIndex: sensor.installedYearIndex, day: sensor.installedDay },
      sensor.sensorId,
    );
    return expires === undefined || compareInfoDates(current, expires) <= 0;
  });
  const installedChanged = liveInstalled.length !== installed.length;
  const mirrorChanged = liveMirror.length !== mirror.length;
  if (!installedChanged && !mirrorChanged) return state;
  return {
    ...state,
    ...(mirrorChanged ? { sensors: liveMirror } : {}),
    ...(installedChanged && info !== undefined
      ? {
          extendedSystems: {
            ...state.extendedSystems,
            infoNetwork: { ...info, sensors: liveInstalled },
          },
        }
      : {}),
  };
}

/**
 * Live Night accrual for installed moisture sensors: the once-per-night
 * caller advancing `accrueSensorDrift` from the persisted install/service
 * date, so advice error widens until paid recalibration. Elapsed days are
 * clamped non-negative, drift is stamped once per day, accuracy is untouched.
 * Also prunes expired installs from both sensor lists so they stay bounded.
 */
export function advanceSensorDriftNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.phase !== 'night') return state;
  let next: FarmState = pruneExpiredInstalledSensors(state, {
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  const today = clock.yearIndex * 365 + clock.day;
  const sensors = [...(next.sensors ?? [])];
  const drifted: string[] = [];
  let changed = false;
  for (const [index, sensor] of sensors.entries()) {
    if (
      sensor.active !== true ||
      !RECALIBRABLE_SENSOR_KINDS.includes(sensor.kind)
    ) {
      continue;
    }
    const baseYear = sensor.lastDriftYearIndex ?? sensor.installedYearIndex;
    const baseDay = sensor.lastDriftDay ?? sensor.installedDay;
    if (!Number.isSafeInteger(baseYear) || !Number.isSafeInteger(baseDay)) {
      continue;
    }
    const elapsed = Math.max(0, today - (baseYear * 365 + baseDay));
    if (elapsed <= 0) continue;
    const before = sensor.drift ?? 0;
    const drift = accrueSensorDrift(before, elapsed);
    sensors[index] = {
      ...sensor,
      drift,
      lastDriftYearIndex: clock.yearIndex,
      lastDriftDay: clock.day,
    };
    changed = true;
    if (drift > before) drifted.push(sensor.id);
  }
  if (!changed) return next;
  next = { ...next, sensors };
  if (drifted.length > 0) {
    const notice = {
      id: `NOTICE-${SENSOR_DRIFT_NOTICE_CODE}-${clock.yearIndex}-${clock.day}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: SENSOR_DRIFT_NOTICE_CODE,
      enablingTool: SENSOR_RECALIBRATION_ENABLING_TOOL,
      message:
        `${drifted.length} moisture sensor(s) drifted overnight: ` +
        `${drifted.join(', ')}; use ${SENSOR_RECALIBRATION_ENABLING_TOOL} to restore accuracy`,
    };
    next = { ...next, notices: [...next.notices, notice] };
  }
  return next;
}

/** One sensor-informed irrigation recommendation. */
export interface IrrigationAdvice {
  readonly advisedMm: number;
  readonly uncappedDeficitMm: number;
  readonly observedMoistureMm: number;
  readonly noiseMultiplier: number;
  readonly confidencePct: number;
}

/**
 * Whether a sensor is past its service lifetime on the current date.
 * Purpose: the sensing mirror never clears `active`, so expiry is judged from
 * the mirrored expiry fields or, for legacy records, the catalog lifetime
 * counted from the install date (the same authority NAV uses).
 */
function sensorExpired(sensor: SensorState, current: InfoDate): boolean {
  const expiry =
    sensor.expiresYearIndex !== undefined && sensor.expiresDay !== undefined
      ? { yearIndex: sensor.expiresYearIndex, day: sensor.expiresDay }
      : sensorCatalogExpiry(
          { yearIndex: sensor.installedYearIndex, day: sensor.installedDay },
          sensor.sensorId,
        );
  return expiry !== undefined && compareInfoDates(current, expiry) > 0;
}

/** True when a sensor is active, still in lifetime and not out of service today. */
function sensorLive(sensor: SensorState, current: InfoDate): boolean {
  if (sensor.active !== true) return false;
  // Which devices cover the moisture reading is the shared focus authority in
  // `info-sensors.ts`; a distinct kind list here let the rain gauge count only
  // because its mirror happened to be relabelled `soil_moisture`.
  const catalogCoversMoisture = catalogSensorCoversMoisture(sensor.sensorId);
  const legacyCoversMoisture =
    sensor.kind === 'soil_probe' ||
    sensor.kind === 'soil_moisture' ||
    sensor.kind === 'weather_station';
  if (catalogCoversMoisture === false) return false;
  if (catalogCoversMoisture === undefined && !legacyCoversMoisture)
    return false;
  if (sensorExpired(sensor, current)) return false;
  if (
    sensor.outageUntilYearIndex !== undefined &&
    sensor.outageUntilDay !== undefined &&
    (current.yearIndex < sensor.outageUntilYearIndex ||
      (current.yearIndex === sensor.outageUntilYearIndex &&
        current.day < sensor.outageUntilDay))
  ) {
    return false;
  }
  return true;
}

/**
 * Live moisture sensors covering a field today. Published so the water desk
 * can tag a reading as sensor-informed without re-deriving the sensor state.
 */
export function moistureSensorCoverage(
  sensors: readonly SensorState[] | undefined,
  fieldId: string,
  current: InfoDate,
): number {
  let count = 0;
  for (const sensor of sensors ?? []) {
    if (sensor.fieldId !== undefined && sensor.fieldId !== fieldId) continue;
    if (!sensorLive(sensor, current)) continue;
    count += 1;
  }
  return count;
}

/** Noise multiplier of the active field sensors relevant to moisture. */
export function moistureNoiseMultiplier(
  sensors: readonly SensorState[] | undefined,
  fieldId: string,
  current: InfoDate,
  fieldAcres?: number,
): number {
  let multiplier = 1;
  for (const sensor of sensors ?? []) {
    if (sensor.fieldId !== undefined && sensor.fieldId !== fieldId) continue;
    if (!sensorLive(sensor, current)) continue;
    const published = publishedSensorNoiseMultiplier(sensor.sensorId);
    // No published noise means no catalog authority: an unknown id is
    // neutral rather than trusting a caller-visible accuracy claim.
    if (published === undefined) continue;
    // The catalog multiplier is the fresh baseline; drift and accuracy widen
    // it through the one published service curve (see info-sensors).
    const serviceNoise = sensorServiceNoiseMultiplier(published, sensor);
    // A field device only tightens the share of the field its coverage reaches,
    // so one 60-acre probe cannot claim a 200-acre field.
    const share = sensorCoverageShare(
      sensor.coverageAcres,
      fieldAcres,
      sensor.fieldId === undefined,
    );
    multiplier *= coverageScaledNoise(serviceNoise, share);
  }
  return Math.max(0.15, Math.min(1, multiplier));
}

/** Returns advice from a noisy reading of field moisture. */
export function sensorIrrigationAdvice(
  field: FieldState,
  sensors: readonly SensorState[] | undefined,
  current: InfoDate,
  seed: string,
): IrrigationAdvice {
  const noise = moistureNoiseMultiplier(
    sensors,
    field.id,
    current,
    field.acres,
  );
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
    Math.round(
      (1 - driftAfter) * SENSOR_RECALIBRATION_ACCURACY_RECOVERY_SHARE * 1000,
    ) / 1000;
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
        | 'EXPIRED'
        | 'INSUFFICIENT_FUNDS';
    };

/**
 * Priced sensor recalibration writing drift toward zero: a bounded paid
 * recovery with one named price rather than a free reset. The effect curve
 * decides the new drift/accuracy, never the caller.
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
  // A device past its service lifetime is dead hardware: replacing it is the
  // only recovery, so never charge a recalibration visit for it.
  if (sensorExpired(sensor, { yearIndex: clock.yearIndex, day: clock.day })) {
    return { ok: false, state, code: 'EXPIRED' };
  }
  if (state.finance.cashCents < SENSOR_RECALIBRATION_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const driftBefore = sensor.drift ?? 0;
  const effect = sensorRecalibrationEffect(driftBefore);
  // Missing accuracy starts from the catalog baseline so a paid visit always
  // has something to restore; 1 would make the gain a no-op.
  const published = publishedSensorNoiseMultiplier(sensor.sensorId);
  const accuracyBefore =
    sensor.accuracy ?? (published === undefined ? 1 : 1 - published);
  // Accuracy is a quality index capped at the catalog best case: a paid visit
  // restores drift toward zero, it never upgrades hardware past the published
  // multiplier, or one visit would neutralise drift for the device lifetime.
  const accuracyCap = published === undefined ? 1 : Math.max(0, 1 - published);
  const accuracy = Math.max(
    0,
    Math.min(accuracyCap, accuracyBefore + effect.accuracyGain),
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

/** Priced, agent-invocable recovery published for one drifted sensor. */
export interface SensorRecalibrationAction {
  readonly sensorId: string;
  readonly drift: number;
  readonly costCents: number;
  readonly enablingTool: typeof SENSOR_RECALIBRATION_ENABLING_TOOL;
  readonly recalibrate: (
    state: FarmState,
    clock: SimClock,
  ) => SensorRecalibrationResult;
}

/**
 * Observation-side handle for the priced recalibration tool.
 * Purpose: the priced recovery is reachable through one named action whose
 * `recalibrate` call is `recalibrateSensor`, so a tool or readout cannot quote
 * a different price or write a different drift curve. Owner: sensor-irrigation.
 */
export function sensorRecalibrationAction(
  state: FarmState,
  sensorId: string,
): SensorRecalibrationAction | undefined {
  const sensor = (state.sensors ?? []).find((item) => item.id === sensorId);
  if (
    sensor === undefined ||
    sensor.active !== true ||
    !RECALIBRABLE_SENSOR_KINDS.includes(sensor.kind)
  ) {
    return undefined;
  }
  return {
    sensorId,
    drift: Math.max(0, Math.min(1, sensor.drift ?? 0)),
    costCents: SENSOR_RECALIBRATION_COST_CENTS,
    enablingTool: SENSOR_RECALIBRATION_ENABLING_TOOL,
    recalibrate: (current, clock) =>
      recalibrateSensor(current, sensorId, clock),
  };
}
