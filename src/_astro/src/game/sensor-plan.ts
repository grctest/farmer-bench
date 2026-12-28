import { isDefined, unique } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { titleCase } from '@/lib/format';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Sensor plan]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;

const SENSOR_KIND = /sensor|station|probe/i;
/** Advisory: days after which an old sensor reading is flagged stale. */
export const SENSOR_STALE_AFTER_DAYS = 7;
const SUBSCRIPTION_KIND = /subscription/i;
const TRIAL_KIND = /trial/i;
const FORECAST_KIND = /forecast/i;

function factsOf(record: EntityRecordView): Facts {
  return record.fields ?? {};
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function firstString(facts: Facts, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function firstNumber(facts: Facts, pattern: RegExp): number | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    const parsed = toNumber(value);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

function firstScalar(
  facts: Facts,
  pattern: RegExp,
): string | number | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

export interface SensorRow {
  readonly id: string;
  /** Player-facing name the record carries, when it has one. */
  readonly label?: string;
  readonly kind: string;
  readonly sensorId?: string;
  readonly fieldId?: string;
  readonly status?: string;
  readonly lastRead?: string;
  readonly lifetimeDays?: number;
  readonly expiresYearIndex?: number;
  readonly expiresDay?: number;
  /** Whole days until expiry; negative once expired. Needs a current date. */
  readonly daysLeft?: number;
  readonly expired?: boolean;
  /** The published read day (0-based absolute day parts) and its age. */
  readonly lastReadDay?: number;
  readonly readAgeDays?: number;
  /** True when the last read is older than the stale floor. */
  readonly stale?: boolean;
  readonly noiseMultiplier?: number;
  readonly coverageAcres?: number;
  readonly value?: string | number;
  readonly unit?: string;
}

/**
 * Installed sensor, station and probe records with their published fields.
 * Expiry is only judged when the caller supplies the current clock: it is the
 * published expiry date minus today, on the same 365-day year basis the engine
 * uses, never a guessed lifetime.
 */
export function sensorRows(
  records: readonly EntityRecordView[],
  current?: { readonly yearIndex: number; readonly day: number },
): SensorRow[] {
  return records
    .filter((record) => SENSOR_KIND.test(record.kind))
    .map((record) => {
      const facts = factsOf(record);
      const sensorId = firstString(facts, /^sensor_?id$|sensorId/i);
      const fieldId = firstString(facts, /^field(_?id)?$|fieldId/i);
      const status =
        firstString(facts, /status|state/i) ??
        (facts['active'] === true
          ? 'active'
          : facts['active'] === false
            ? 'inactive'
            : undefined);
      // A sensor record dates its last read as a year index plus a day; the
      // bare year is never shown as if it were the day.
      const lastReadYearIndex = firstNumber(
        facts,
        /last.*read.*year|lastReadingYearIndex/i,
      );
      const lastReadDay = firstNumber(facts, /last.*read.*day|lastReadingDay/i);
      const lastRead =
        lastReadDay === undefined
          ? firstScalar(
              facts,
              /last.*(read|reading)|reading.*day|observed(At|Day)?/i,
            )
          : lastReadYearIndex === undefined
            ? String(lastReadDay)
            : `year ${lastReadYearIndex} day ${lastReadDay}`;
      const lifetimeDays = firstNumber(
        facts,
        /lifetime.*day|life.*day|durationDays|termDays/i,
      );
      const expiresYearIndex = firstNumber(
        facts,
        /expir(?:es|y|ation).*(year|index)|(year|index).*expir/i,
      );
      const expiresDay = firstNumber(
        facts,
        /expir(?:es|y|ation).*day|day.*expir/i,
      );
      const noiseMultiplier = firstNumber(facts, /noise/i);
      const coverageAcres = firstNumber(
        facts,
        /coverage.*acre|acre.*coverage/i,
      );
      const value = firstScalar(facts, /^(value|lastValue|reading)$/i);
      const unit = firstString(facts, /^unit$/i);
      const daysLeft =
        current === undefined ||
        expiresYearIndex === undefined ||
        expiresDay === undefined
          ? undefined
          : expiresYearIndex * 365 +
            expiresDay -
            (current.yearIndex * 365 + current.day);
      const lastReadAbsolute =
        lastReadDay === undefined
          ? undefined
          : (lastReadYearIndex ?? current?.yearIndex ?? 0) * 365 + lastReadDay;
      const readAgeDays =
        lastReadAbsolute === undefined || current === undefined
          ? undefined
          : current.yearIndex * 365 + current.day - lastReadAbsolute;
      return {
        id: record.id,
        kind: record.kind,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(sensorId === undefined ? {} : { sensorId }),
        ...(fieldId === undefined ? {} : { fieldId }),
        ...(status === undefined ? {} : { status }),
        ...(lastRead === undefined ? {} : { lastRead: String(lastRead) }),
        ...(lifetimeDays === undefined ? {} : { lifetimeDays }),
        ...(expiresYearIndex === undefined ? {} : { expiresYearIndex }),
        ...(expiresDay === undefined ? {} : { expiresDay }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        ...(daysLeft === undefined ? {} : { expired: daysLeft < 0 }),
        ...(lastReadDay === undefined ? {} : { lastReadDay }),
        ...(readAgeDays === undefined ? {} : { readAgeDays }),
        ...(readAgeDays !== undefined &&
        readAgeDays > SENSOR_STALE_AFTER_DAYS
          ? { stale: true }
          : {}),
        ...(noiseMultiplier === undefined ? {} : { noiseMultiplier }),
        ...(coverageAcres === undefined ? {} : { coverageAcres }),
        ...(value === undefined ? {} : { value }),
        ...(unit === undefined ? {} : { unit }),
      };
    });
}

export interface CoverageRow {
  readonly fieldId: string;
  readonly kinds: readonly string[];
}

/**
 * Sensor kinds covering each field. A device without a field binding is
 * farm-wide and covers every field.
 */
export function coverageMatrix(
  sensors: readonly SensorRow[],
  fields: readonly unknown[],
): CoverageRow[] {
  const fieldIds = fields
    .map((raw) => {
      const record = asRecord(raw);
      for (const key of ['id', 'fieldId', 'field_id']) {
        const value = record[key];
        if (typeof value === 'string' && value.length > 0) return value;
      }
      return undefined;
    })
    .filter(isDefined);
  return unique(fieldIds).map((fieldId) => ({
    fieldId,
    kinds: unique(
      sensors
        .filter(
          (sensor) =>
            sensor.fieldId === undefined || sensor.fieldId === fieldId,
        )
        .map((sensor) => sensor.kind),
    ).sort(),
  }));
}

export interface SubscriptionPlan {
  readonly id: string;
  readonly costCents: number;
  readonly noiseMultiplier: number;
  readonly durationDays: number;
  readonly coveredSourceIds: readonly string[];
  readonly enablingTool?: string;
  /** Days the plan removes from a covered advice read's lag, when published. */
  readonly lagReductionDays?: number;
  /** Engine-expected combined noise multiplier if this plan is bought. */
  readonly expectedNoiseMultiplier?: number;
  /** Percent reduction from the current combined subscription noise. */
  readonly expectedNoiseReductionPct?: number;
}

/**
 * Subscription offers exactly as the information projection publishes them.
 * A plan with no published duration or price keeps zero/absent values rather
 * than an invented term.
 */
export function subscriptionPlans(source: unknown): SubscriptionPlan[] {
  const information = asRecord(source);
  if (!Array.isArray(information['availableSubscriptions'])) return [];
  return information['availableSubscriptions'].flatMap((raw) => {
    const plan = asRecord(raw);
    const id = plan['id'];
    if (typeof id !== 'string' || id.length === 0) return [];
    const costCents = toNumber(plan['costCents']);
    const noiseMultiplier = toNumber(plan['noiseMultiplier']);
    const durationDays = toNumber(plan['durationDays']);
    const covered = Array.isArray(plan['coveredSourceIds'])
      ? plan['coveredSourceIds'].filter(
          (sourceId): sourceId is string => typeof sourceId === 'string',
        )
      : [];
    return [
      {
        id,
        costCents: costCents ?? 0,
        noiseMultiplier: noiseMultiplier ?? 1,
        durationDays: durationDays ?? 0,
        coveredSourceIds: covered,
        ...(typeof plan['enablingTool'] === 'string'
          ? { enablingTool: plan['enablingTool'] }
          : {}),
        ...(typeof plan['lagReductionDays'] === 'number'
          ? { lagReductionDays: plan['lagReductionDays'] }
          : {}),
        ...(typeof plan['expectedNoiseMultiplier'] === 'number'
          ? { expectedNoiseMultiplier: plan['expectedNoiseMultiplier'] }
          : {}),
        ...(typeof plan['expectedNoiseReductionPct'] === 'number'
          ? { expectedNoiseReductionPct: plan['expectedNoiseReductionPct'] }
          : {}),
      },
    ];
  });
}

export interface AdviceSourceRow {
  readonly id: string;
  readonly kind: string;
  readonly accuracy?: number;
  readonly bias?: number;
  /** Published accuracy-minus-bias trust score for the source. */
  readonly biasScore?: number;
  /** Fidelity multiplier the source applies to its published band. */
  readonly qualityMultiplier?: number;
  readonly costCents?: number;
  readonly lagDays?: number;
  readonly ownerHours?: number;
  readonly sellsRecommendation: boolean;
}

/**
 * Advisor terms as the information projection publishes them. Nothing is
 * filled in when a term is absent: the catalogue row keeps the gap so the UI
 * can say "not published" instead of showing a neutral default.
 */
export function adviceSourceRows(source: unknown): AdviceSourceRow[] {
  const information = asRecord(source);
  if (!Array.isArray(information['adviceSources'])) return [];
  return information['adviceSources'].flatMap((raw) => {
    const row = asRecord(raw);
    const id = row['id'];
    if (typeof id !== 'string' || id.length === 0) return [];
    const accuracy = toNumber(row['accuracy']);
    const bias = toNumber(row['bias']);
    const biasScore = toNumber(row['biasScore']);
    const qualityMultiplier = toNumber(row['qualityMultiplier']);
    const costCents = toNumber(row['costCents']);
    const lagDays = toNumber(row['lagDays']);
    const ownerHours = toNumber(row['ownerHours']);
    return [
      {
        id,
        kind: typeof row['kind'] === 'string' ? row['kind'] : 'advisor',
        ...(accuracy === undefined ? {} : { accuracy }),
        ...(bias === undefined ? {} : { bias }),
        ...(biasScore === undefined ? {} : { biasScore }),
        ...(qualityMultiplier === undefined ? {} : { qualityMultiplier }),
        ...(costCents === undefined ? {} : { costCents }),
        ...(lagDays === undefined ? {} : { lagDays }),
        ...(ownerHours === undefined ? {} : { ownerHours }),
        sellsRecommendation: row['sellsRecommendation'] === true,
      },
    ];
  });
}

export interface SubscriptionStatusRow {
  readonly id: string;
  readonly term?: number;
  readonly expiresDay?: number;
  readonly expiresYearIndex?: number;
  readonly daysLeft?: number;
  readonly active: boolean;
  /** Days removed from a covered source's lag while this plan is active. */
  readonly lagReductionDays?: number;
  readonly noiseMultiplier?: number;
  readonly costCents?: number;
}

export type SubscriptionFreshness = 'fresh' | 'expiring' | 'expired' | 'unknown';

/** Advisory freshness band for a subscription row, from its published daysLeft. */
export function subscriptionFreshness(
  row: SubscriptionStatusRow,
): SubscriptionFreshness {
  if (row.active !== true) return 'expired';
  if (row.daysLeft === undefined) return 'unknown';
  if (row.daysLeft < 0) return 'expired';
  if (row.daysLeft <= 14) return 'expiring';
  return 'fresh';
}

/**
 * Subscription term and expiry. Days left use the published day-of-year
 * calendar, the same 365-day basis as information dating. The active record
 * carries no term, so the plan catalogue is joined by id when supplied; a row
 * with neither still reads "term not published" rather than a guessed term.
 */
export function subscriptionStatus(
  records: readonly EntityRecordView[],
  currentDay: number,
  plans: readonly SubscriptionPlan[] = [],
  currentYearIndex?: number,
): SubscriptionStatusRow[] {
  return records
    .filter((record) => SUBSCRIPTION_KIND.test(record.kind))
    .map((record) => {
      const facts = factsOf(record);
      const plan = plans.find((entry) => entry.id === record.id);
      const term =
        firstNumber(facts, /durationDays|termDays|^term$/i) ??
        (plan === undefined || plan.durationDays <= 0
          ? undefined
          : plan.durationDays);
      const expiresDay = firstNumber(facts, /expires?Day|expiryDay|endDay/i);
      const expiresYearIndex = firstNumber(
        facts,
        /expir(?:es|y|ation).*(year|index)|(year|index).*expir/i,
      );
      // Compare on the full absolute day ordinal when the record carries a
      // year index, so a year-boundary subscription does not read as active
      // for a whole extra year.
      const daysLeft =
        expiresDay === undefined
          ? undefined
          : expiresYearIndex !== undefined && currentYearIndex !== undefined
            ? expiresYearIndex * 365 +
              expiresDay -
              (currentYearIndex * 365 + currentDay)
            : expiresDay - currentDay;
      const status = firstString(facts, /status|state/i);
      const active =
        (status === undefined ||
          !/expired|cancelled|lapsed|ended/i.test(status)) &&
        (daysLeft === undefined || daysLeft >= 0);
      const lagReductionDays = firstNumber(facts, /lagReductionDays/i);
      const noiseMultiplier = firstNumber(facts, /noiseMultiplier/i);
      const costCents = firstNumber(facts, /costCents/i);
      return {
        id: record.id,
        ...(term === undefined ? {} : { term }),
        ...(expiresDay === undefined ? {} : { expiresDay }),
        ...(expiresYearIndex === undefined ? {} : { expiresYearIndex }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        active,
        ...(lagReductionDays === undefined ? {} : { lagReductionDays }),
        ...(noiseMultiplier === undefined ? {} : { noiseMultiplier }),
        ...(costCents === undefined ? {} : { costCents }),
      };
    });
}

export interface ReadBand {
  readonly low?: number;
  readonly high?: number;
}

export interface ReadBandRow {
  readonly analyte: string;
  readonly value: number;
  readonly unit: string;
  readonly band?: ReadBand;
  readonly status: string;
}

const UNIT_SUFFIXES: readonly (readonly [RegExp, string])[] = [
  [/KgHa$/i, 'kg/ha'],
  [/Ppm$/i, 'ppm'],
  [/Pct$|Percent$/i, '%'],
  [/Mm$/i, 'mm'],
  [/Cm$/i, 'cm'],
  [/Ha$/i, 'ha'],
  [/Kg$/i, 'kg'],
  [/Lbs?$/i, 'lb'],
  [/(Temperature|Temp|Air|Soil)C$/, '°C'],
];

function unitFor(key: string): string {
  for (const [pattern, unit] of UNIT_SUFFIXES) {
    if (pattern.test(key)) return unit;
  }
  return '';
}

function analyteFor(key: string): string {
  const match = UNIT_SUFFIXES.map(([pattern]) => pattern.exec(key)).find(
    (hit) => hit !== null,
  );
  const base =
    match === undefined || match === null
      ? key
      : key.slice(0, key.length - match[0].length);
  return titleCase(
    base
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Za-z])(\d)/g, '$1 $2'),
  );
}

function bandFor(
  fields: Readonly<Record<string, unknown>>,
  key: string,
): ReadBand | undefined {
  const base = key.toLowerCase();
  let low: number | undefined;
  let high: number | undefined;
  for (const [entryKey, entryValue] of Object.entries(fields)) {
    const parsed = toNumber(entryValue);
    if (parsed === undefined) continue;
    const lower = entryKey.toLowerCase();
    if (
      lower === `${base}low` ||
      lower === `${base}min` ||
      lower === `low${base}`
    ) {
      low = parsed;
    }
    if (
      lower === `${base}high` ||
      lower === `${base}max` ||
      lower === `high${base}`
    ) {
      high = parsed;
    }
  }
  if (low === undefined && high === undefined) return undefined;
  return {
    ...(low === undefined ? {} : { low }),
    ...(high === undefined ? {} : { high }),
  };
}

function bandStatus(value: number, band: ReadBand | undefined): string {
  if (band === undefined) return 'reported';
  if (band.low !== undefined && value < band.low) return 'low';
  if (band.high !== undefined && value > band.high) return 'high';
  return 'in band';
}

function isBandEndpoint(
  key: string,
  fields: Readonly<Record<string, unknown>>,
): boolean {
  const match = /^(.*?)(Low|High|Min|Max)$/i.exec(key);
  if (match?.[1] === undefined) return false;
  return Object.hasOwn(fields, match[1]);
}

/**
 * Analyte rows for present numeric values only. Units come from the field
 * name suffix; a band is read from sibling low/high (or min/max) keys.
 */
export function readBands(
  fields: Readonly<Record<string, unknown>> | undefined,
): ReadBandRow[] {
  const source = fields ?? {};
  const rows: ReadBandRow[] = [];
  for (const [key, raw] of Object.entries(source)) {
    if (raw === undefined || raw === null) continue;
    if (typeof raw === 'object') {
      const nested = asRecord(raw);
      const value = toNumber(nested['value']);
      if (value === undefined) continue;
      const low = toNumber(nested['low']);
      const high = toNumber(nested['high']);
      const band =
        low === undefined && high === undefined
          ? undefined
          : {
              ...(low === undefined ? {} : { low }),
              ...(high === undefined ? {} : { high }),
            };
      const unit =
        typeof nested['unit'] === 'string' ? nested['unit'] : unitFor(key);
      const status =
        typeof nested['status'] === 'string'
          ? nested['status']
          : bandStatus(value, band);
      rows.push({
        analyte: analyteFor(key),
        value,
        unit,
        ...(band === undefined ? {} : { band }),
        status,
      });
      continue;
    }
    const value = toNumber(raw);
    if (value === undefined) continue;
    if (isBandEndpoint(key, source)) continue;
    const band = bandFor(source, key);
    rows.push({
      analyte: analyteFor(key),
      value,
      unit: unitFor(key),
      ...(band === undefined ? {} : { band }),
      status: bandStatus(value, band),
    });
  }
  return rows;
}

export interface StripTrialRow {
  readonly id: string;
  readonly subject: string;
  readonly intervalLow?: number;
  readonly intervalHigh?: number;
  readonly confidence?: number;
  readonly replicatesNeeded?: number;
}

/** Strip-trial records with a published interval and confidence when present. */
export function stripTrial(
  records: readonly EntityRecordView[],
): StripTrialRow[] {
  return records
    .filter((record) => TRIAL_KIND.test(record.kind))
    .map((record) => {
      const facts = factsOf(record);
      const subject =
        firstString(facts, /subject|crop|variety/i) ??
        record.label ??
        record.id;
      const intervalLow = firstNumber(
        facts,
        /intervalLow|p10|estimateLow|^low$/i,
      );
      const intervalHigh = firstNumber(
        facts,
        /intervalHigh|p90|estimateHigh|^high$/i,
      );
      const confidence = firstNumber(facts, /confidence/i);
      const replicatesNeeded = firstNumber(
        facts,
        /replicatesNeeded|replicates/i,
      );
      return {
        id: record.id,
        subject,
        ...(intervalLow === undefined ? {} : { intervalLow }),
        ...(intervalHigh === undefined ? {} : { intervalHigh }),
        ...(confidence === undefined ? {} : { confidence }),
        ...(replicatesNeeded === undefined ? {} : { replicatesNeeded }),
      };
    });
}

export interface ForecastSkillRow {
  readonly topic: string;
  readonly forecasts: number;
  readonly resolved: number;
  readonly error?: number;
}

/** Forecast counts and mean absolute error per topic, from published records. */
export function forecastSkill(
  records: readonly EntityRecordView[],
): ForecastSkillRow[] {
  const groups = new Map<
    string,
    { forecasts: number; resolved: number; errors: number[] }
  >();
  for (const record of records) {
    if (!FORECAST_KIND.test(record.kind)) continue;
    const facts = factsOf(record);
    const topic = firstString(facts, /^topic$/i) ?? record.kind;
    const error = firstNumber(facts, /error/i);
    const resolved =
      facts['resolved'] === true ||
      error !== undefined ||
      firstNumber(facts, /actual/i) !== undefined;
    const entry = groups.get(topic) ?? {
      forecasts: 0,
      resolved: 0,
      errors: [],
    };
    entry.forecasts += 1;
    if (resolved) entry.resolved += 1;
    if (error !== undefined) entry.errors.push(Math.abs(error));
    groups.set(topic, entry);
  }
  return [...groups.entries()].map(([topic, entry]) => ({
    topic,
    forecasts: entry.forecasts,
    resolved: entry.resolved,
    ...(entry.errors.length === 0
      ? {}
      : {
          error:
            Math.round(
              (entry.errors.reduce((total, value) => total + value, 0) /
                entry.errors.length) *
                100,
            ) / 100,
        }),
  }));
}
