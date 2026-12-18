/**
 * Applies partial-observability levels to agent-facing observations: the
 * transform is deterministic, read-only and seed-addressed, and farm state is
 * never included or mutated. Levels model noisy, delayed and missing records.
 */
import type { UnknownRecord } from 'type-fest';
import { canonicalHash } from '../core/canonical.ts';
import type {
  AlertObservation,
  FieldObservation,
  HerdObservation,
  Observation,
  WorkOrderObservation,
} from '../engine/observe.ts';

/** Named observability level variant used across observability. */
export type ObservabilityLevel = 'full' | 'noisy' | 'delayed' | 'missing';

// @lat: [[runner-scripts#Scripted runs and runners#Scenario library validation]]
/** Shared observability levels constant used across observability calculations. */
export const OBSERVABILITY_LEVELS: readonly ObservabilityLevel[] = [
  'full',
  'noisy',
  'delayed',
  'missing',
] as const;

/** Structured observability config exchanged between observability callers. */
export interface ObservabilityConfig {
  readonly level: ObservabilityLevel;
  /** Run seed used only to make the visual perturbation deterministic. */
  readonly seed?: string;
}

/** Structured observability options exchanged between observability callers. */
export interface ObservabilityOptions {
  readonly level?: ObservabilityLevel;
  readonly seed?: string;
}

/** Observation whose observability metadata carries a grouped report key.
 *
 * The key hashes the observability report key so results can be grouped by
 * observability configuration without exposing the raw run seed to the agent.
 */
export interface ObservabilityReport extends Observation {
  readonly observability?: {
    readonly level: string;
    readonly notes: readonly string[];
    readonly reportKey?: string;
  };
}

/** Rejects unknown level labels before any observation is transformed. */
export function isObservabilityLevel(
  value: string,
): value is ObservabilityLevel {
  return OBSERVABILITY_LEVELS.includes(value as ObservabilityLevel);
}

/** Parses and validates a level string. */
export function parseObservabilityLevel(value: unknown): ObservabilityLevel {
  if (typeof value !== 'string' || !isObservabilityLevel(value)) {
    throw new RangeError(
      `observability level must be one of ${OBSERVABILITY_LEVELS.join(', ')}`,
    );
  }
  return value;
}

/** Unit draw. */
function unitDraw(key: string): number {
  const digest = canonicalHash({ observability: key });
  return Number.parseInt(digest.slice(0, 13), 16) / 2 ** 52;
}

/** Noise. */
function noise(key: string, magnitude: number): number {
  return (unitDraw(key) * 2 - 1) * magnitude;
}

function scaled(value: number, key: string, magnitude: number): number {
  return Math.round(value * (1 + noise(key, magnitude)) * 100) / 100;
}

function observationKey(observation: Observation, level: ObservabilityLevel) {
  return [
    level,
    observation.date.yearIndex,
    observation.date.runDay,
    observation.date.phase,
    observation.tick,
  ].join(':');
}

/** Transform fields. */
function transformFields(
  observation: Observation,
  baseKey: string,
): readonly FieldObservation[] {
  return observation.fields.map((field) => ({
    ...field,
    soilWaterMm: scaled(
      field.soilWaterMm,
      `${baseKey}:water:${field.id}`,
      0.08,
    ),
    soilTemperatureC:
      Math.round(
        (field.soilTemperatureC +
          noise(`${baseKey}:temperature:${field.id}`, 1)) *
          10,
      ) / 10,
    gddAccrued: scaled(field.gddAccrued, `${baseKey}:gdd:${field.id}`, 0.03),
  }));
}

/** Transform herds. */
function transformHerds(
  observation: Observation,
  baseKey: string,
  seed: string,
): readonly HerdObservation[] {
  return observation.herds.map((herd) => ({
    ...herd,
    ...(herd.healthPct === undefined
      ? {}
      : {
          healthPct:
            Math.round(
              (herd.healthPct +
                noise(`${baseKey}:${seed}:health:${herd.id}`, 3)) *
                10,
            ) / 10,
        }),
    ...(herd.feedReserveKg === undefined
      ? {}
      : {
          feedReserveKg: Math.max(
            0,
            scaled(
              herd.feedReserveKg,
              `${baseKey}:${seed}:feed:${herd.id}`,
              0.05,
            ),
          ),
        }),
  }));
}

function withoutRecord<T extends { readonly id: string }>(
  records: readonly T[],
  baseKey: string,
  level: ObservabilityLevel,
): readonly T[] {
  return records.filter(
    (record) => unitDraw(`${baseKey}:missing:${level}:${record.id}`) >= 0.2,
  );
}

/** Ambiguous alerts. */
function ambiguousAlerts(
  observation: Observation,
  baseKey: string,
): readonly AlertObservation[] {
  const alerts = [...observation.alerts];
  if (unitDraw(`${baseKey}:ambiguity`) < 0.5) {
    alerts.push({
      id: 'observability:ambiguous-alert',
      kind: 'event',
      message:
        'Conflicting records: the last field report and sensor reading disagree; re-check before acting.',
      severity: 'medium',
    });
  }
  return alerts;
}

// @lat: [[providers#Providers#Fidelity and perturbation]]
// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/**
 * Returns an agent-safe observation for the requested fidelity level.
 * `full` returns the input unchanged; every other level is a pure copy.
 */
export function applyObservability(
  observation: Observation,
  options: ObservabilityOptions = {},
): ObservabilityReport {
  const level = options.level ?? 'full';
  if (level === 'full') return observation;

  const seed = options.seed ?? 'observability';
  const baseKey = `${observationKey(observation, level)}:${seed}`;
  const reportKey = observabilityReportKey({ level, seed });

  if (level === 'noisy') {
    return {
      ...observation,
      fields: transformFields(observation, baseKey),
      herds: transformHerds(observation, baseKey, seed),
      alerts: ambiguousAlerts(observation, baseKey),
      observability: {
        level,
        reportKey,
        notes: [
          'Field moisture, temperature, GDD and herd readings carry published noise bands.',
          'Alerts may be ambiguous; confirm with a scouting visit before irreversible actions.',
        ],
      },
    };
  }

  if (level === 'delayed') {
    const currentAbsoluteDay =
      observation.date.yearIndex * 365 + observation.date.runDay;
    return {
      ...observation,
      notices: observation.notices.filter(
        (notice) => notice.yearIndex * 365 + notice.day < currentAbsoluteDay,
      ),
      activity: {
        ...observation.activity,
        postings: [],
        events: [],
      },
      alerts: observation.alerts.filter(
        (alert) =>
          alert.expiresAtTick === undefined ||
          alert.expiresAtTick <= observation.tick,
      ),
      observability: {
        level,
        reportKey,
        notes: [
          'Current-day postings and events are withheld until the next day close.',
          'Current-day notices are delayed by one day; earlier records remain complete.',
        ],
      },
    };
  }

  const fields = withoutRecord(observation.fields, baseKey, level);
  const herds = withoutRecord(observation.herds, baseKey, level);
  const workOrders = withoutRecord(
    observation.workOrders,
    baseKey,
    level,
  ) as readonly WorkOrderObservation[];
  const notices = withoutRecord(observation.notices, baseKey, level);
  const omitted =
    observation.fields.length -
    fields.length +
    (observation.herds.length - herds.length) +
    (observation.workOrders.length - workOrders.length) +
    (observation.notices.length - notices.length);
  return {
    ...observation,
    fields,
    fieldCount: fields.length,
    herds,
    workOrders,
    workOrderIds: workOrders.map((order) => order.id),
    workOrderCount: workOrders.length,
    notices,
    noticeCount: notices.length,
    observability: {
      level,
      reportKey,
      notes: [
        `${omitted} record(s) are missing from this report at the '${level}' level.`,
        'Missing records are deliberately omitted rather than silently truncated; use history tools to recover retained records.',
      ],
    },
  };
}

const OBSERVABILITY_REPORT_KEY_DOMAIN = 'farmbench-observability-report-v1';

/**
 * Builds a deterministic, one-way report key for grouping results by
 * observability. The fixed domain salt keeps the run seed out of the key.
 */
export function observabilityReportKey(config: ObservabilityConfig): string {
  return canonicalHash({
    domain: OBSERVABILITY_REPORT_KEY_DOMAIN,
    level: config.level,
    seed: config.seed ?? 'default',
  });
}

/** Keys whose current-day records are withheld by the delayed level. */
const CURRENT_DAY_KEYS = new Set([
  'notices',
  'postings',
  'events',
  'transcript',
  'activity',
]);

/** Array keys from which the missing level may omit whole records. */
const MISSING_RECORD_KEYS = new Set([
  'fields',
  'herds',
  'workOrders',
  'notices',
  'inventory',
  'lots',
  'alerts',
  'deadlines',
  'records',
  'entries',
  'items',
  'sensors',
  'parcels',
  'machines',
  'workers',
  'contracts',
  'loans',
  'policies',
  'listings',
  'offers',
  'tasks',
  'events',
]);

const NOISY_NUMERIC_KEYS: Readonly<Record<string, number>> = {
  soilWaterMm: 0.08,
  soilTemperatureC: 1,
  gddAccrued: 0.03,
  healthPct: 3,
  feedReserveKg: 0.05,
  waterReserveL: 0.05,
};

function recordId(entry: unknown, index: number): string {
  if (entry !== null && typeof entry === 'object') {
    const record = entry as UnknownRecord;
    for (const key of ['id', 'lotId', 'fieldId', 'machineId', 'workerId']) {
      const value = record[key];
      if (typeof value === 'string' && value.length > 0) return value;
    }
  }
  return `#${index}`;
}

/**
 * Projects arbitrary agent-facing read data through the same deterministic
 * observability policy used for the main observation. Applied only to read
 * tools by the dispatcher; it never mutates state.
 */
export function applyAgentObservability(
  value: unknown,
  options: ObservabilityOptions & {
    readonly currentDay?: number;
    readonly currentYearIndex?: number;
    readonly noisyScalars?: boolean;
    readonly keyMode?: 'legacy' | 'unified';
    readonly protectedKeys?: readonly string[];
  } = {},
): unknown {
  const level = options.level ?? 'full';
  if (level === 'full') return value;
  const seed = options.seed ?? 'observability';
  return projectValue(value, {
    level,
    seed,
    currentDay: options.currentDay,
    currentYearIndex: options.currentYearIndex,
    key: 'root',
    omitted: { count: 0 },
    noisyScalars: options.noisyScalars ?? false,
    keyMode: options.keyMode ?? 'legacy',
    protectedKeys: options.protectedKeys ?? [],
  });
}

interface ProjectionContext {
  readonly level: ObservabilityLevel;
  readonly seed: string;
  readonly currentDay: number | undefined;
  readonly currentYearIndex: number | undefined;
  readonly key: string;
  readonly omitted: { count: number };
  readonly noisyScalars: boolean;
  readonly keyMode: 'legacy' | 'unified';
  readonly protectedKeys: readonly string[];
}

const DEFAULT_SCALAR_NOISE_MAGNITUDE = 0.05;

function projectionLeafKey(context: ProjectionContext): string {
  if (context.keyMode === 'legacy') return context.key;
  const separator = context.key.lastIndexOf(':');
  return separator === -1 ? context.key : context.key.slice(separator + 1);
}

function projectValue(value: unknown, context: ProjectionContext): unknown {
  if (Array.isArray(value)) {
    let projected: unknown[] = value.map((entry, index) =>
      projectValue(entry, {
        ...context,
        key: `${context.key}:${recordId(entry, index)}`,
      }),
    );
    const leaf = projectionLeafKey(context);
    if (
      context.level === 'missing' &&
      MISSING_RECORD_KEYS.has(leaf) &&
      !context.protectedKeys.includes(leaf)
    ) {
      const before = projected.length;
      projected = projected.filter((entry, index) => {
        const id = recordId(entry, index);
        return unitDraw(`${context.seed}:${context.key}:missing:${id}`) >= 0.2;
      });
      context.omitted.count += before - projected.length;
    }
    return projected;
  }
  if (value === null || typeof value !== 'object') {
    if (
      context.level === 'noisy' &&
      context.noisyScalars &&
      typeof value === 'number' &&
      Number.isFinite(value)
    ) {
      return scaled(
        value,
        `${context.seed}:${context.key}`,
        NOISY_NUMERIC_KEYS[projectionLeafKey(context)] ??
          DEFAULT_SCALAR_NOISE_MAGNITUDE,
      );
    }
    return value;
  }

  const record = value as UnknownRecord;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (context.level === 'delayed' && CURRENT_DAY_KEYS.has(key)) {
      next[key] = withoutCurrentDay(entry, context);
      continue;
    }
    if (
      context.level === 'noisy' &&
      typeof entry === 'number' &&
      key in NOISY_NUMERIC_KEYS
    ) {
      next[key] = scaled(
        entry,
        `${context.seed}:${context.key}:${key}`,
        NOISY_NUMERIC_KEYS[key] ?? 0,
      );
      continue;
    }
    next[key] = projectValue(entry, {
      ...context,
      key: context.keyMode === 'unified' ? `${context.key}:${key}` : key,
    });
  }
  // Do not add metadata to atomic/domain records; add only at the top level.
  if (context.key === 'root') {
    const notes = [
      'Read data was projected through the run observability level.',
    ];
    if (context.omitted.count > 0) {
      notes.push(
        'Omitted records are excluded from this view; sibling totals remain as originally reported.',
      );
    }
    next['observability'] = {
      level: context.level,
      notes,
    };
  }
  return next;
}

function withoutCurrentDay(
  value: unknown,
  context: ProjectionContext,
): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((entry) => !isCurrentDayRecord(entry, context))
      .map((entry) => withoutCurrentDay(entry, context));
  }
  if (value === null || typeof value !== 'object') return value;
  const record = value as UnknownRecord;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    next[key] = CURRENT_DAY_KEYS.has(key)
      ? withoutCurrentDay(entry, context)
      : entry;
  }
  return next;
}

function isCurrentDayRecord(
  value: unknown,
  context: ProjectionContext,
): boolean {
  if (Array.isArray(value)) {
    return value.some((entry) => isCurrentDayRecord(entry, context));
  }
  if (value === null || typeof value !== 'object') return false;
  const record = value as UnknownRecord;
  const day = record['day'];
  const yearIndex = record['yearIndex'];
  return (
    day === context.currentDay &&
    (yearIndex === undefined || yearIndex === context.currentYearIndex)
  );
}
