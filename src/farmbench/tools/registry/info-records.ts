/** Maps rich information-economy records onto the sensing, marketing and water state. */

import { sensorStateKindForCatalog } from '../../engine/info-sensors.ts';
import {
  type ForecastSubmission,
  type InstalledSensor,
  isPriceForecastVariable,
  type MarketingPlanRecord,
  type ScoutingRecord,
  type StripTrialRecord,
} from '../../engine/info-state.ts';
import type { ScoutingSummary } from '../../engine/scouting.ts';
import type {
  FieldState,
  ForecastRecordState,
  MarketingPlanState,
  ScoutingObservationState,
  SensorState,
  StripTrialState,
} from '../../engine/state/types.ts';

/** Clamp unit. */
function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Information economy]]
/** Maps an installed sensor to the bounded public `SensorState` seam. */
export function toSensorState(sensor: InstalledSensor): SensorState {
  const kind: SensorState['kind'] = sensorStateKindForCatalog(sensor);
  return {
    id: sensor.id,
    sensorId: sensor.sensorId,
    kind,
    installedYearIndex: sensor.installedAt.yearIndex,
    installedDay: sensor.installedAt.day,
    expiresYearIndex: sensor.expiresYearIndex,
    expiresDay: sensor.expiresDay,
    ...(sensor.fieldId === null ? {} : { fieldId: sensor.fieldId }),
    coverageAcres: sensor.coverageAcres ?? 0,
    // `accuracy` is a quality index (1 = perfect): the irrigation advice
    // consumer in engine/sensor-irrigation.ts reads it as quality, never noise.
    accuracy: clampUnit(1 - sensor.noiseMultiplier),
    drift: 0,
    active: true,
  };
}

/** Scouting pressure. */
function scoutingPressure(record: ScoutingRecord): number {
  const values = record.observation.values;
  if (record.focus === 'pest') {
    return clampUnit(Math.max(values['insects'] ?? 0, values['disease'] ?? 0));
  }
  if (record.focus === 'weed') return clampUnit(values['weedPressure'] ?? 0);
  if (record.focus === 'nutrient') {
    return clampUnit((values['nitrateNitrogenKgHa'] ?? 0) / 120);
  }
  if (record.focus === 'moisture') {
    return clampUnit((values['precipitationMm7d'] ?? 0) / 80);
  }
  return clampUnit(values['cumulativeQuality'] ?? 0);
}

/** Per-guild noised observation for a pest/weed visit record. */
function guildPressureFromRecord(
  record: ScoutingRecord,
): ScoutingObservationState['guildPressure'] {
  if (record.focus !== 'pest' && record.focus !== 'weed') return undefined;
  const values = record.observation.values;
  return {
    weeds: clampUnit(values['weeds'] ?? values['weedPressure'] ?? 0),
    insects: clampUnit(values['insects'] ?? 0),
    disease: clampUnit(values['disease'] ?? 0),
  };
}

/** Maps a scouting visit to the bounded per-field `ScoutingObservationState`. */
export function toScoutingObservationState(
  record: ScoutingRecord,
  treatment?: ScoutingObservationState['treatment'],
): ScoutingObservationState {
  const pressure = scoutingPressure(record);
  const guildPressure = guildPressureFromRecord(record);
  return {
    id: record.id,
    yearIndex: record.observedAt.yearIndex,
    day: record.observedAt.day,
    focus: record.focus,
    pressure,
    ...(guildPressure === undefined ? {} : { guildPressure }),
    uncertainty: clampUnit(1 - record.observation.precision),
    source: record.noiseMultiplier < 1 ? 'sensor' : 'walk',
    ...(treatment === undefined ? {} : { treatment }),
  };
}

/** Prepends a scouting observation to a field, keeping the bounded history. */
export function appendFieldScoutingObservation(
  field: FieldState,
  observation: ScoutingObservationState,
  limit = 12,
): FieldState {
  return {
    ...field,
    scoutingHistory: [observation, ...(field.scoutingHistory ?? [])].slice(
      0,
      limit,
    ),
  };
}

/** Maps a strip trial to the bounded public `StripTrialState` seam. */
export function toStripTrialState(
  trial: StripTrialRecord,
  stripAcres?: number,
): StripTrialState {
  return {
    id: trial.id,
    fieldId: trial.fieldId,
    cropId: trial.cropId,
    varietyId: trial.varietyB,
    treatment: trial.varietyB,
    controlTreatment: trial.varietyA,
    stripAcres: stripAcres ?? 1,
    startedYearIndex: trial.startYearIndex,
    startedDay: trial.startDay,
    seasonsObserved: 0,
    status: 'running',
  };
}

/** Maps a marketing-plan record to the bounded public plan seam. */
export function toMarketingPlanState(
  plan: MarketingPlanRecord,
): MarketingPlanState {
  return {
    id: `MP-${plan.revision}`,
    createdYearIndex: plan.recordedAt.yearIndex,
    createdDay: plan.recordedAt.day,
    status: 'active',
    targets: plan.crops.map((crop) => ({
      cropId: crop.cropId,
      targetPriceCentsPerUnit: Math.round(crop.targetPriceCentsPerUnit ?? 0),
      plannedSharePct: crop.plannedSalePct,
      plannedQuantity: crop.plannedAcres,
    })),
    ...(plan.notes === undefined ? {} : { note: plan.notes }),
  };
}

/** Maps a forecast submission to the bounded public forecast seam. */
export function toForecastRecordState(
  submission: ForecastSubmission,
  priceUnit = 'bu',
): ForecastRecordState {
  const horizonDays = Math.max(
    1,
    submission.targetYearIndex * 365 +
      submission.targetDay -
      (submission.submittedAt.yearIndex * 365 + submission.submittedAt.day),
  );
  const isPrice = isPriceForecastVariable(submission.variable);
  return {
    id: submission.id,
    topic: isPrice ? 'price' : 'weather',
    subjectId: isPrice
      ? (submission.subjectId ?? submission.variable)
      : submission.variable,
    yearIndex: submission.submittedAt.yearIndex,
    day: submission.submittedAt.day,
    horizonDays,
    forecastValue: submission.value,
    ...(submission.p10 === undefined ? {} : { p10: submission.p10 }),
    ...(submission.p90 === undefined ? {} : { p90: submission.p90 }),
    unit: isPrice
      ? `cents/${priceUnit}`
      : submission.variable === 'rainProbability'
        ? 'pct'
        : submission.variable === 'precipMm'
          ? 'mm'
          : 'C',
  };
}

/** Paginates flattened scouting records with validation, preserving unpaginated shape. */
export function paginateScoutingFields(
  fields: readonly { fieldId: string; records: readonly ScoutingRecord[] }[],
  cursor: number,
  limit: number,
  summaries: ScoutingSummary[],
):
  | { error: { field: 'cursor' | 'limit'; reason: string } }
  | {
      data: {
        items: { fieldId: string; record: ScoutingRecord }[];
        nextCursor: number | null;
        total: number;
        summaries: ScoutingSummary[];
      };
    } {
  if (!Number.isSafeInteger(cursor) || cursor < 0) {
    return {
      error: {
        field: 'cursor',
        reason: 'cursor must be a non-negative safe integer',
      },
    };
  }
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    return {
      error: {
        field: 'limit',
        reason: 'limit must be a positive safe integer',
      },
    };
  }
  const records = fields.flatMap((entry) =>
    entry.records.map((record) => ({ fieldId: entry.fieldId, record })),
  );
  const items = records.slice(cursor, cursor + limit);
  return {
    data: {
      items,
      nextCursor: cursor + limit < records.length ? cursor + limit : null,
      total: records.length,
      summaries,
    },
  };
}
