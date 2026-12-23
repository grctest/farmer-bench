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
  // Deliberately excludes phase/tick: a record's perturbation must not change
  // four times a day, or every phase reads as a delta change.
  return [level, observation.date.yearIndex, observation.date.runDay].join(':');
}

/** Transform fields. */
function transformFields(
  observation: Observation,
  baseKey: string,
): readonly FieldObservation[] {
  return observation.fields.map((field) => {
    // One draw per field, shared with its zone copies, so a zoned field never
    // publishes two different values for the same soil water or GDD.
    const waterFactor = 1 + noise(`${baseKey}:water:${field.id}`, 0.08);
    const gddFactor = 1 + noise(`${baseKey}:gdd:${field.id}`, 0.03);
    return {
      ...field,
      soilWaterMm: Math.round(field.soilWaterMm * waterFactor * 100) / 100,
      soilTemperatureC:
        Math.round(
          (field.soilTemperatureC +
            noise(`${baseKey}:temperature:${field.id}`, 1)) *
            10,
        ) / 10,
      gddAccrued: Math.round(field.gddAccrued * gddFactor * 100) / 100,
      ...(field.zones === undefined
        ? {}
        : {
            zones: field.zones.map((zone) => ({
              ...zone,
              ...(zone.soilWaterMm === undefined
                ? {}
                : {
                    soilWaterMm:
                      Math.round(zone.soilWaterMm * waterFactor * 100) / 100,
                  }),
              ...(zone.gddAccrued === undefined
                ? {}
                : {
                    gddAccrued:
                      Math.round(zone.gddAccrued * gddFactor * 100) / 100,
                  }),
            })),
          }),
    };
  });
}

/** Transform herds. */
function transformHerds(
  observation: Observation,
  baseKey: string,
  seed: string,
): readonly HerdObservation[] {
  return observation.herds.map((herd) => {
    const healthPct =
      herd.healthPct === undefined
        ? undefined
        : Math.round(
            (herd.healthPct + noise(`${baseKey}:${seed}:health:${herd.id}`, 3)) *
              10,
          ) / 10;
    const feedReserveKg =
      herd.feedReserveKg === undefined
        ? undefined
        : Math.max(
            0,
            scaled(
              herd.feedReserveKg,
              `${baseKey}:${seed}:feed:${herd.id}`,
              0.05,
            ),
          );
    return {
      ...herd,
      ...(healthPct === undefined ? {} : { healthPct }),
      ...(feedReserveKg === undefined ? {} : { feedReserveKg }),
      // The animals desk reads `detail`, a pick of this same observation: it
      // must carry the perturbed values, never the unperturbed originals.
      ...(herd.detail === undefined
        ? {}
        : {
            detail: {
              ...herd.detail,
              ...(herd.detail.healthPct === undefined || healthPct === undefined
                ? {}
                : { healthPct }),
              ...(herd.detail.feedReserveKg === undefined ||
              feedReserveKg === undefined
                ? {}
                : { feedReserveKg }),
            },
          }),
    };
  });
}

function withoutRecord<T extends { readonly id: string }>(
  records: readonly T[],
  seed: string,
  level: ObservabilityLevel,
): readonly T[] {
  // Stable per-record draw: seed + level + id only. It deliberately excludes
  // tick/phase so a record does not flicker in and out four times a day.
  return records.filter(
    (record) => unitDraw(`${seed}:${level}:missing:${record.id}`) >= 0.2,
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
    const visibleAlerts = observation.alerts.filter(
      (alert) =>
        alert.expiresAtTick === undefined ||
        alert.expiresAtTick <= observation.tick,
    );
    const withheldActiveAlerts =
      observation.alerts.length - visibleAlerts.length;
    return {
      ...observation,
      notices: observation.notices.filter(
        (notice) => notice.yearIndex * 365 + notice.day < currentAbsoluteDay,
      ),
      activity: {
        ...observation.activity,
        transcript: [],
        postings: [],
        events: [],
      },
      alerts: visibleAlerts,
      observability: {
        level,
        reportKey,
        notes: [
          'Current-day postings and events are withheld until the next day close.',
          'Current-day notices are delayed by one day; earlier records remain complete.',
          ...(withheldActiveAlerts === 0
            ? []
            : [
                `${withheldActiveAlerts} active time-limited alert(s) are withheld at the 'delayed' level until their expiry tick; do not read this report as an all-clear.`,
              ]),
        ],
      },
    };
  }

  const fields = withoutRecord(observation.fields, seed, level);
  const herds = withoutRecord(observation.herds, seed, level);
  const workOrders = withoutRecord(
    observation.workOrders,
    seed,
    level,
  ) as readonly WorkOrderObservation[];
  const notices = withoutRecord(observation.notices, seed, level);
  const alerts = withoutRecord(observation.alerts, seed, level);
  const deadlines = withoutRecord(observation.deadlines, seed, level);
  const omitted =
    observation.fields.length -
    fields.length +
    (observation.herds.length - herds.length) +
    (observation.workOrders.length - workOrders.length) +
    (observation.notices.length - notices.length);
  // Dependent views must describe what is actually shown: a herd-care row,
  // parlour row or advisory id for an omitted herd/field is a contradiction.
  const keptHerdIds = new Set(herds.map((herd) => herd.id));
  const keptFieldIds = new Set(fields.map((field) => field.id));
  const advisoryProjection =
    observation.advisoryProjection === undefined
      ? undefined
      : {
          ...observation.advisoryProjection,
          fieldIds: observation.advisoryProjection.fieldIds.filter((id) =>
            keptFieldIds.has(id),
          ),
          herdIds: observation.advisoryProjection.herdIds.filter((id) =>
            keptHerdIds.has(id),
          ),
          forecastFieldIds:
            observation.advisoryProjection.forecastFieldIds.filter((id) =>
              keptFieldIds.has(id),
            ),
        };
  const parlourCrew = observation.parlourCrew?.filter((row) =>
    keptHerdIds.has(row.herdId),
  );
  return {
    ...observation,
    fields,
    fieldCount: fields.length,
    herds,
    workOrders,
    workOrderIds: workOrders.map((order) => order.id),
    workOrderCount: workOrders.length,
    notices,
    // The original count stays authoritative; the shown count is separate so
    // an omission can never look like fewer notices existed.
    noticesShown: notices.length,
    alerts,
    deadlines,
    readiness: {
      ...observation.readiness,
      herdCare: observation.readiness.herdCare.filter((row) =>
        keptHerdIds.has(row.herdId),
      ),
    },
    ...(advisoryProjection === undefined ? {} : { advisoryProjection }),
    ...(parlourCrew === undefined ? {} : { parlourCrew }),
    observability: {
      level,
      reportKey,
      notes: [
        `${omitted} record(s) are missing from this report at the '${level}' level.`,
        'Missing records are deliberately omitted rather than silently truncated; use history tools to recover retained records.',
        `noticeCount (${observation.noticeCount}) is the count before omission; noticesShown (${notices.length}) is the projected view.`,
        'Aggregate scheduler capacity and actionable-notice counts come from the unfiltered run; the record lists above are the projected view.',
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
  const currentAbsoluteDay =
    typeof options.currentDay === 'number' &&
    typeof options.currentYearIndex === 'number'
      ? options.currentYearIndex * OBSERVABILITY_DAYS_PER_YEAR +
        options.currentDay
      : undefined;
  const omitted = { count: 0 };
  const projected = projectValue(value, {
    level,
    seed,
    currentDay: options.currentDay,
    currentYearIndex: options.currentYearIndex,
    currentAbsoluteDay,
    key: 'root',
    omitted,
    noisyScalars: options.noisyScalars ?? false,
    keyMode: options.keyMode ?? 'legacy',
    protectedKeys: options.protectedKeys ?? [],
  });
  // A bare root array has no object to carry the metadata block, so wrap it:
  // the agent must be able to tell a projected list from a complete one.
  if (Array.isArray(projected)) {
    return {
      items: projected,
      observability: {
        level,
        reportKey: observabilityReportKey({ level, seed }),
        notes: [
          'Read data was projected through the run observability level.',
          ...(omitted.count > 0
            ? [
                'Omitted records are excluded from this view; the items list is the projected view.',
              ]
            : []),
        ],
      },
    };
  }
  return projected;
}

interface ProjectionContext {
  readonly level: ObservabilityLevel;
  readonly seed: string;
  readonly currentDay: number | undefined;
  readonly currentYearIndex: number | undefined;
  /** Absolute current ordinal; records dated at or after it are withheld at `delayed`. */
  readonly currentAbsoluteDay: number | undefined;
  readonly key: string;
  readonly omitted: { count: number };
  readonly noisyScalars: boolean;
  readonly keyMode: 'legacy' | 'unified';
  readonly protectedKeys: readonly string[];
}

const OBSERVABILITY_DAYS_PER_YEAR = 365;
const DEFAULT_SCALAR_NOISE_MAGNITUDE = 0.05;

/** Absolute ordinal of a record carrying an explicit date, when resolvable.
 * A missing year defaults to the session year only when the record has an
 * explicit day; undated records are never treated as current. */
function recordAbsoluteDay(
  value: unknown,
  context: ProjectionContext,
): number | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const record = value as UnknownRecord;
  const day = record['day'] ?? record['runDay'];
  if (typeof day !== 'number' || !Number.isFinite(day)) return undefined;
  const rawYear = record['yearIndex'];
  const yearIndex = rawYear === undefined ? context.currentYearIndex : rawYear;
  if (typeof yearIndex !== 'number' || !Number.isFinite(yearIndex)) {
    return undefined;
  }
  return yearIndex * OBSERVABILITY_DAYS_PER_YEAR + day;
}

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
      context.level === 'delayed' &&
      context.currentAbsoluteDay !== undefined
    ) {
      // Date-based predicate at every depth (not only under CURRENT_DAY_KEYS):
      // a today/future-dated record must not leak through a root-array read.
      const current = context.currentAbsoluteDay;
      projected = projected.filter((entry) => {
        const absoluteDay = recordAbsoluteDay(entry, context);
        return absoluteDay === undefined || absoluteDay < current;
      });
    }
    if (
      context.level === 'missing' &&
      (leaf === 'root' || MISSING_RECORD_KEYS.has(leaf)) &&
      !context.protectedKeys.includes(leaf)
    ) {
      const before = projected.length;
      projected = projected.filter((entry, index) => {
        const id = recordId(entry, index);
        return (
          unitDraw(`${context.seed}:${context.level}:missing:${id}`) >= 0.2
        );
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
    if (context.level === 'delayed' && key === 'transcript') {
      next[key] = [];
      continue;
    }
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
  // Reconcile paged containers after a missing-level omission: never claim
  // more rows than the projected view actually returns.
  if (
    context.level === 'missing' &&
    Array.isArray(record['items']) &&
    Array.isArray(next['items']) &&
    next['items'].length !== record['items'].length
  ) {
    next['total'] = next['items'].length;
    next['nextCursor'] = null;
  }
  // Do not add metadata to atomic/domain records; add only at the top level.
  if (context.key === 'root') {
    const notes = [
      'Read data was projected through the run observability level.',
    ];
    if (context.omitted.count > 0) {
      notes.push(
        'Omitted records are excluded from this view; paged totals are reconciled to the rows shown.',
      );
    }
    next['observability'] = {
      level: context.level,
      reportKey: observabilityReportKey({
        level: context.level,
        seed: context.seed,
      }),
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
  const absoluteDay = recordAbsoluteDay(value, context);
  return (
    absoluteDay !== undefined &&
    context.currentAbsoluteDay !== undefined &&
    absoluteDay >= context.currentAbsoluteDay
  );
}
