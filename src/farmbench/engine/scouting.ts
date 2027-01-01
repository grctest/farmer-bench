/** Models paid scouting visits, per-field observation history and noisy reads. */

import { entries, groupBy, sortBy } from 'remeda';
import { normal, rngPhaseCoordinate } from '../core/rng.ts';
import { pestPressureComponents } from './agronomy.ts';
import type { SimClock } from './clock.ts';
import {
  type InfoDate,
  infoDate,
  type ScoutingFocus,
  type ScoutingObservation,
  type ScoutingRecord,
} from './info-state.ts';
import { waterFilledPoreSpace } from './soil.ts';
import type { FarmState, FieldState } from './state/types.ts';
import {
  fieldWeather,
  fieldWeatherProfileForField,
  weatherForRunDay,
} from './weather.ts';

// @lat: [[precision-agronomy#Precision agronomy#Scouting]]
/** Fixed call-out fee for a scouting visit, in cents. */
export const SCOUTING_BASE_FEE_CENTS = 1_500;

/** Per-acre scouting charge, in cents. */
export const SCOUTING_CENTS_PER_ACRE = 25;

/** Minimum and maximum owner hours for one scouting visit. */
export const SCOUTING_MIN_OWNER_HOURS = 0.5;
/** Shared scouting max owner hours constant used across scouting calculations. */
export const SCOUTING_MAX_OWNER_HOURS = 4;

/** Maximum retained scouting records per field. */
export const SCOUTING_HISTORY_LIMIT = 12;

/** Returns the cash cost of scouting a field. */
export function scoutingCostCents(acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('scouting acres must be finite and positive');
  }
  return SCOUTING_BASE_FEE_CENTS + Math.ceil(acres * SCOUTING_CENTS_PER_ACRE);
}

/** Returns the owner hours consumed by a scouting visit. */
export function scoutingOwnerHours(acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('scouting acres must be finite and positive');
  }
  return Math.min(
    SCOUTING_MAX_OWNER_HOURS,
    Math.max(SCOUTING_MIN_OWNER_HOURS, 0.5 + acres / 160),
  );
}

export function soilWaterIndexFromState(field: FieldState): number {
  return Math.round(waterFilledPoreSpace(field.soil) * 100) / 100;
}

/** The engine-side values a scouting focus is trying to observe. */
export function scoutingTruth(
  field: FieldState,
  clock: SimClock,
  focus: ScoutingFocus,
  seed: string,
  climate?: FarmState['climate'],
): Readonly<Record<string, number>> {
  if (focus === 'pest' || focus === 'weed') {
    const stand = field.cropStand;
    const daysPlanted =
      stand === undefined
        ? 0
        : Math.max(
            0,
            (clock.yearIndex - stand.plantingYear) * 365 +
              (clock.day - stand.plantingDay),
          );
    const pressure = pestPressureComponents(
      seed,
      clock.day,
      field.id,
      stand?.cropId ?? 'fallow',
      daysPlanted,
    );
    const persistedInfection = stand?.infectionPressure;
    const disease =
      typeof persistedInfection === 'number' &&
      Number.isFinite(persistedInfection)
        ? Math.max(0, Math.min(1, persistedInfection))
        : pressure.disease;
    return focus === 'weed'
      ? {
          weedPressure: pressure.weeds,
          weedSeedbank: field.weedSeedbank ?? 0,
        }
      : {
          weeds: pressure.weeds,
          insects: pressure.insects,
          disease,
        };
  }
  if (focus === 'nutrient') {
    return {
      nitrateNitrogenKgHa: field.soil.nitrateNitrogenKgHa,
      phosphorusKgHa: field.soil.phosphorusKgHa,
      potassiumKgHa: field.soil.potassiumKgHa,
      ph: field.soil.ph,
      organicMatterPct: field.soil.organicMatterPct,
    };
  }
  if (focus === 'moisture') {
    let precipitationMm = 0;
    let et0Mm = 0;
    for (let offset = 0; offset < 7; offset += 1) {
      const absolute = clock.yearIndex * 365 + clock.day - 1 - offset;
      if (absolute < 0) continue;
      const day = (absolute % 365) + 1;
      const weather = fieldWeather(
        weatherForRunDay({
          seed,
          climate,
          yearIndex: Math.floor(absolute / 365),
          day,
        }),
        seed,
        field.id,
        day,
        fieldWeatherProfileForField(field),
      );
      precipitationMm += weather.precipMm;
      et0Mm += weather.et0Mm;
    }
    const waterContent =
      field.soil.fieldCapacityMm > 0
        ? Math.max(
            0,
            Math.min(1, field.soil.waterMm / field.soil.fieldCapacityMm),
          )
        : 0;
    return {
      precipitationMm7d: Math.round(precipitationMm * 10) / 10,
      et0Mm7d: Math.round(et0Mm * 10) / 10,
      soilWaterIndex: Math.round(waterContent * 100) / 100,
      soilWaterIndexWfps: soilWaterIndexFromState(field),
    };
  }
  const stand = field.cropStand;
  return {
    cumulativeQuality: stand?.cumulativeQuality ?? 0,
    gddAccrued: field.gddAccrued,
    standFraction: stand === undefined ? 0 : 1,
  };
}

interface ScoutingErrorProfile {
  readonly absolute: Readonly<Record<string, number>>;
  readonly relative: Readonly<Record<string, number>>;
}

const ERROR_PROFILES: Readonly<Record<ScoutingFocus, ScoutingErrorProfile>> = {
  pest: {
    absolute: { weeds: 0.08, insects: 0.06, disease: 0.05 },
    relative: {},
  },
  weed: {
    absolute: { weedPressure: 0.08, weedSeedbank: 0.06 },
    relative: {},
  },
  nutrient: {
    absolute: { ph: 0.15 },
    relative: {
      nitrateNitrogenKgHa: 0.14,
      phosphorusKgHa: 0.12,
      potassiumKgHa: 0.12,
      organicMatterPct: 0.1,
    },
  },
  moisture: {
    absolute: {},
    relative: {
      precipitationMm7d: 0.12,
      et0Mm7d: 0.1,
      soilWaterIndex: 0.1,
      soilWaterIndexWfps: 0.1,
    },
  },
  stand: {
    absolute: { cumulativeQuality: 0.06, standFraction: 0.04 },
    relative: { gddAccrued: 0.05 },
  },
};

/** Builds a noisy observation from a truth vector and a sensor multiplier. */
export function scoutingObservation(input: {
  readonly seed: string;
  readonly field: FieldState;
  readonly clock: SimClock;
  readonly focus: ScoutingFocus;
  readonly noiseMultiplier: number;
  readonly climate?: FarmState['climate'];
}): ScoutingObservation {
  if (!Number.isFinite(input.noiseMultiplier)) {
    throw new RangeError('scouting noise multiplier must be finite');
  }
  const multiplier = Math.max(0.15, Math.min(1, input.noiseMultiplier));
  const truth = scoutingTruth(
    input.field,
    input.clock,
    input.focus,
    input.seed,
    input.climate,
  );
  const profile = ERROR_PROFILES[input.focus];
  const phase = rngPhaseCoordinate(
    input.clock.yearIndex,
    input.clock.phase,
    'scouting',
    `${input.field.id}:${input.focus}`,
  );
  const values: Record<string, number> = {};
  const errorBand: Record<string, number> = {};
  let index = 0;
  for (const [key, value] of Object.entries(truth)) {
    const absolute = profile.absolute[key] ?? 0;
    const relative = profile.relative[key] ?? 0;
    const standardDeviation =
      (absolute + Math.abs(value) * relative) * multiplier;
    const noise = normal(
      input.seed,
      'advice',
      input.clock.day,
      phase,
      index,
      0,
      standardDeviation,
    );
    const observed =
      key === 'ph'
        ? Math.max(0, Math.min(14, value + noise))
        : key === 'cumulativeQuality' || key === 'standFraction'
          ? Math.max(0, Math.min(1.5, value + noise))
          : Math.max(0, value + noise);
    values[key] = roundTo(observed, key === 'ph' ? 1 : 3);
    errorBand[key] = roundTo(standardDeviation * 1.2816, 3);
    index += 1;
  }
  return {
    focus: input.focus,
    values,
    precision: roundTo(Math.max(0.05, 1 - 0.55 * multiplier), 3),
    errorBand,
  };
}

/** Creates a bounded history record for one scouting visit. */
export function createScoutingRecord(input: {
  readonly id: string;
  readonly field: FieldState;
  readonly clock: SimClock;
  readonly focus: ScoutingFocus;
  readonly seed: string;
  readonly noiseMultiplier: number;
  readonly climate?: FarmState['climate'];
}): ScoutingRecord {
  if (input.id.length === 0) {
    throw new RangeError('scouting record id must not be empty');
  }
  return {
    id: input.id,
    fieldId: input.field.id,
    focus: input.focus,
    observedAt: infoDate(input.clock.yearIndex, input.clock.day),
    costCents: scoutingCostCents(input.field.acres),
    ownerHours: scoutingOwnerHours(input.field.acres),
    noiseMultiplier: input.noiseMultiplier,
    observation: scoutingObservation(input),
  };
}

/** Prepends a record to one field's bounded history. */
export function appendScoutingRecord(
  history: readonly { fieldId: string; records: readonly ScoutingRecord[] }[],
  record: ScoutingRecord,
): readonly { fieldId: string; records: readonly ScoutingRecord[] }[] {
  const existing = history.find((entry) => entry.fieldId === record.fieldId);
  const records = [record, ...(existing?.records ?? [])].slice(
    0,
    SCOUTING_HISTORY_LIMIT,
  );
  if (existing === undefined) {
    return [...history, { fieldId: record.fieldId, records }];
  }
  return history.map((entry) =>
    entry.fieldId === record.fieldId ? { ...entry, records } : entry,
  );
}

/** Returns the retained history for one field. */
export function fieldScoutingHistory(
  history: readonly { fieldId: string; records: readonly ScoutingRecord[] }[],
  fieldId: string,
): readonly ScoutingRecord[] {
  return history.find((entry) => entry.fieldId === fieldId)?.records ?? [];
}

/**
 * One id allocator for a field/day scouting observation, shared by the walk and
 * the paid visit. It scans both persisted histories (field observations and the
 * info-economy scouting records) for the `SCOUT-<field>-<year>-<day>` prefix and
 * returns max sequence + 1 with a source tag, so a walk followed by a paid visit
 * on the same field/day can never collide or drop the paid record.
 */
export function nextFieldScoutingId(
  state: FarmState,
  fieldId: string,
  source: 'walk' | 'visit' | 'worker',
): string {
  const prefix = `SCOUT-${fieldId}-${state.clock.yearIndex}-${state.clock.day}`;
  const ids: string[] = [];
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  for (const observation of field?.scoutingHistory ?? []) {
    ids.push(observation.id);
  }
  for (const history of state.extendedSystems?.infoNetwork?.scoutingHistory ??
    []) {
    for (const record of history.records) ids.push(record.id);
  }
  let highest = 0;
  for (const id of ids) {
    if (id === prefix) {
      highest = Math.max(highest, 1);
      continue;
    }
    if (!id.startsWith(`${prefix}-`)) continue;
    const sequence = Number(id.slice(prefix.length + 1).split('-')[0]);
    if (Number.isSafeInteger(sequence) && sequence > 0) {
      highest = Math.max(highest, sequence);
    }
  }
  const suffix = source === 'walk' ? 'W' : source === 'visit' ? 'V' : 'K';
  return `${prefix}-${highest + 1}-${suffix}`;
}

/** Summarizes the latest visit for a field/focus pair. */
export interface ScoutingSummary {
  readonly fieldId: string;
  readonly focus: ScoutingFocus;
  readonly visits: number;
  readonly latestObservedAt: InfoDate | null;
  readonly precision: number | null;
}

/** Builds a deterministic summary from retained scouting history. */
export function summarizeScoutingHistory(
  history: readonly { fieldId: string; records: readonly ScoutingRecord[] }[],
  fieldId: string,
): readonly ScoutingSummary[] {
  const byFocus = groupBy(
    fieldScoutingHistory(history, fieldId),
    (record) => record.focus,
  );
  return sortBy(entries(byFocus), ([focus]) => focus).map(
    ([focus, records]) => {
      const latest = records[0];
      return {
        fieldId,
        focus,
        visits: records.length,
        latestObservedAt: latest?.observedAt ?? null,
        precision: latest?.observation.precision ?? null,
      };
    },
  );
}

/** Round to. */
function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
