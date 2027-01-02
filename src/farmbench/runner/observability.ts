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

/** Published per-level fidelity knobs read from the run config. */
export interface ObservabilityKnobs {
  readonly noisePct?: number;
  readonly delayHours?: number;
  readonly missingRecordPct?: number;
  readonly ambiguousAlertPct?: number;
}

/** Structured observability options exchanged between observability callers. */
export interface ObservabilityOptions {
  readonly level?: ObservabilityLevel;
  readonly seed?: string;
  /** Per-level catalog knobs; omitted values fall back to published defaults. */
  readonly knobs?: ObservabilityKnobs;
  /** Publish the observability metadata block (default true). */
  readonly metadata?: boolean;
}

/** Observation whose observability metadata names the applied level. */
export interface ObservabilityReport extends Observation {
  readonly observability?: {
    readonly level: string;
    readonly notes: readonly string[];
  };
}

/**
 * Selects the catalog knobs that describe `level`. Knobs are only relevant
 * when the persisted run config was written for the same fidelity level; a
 * session-level override at a different level falls back to the defaults.
 */
export function observabilityKnobsFor(
  config:
    | {
        readonly observability?: string;
        readonly noisePct?: number;
        readonly delayHours?: number;
        readonly missingRecordPct?: number;
        readonly ambiguousAlertPct?: number;
      }
    | undefined,
  level: ObservabilityLevel,
): ObservabilityKnobs | undefined {
  if (config === undefined || config.observability !== level) return undefined;
  return {
    ...(config.noisePct === undefined ? {} : { noisePct: config.noisePct }),
    ...(config.delayHours === undefined
      ? {}
      : { delayHours: config.delayHours }),
    ...(config.missingRecordPct === undefined
      ? {}
      : { missingRecordPct: config.missingRecordPct }),
    ...(config.ambiguousAlertPct === undefined
      ? {}
      : { ambiguousAlertPct: config.ambiguousAlertPct }),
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

const DEFAULT_NOISE_PCT = 8;
const DEFAULT_MISSING_RECORD_PCT = 20;
const DEFAULT_AMBIGUOUS_ALERT_PCT = 50;
const DEFAULT_DELAY_HOURS = 24;

/** Per-metric perturbation band. Relative metrics scale; absolute metrics
 * carry a unit band (points/°C) and clamp to their physical range. */
type MetricTransform =
  | { readonly kind: 'relative'; readonly magnitude: number }
  | {
      readonly kind: 'absolute';
      readonly magnitude: number;
      readonly min?: number;
      readonly max?: number;
    };

const METRIC_TRANSFORMS: Readonly<Record<string, MetricTransform>> = {
  soilWaterMm: { kind: 'relative', magnitude: 0.08 },
  gddAccrued: { kind: 'relative', magnitude: 0.03 },
  feedReserveKg: { kind: 'relative', magnitude: 0.05 },
  waterReserveL: { kind: 'relative', magnitude: 0.05 },
  soilTemperatureC: { kind: 'absolute', magnitude: 1 },
  soilTempC: { kind: 'absolute', magnitude: 1 },
  healthPct: { kind: 'absolute', magnitude: 3, min: 0, max: 100 },
};

/** Aliases that name the same physical quantity so their draw matches. */
const METRIC_ALIASES: Readonly<Record<string, string>> = {
  soilTempC: 'soilTemperatureC',
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clampMetric(value: number, transform: MetricTransform): number {
  if (transform.kind !== 'absolute') return value;
  let next = value;
  if (transform.min !== undefined) next = Math.max(transform.min, next);
  if (transform.max !== undefined) next = Math.min(transform.max, next);
  return next;
}

/** Shared draw key for a metric on one record: same key in the observation
 * transform and in arbitrary read-tool projections. */
function metricDrawKey(
  baseKey: string,
  entityId: string,
  metric: string,
): string {
  return `${baseKey}:${METRIC_ALIASES[metric] ?? metric}:${entityId}`;
}

function noiseScaleFor(knobs: ObservabilityKnobs | undefined): number {
  const pct = knobs?.noisePct ?? DEFAULT_NOISE_PCT;
  return pct <= 0 ? 0 : pct / DEFAULT_NOISE_PCT;
}

function metricFactor(
  baseKey: string,
  entityId: string,
  metric: string,
  scale: number,
): number {
  const transform = METRIC_TRANSFORMS[metric];
  if (transform === undefined || transform.kind !== 'relative') return 1;
  return (
    1 +
    noise(metricDrawKey(baseKey, entityId, metric), transform.magnitude * scale)
  );
}

function perturbMetric(
  value: number,
  baseKey: string,
  entityId: string,
  metric: string,
  scale: number,
): number {
  const transform = METRIC_TRANSFORMS[metric];
  if (transform === undefined || scale === 0) return value;
  const draw = noise(
    metricDrawKey(baseKey, entityId, metric),
    transform.magnitude * scale,
  );
  if (transform.kind === 'relative') {
    return round2(value * (1 + draw));
  }
  return clampMetric(round1(value + draw), transform);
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
  noiseScale: number,
): readonly FieldObservation[] {
  return observation.fields.map((field) => {
    // One draw per field, shared with its zone copies, so a zoned field never
    // publishes two different values for the same soil water or GDD.
    const waterFactor = metricFactor(
      baseKey,
      field.id,
      'soilWaterMm',
      noiseScale,
    );
    const gddFactor = metricFactor(baseKey, field.id, 'gddAccrued', noiseScale);
    return {
      ...field,
      ...(field.soilWaterMm === undefined
        ? {}
        : { soilWaterMm: round2(field.soilWaterMm * waterFactor) }),
      soilTemperatureC: perturbMetric(
        field.soilTemperatureC,
        baseKey,
        field.id,
        'soilTemperatureC',
        noiseScale,
      ),
      gddAccrued: round2(field.gddAccrued * gddFactor),
      ...(field.zones === undefined
        ? {}
        : {
            zones: field.zones.map((zone) => ({
              ...zone,
              ...(zone.soilWaterMm === undefined
                ? {}
                : {
                    soilWaterMm: round2(zone.soilWaterMm * waterFactor),
                  }),
              ...(zone.gddAccrued === undefined
                ? {}
                : {
                    gddAccrued: round2(zone.gddAccrued * gddFactor),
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
  noiseScale: number,
): readonly HerdObservation[] {
  return observation.herds.map((herd) => {
    const healthPct =
      herd.healthPct === undefined
        ? undefined
        : perturbMetric(
            herd.healthPct,
            baseKey,
            herd.id,
            'healthPct',
            noiseScale,
          );
    const feedReserveKg =
      herd.feedReserveKg === undefined
        ? undefined
        : Math.max(
            0,
            round2(
              herd.feedReserveKg *
                metricFactor(baseKey, herd.id, 'feedReserveKg', noiseScale),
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
  omitRate: number,
): readonly T[] {
  // Stable per-record draw: seed + level + id only. It deliberately excludes
  // tick/phase so a record does not flicker in and out four times a day.
  return records.filter(
    (record) => unitDraw(`${seed}:${level}:missing:${record.id}`) >= omitRate,
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches any of `ids` as a whole identifier token inside a string. */
function danglingIdPattern(ids: readonly string[]): RegExp | undefined {
  const unique = [...new Set(ids)].filter((id) => id.length > 0);
  if (unique.length === 0) return undefined;
  return new RegExp(
    `(?:^|[^A-Za-z0-9])(${unique.map(escapeRegExp).join('|')})(?![A-Za-z0-9])`,
  );
}

function referencesDangling(value: unknown, pattern: RegExp): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return pattern.test(value);
  if (typeof value !== 'object') return false;
  try {
    return pattern.test(JSON.stringify(value));
  } catch {
    return false;
  }
}

/**
 * Removes the parts of a dependent view that still name an omitted field or
 * herd: matching object keys and array rows that reference one are dropped so
 * the projected view never contradicts the records that remain visible.
 */
function pruneDangling<T>(value: T, pattern: RegExp): T {
  if (Array.isArray(value)) {
    const kept: unknown[] = [];
    for (const entry of value) {
      const pruned = pruneDangling(entry, pattern);
      if (!referencesDangling(pruned, pattern)) kept.push(pruned);
    }
    return kept as unknown as T;
  }
  if (value === null || typeof value !== 'object') return value;
  const record = value as UnknownRecord;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (pattern.test(key)) continue;
    const pruned = pruneDangling(entry, pattern);
    if (referencesDangling(pruned, pattern)) continue;
    out[key] = pruned;
  }
  return out as T;
}

/** Ambiguous alerts. */
function ambiguousAlerts(
  observation: Observation,
  baseKey: string,
  ambiguousThreshold: number,
): readonly AlertObservation[] {
  const alerts = [...observation.alerts];
  if (unitDraw(`${baseKey}:ambiguity`) < ambiguousThreshold) {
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
  const knobs = options.knobs;
  const noiseScale = noiseScaleFor(knobs);
  const missingRate =
    (knobs?.missingRecordPct ?? DEFAULT_MISSING_RECORD_PCT) / 100;
  const ambiguousThreshold =
    (knobs?.ambiguousAlertPct ?? DEFAULT_AMBIGUOUS_ALERT_PCT) / 100;
  const delayDays = Math.max(
    0,
    Math.ceil((knobs?.delayHours ?? DEFAULT_DELAY_HOURS) / 24),
  );
  const metadata = options.metadata ?? true;

  if (level === 'noisy') {
    return {
      ...observation,
      fields: transformFields(observation, baseKey, noiseScale),
      herds: transformHerds(observation, baseKey, noiseScale),
      alerts: ambiguousAlerts(observation, baseKey, ambiguousThreshold),
      ...(metadata
        ? {
            observability: {
              level,
              notes: [
                'Field moisture, temperature, GDD and herd readings carry published noise bands.',
                'Alerts may be ambiguous; confirm with a scouting visit before irreversible actions.',
              ],
            },
          }
        : {}),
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
        (notice) =>
          notice.yearIndex * 365 + notice.day <= currentAbsoluteDay - delayDays,
      ),
      activity: {
        ...observation.activity,
        transcript: [],
        postings: [],
        events: [],
      },
      alerts: visibleAlerts,
      ...(metadata
        ? {
            observability: {
              level,
              notes: [
                `Current-day postings and events are withheld until ${delayDays} day(s) later.`,
                `Notices from the last ${delayDays} day(s) are delayed; earlier records remain complete.`,
                ...(withheldActiveAlerts === 0
                  ? []
                  : [
                      `${withheldActiveAlerts} active time-limited alert(s) are withheld at the 'delayed' level until their expiry tick; do not read this report as an all-clear.`,
                    ]),
              ],
            },
          }
        : {}),
    };
  }

  const fields = withoutRecord(observation.fields, seed, level, missingRate);
  const herds = withoutRecord(observation.herds, seed, level, missingRate);
  const workOrders = withoutRecord(
    observation.workOrders,
    seed,
    level,
    missingRate,
  ) as readonly WorkOrderObservation[];
  const notices = withoutRecord(observation.notices, seed, level, missingRate);
  const rawDeadlines = withoutRecord(
    observation.deadlines,
    seed,
    level,
    missingRate,
  );
  // Dependent views must describe what is actually shown: a herd-care row,
  // parlour row, advisory id or alert for an omitted herd/field is a
  // contradiction.
  const keptHerdIds = new Set(herds.map((herd) => herd.id));
  const keptFieldIds = new Set(fields.map((field) => field.id));
  const omittedIds = [
    ...observation.fields
      .map((field) => field.id)
      .filter((id) => !keptFieldIds.has(id)),
    ...observation.herds
      .map((herd) => herd.id)
      .filter((id) => !keptHerdIds.has(id)),
  ];
  const dangling = danglingIdPattern(omittedIds);
  const prune = <T>(value: T | undefined): T | undefined =>
    value === undefined || dangling === undefined
      ? value
      : pruneDangling(value, dangling);
  const alerts = prune(
    withoutRecord(observation.alerts, seed, level, missingRate),
  );
  // Re-check alerts after the dangling filter as well: a surviving alert that
  // names an omitted object must still be dropped.
  const visibleAlerts =
    alerts === undefined
      ? []
      : dangling === undefined
        ? alerts
        : alerts.filter((alert) => !referencesDangling(alert, dangling));
  const deadlines = prune(rawDeadlines) ?? [];
  const omitted =
    observation.fields.length -
    fields.length +
    (observation.herds.length - herds.length) +
    (observation.workOrders.length - workOrders.length) +
    (observation.notices.length - notices.length) +
    (observation.alerts.length - visibleAlerts.length) +
    (observation.deadlines.length - deadlines.length);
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
  const speciesChoreView = (() => {
    const source = observation.speciesChoreView;
    if (source === undefined) return undefined;
    const pruned = prune(source);
    if (pruned === undefined) return undefined;
    const dropped = source.chores.length - pruned.chores.length;
    return { ...pruned, due: Math.max(0, pruned.due - dropped) };
  })();
  const welfareCertification = prune(observation.welfareCertification);
  const poultryNextActions = prune(observation.poultryNextActions);
  const v6 = prune(observation.v6);
  const weather = prune(observation.weather);
  const diversified = prune(observation.diversified);
  const settlementBasis = prune(observation.settlementBasis);
  const projected: ObservabilityReport = {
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
    alerts: visibleAlerts,
    deadlines,
    readiness: {
      ...observation.readiness,
      herdCare: observation.readiness.herdCare.filter((row) =>
        keptHerdIds.has(row.herdId),
      ),
    },
    ...(advisoryProjection === undefined ? {} : { advisoryProjection }),
    ...(parlourCrew === undefined ? {} : { parlourCrew }),
    ...(speciesChoreView === undefined ? {} : { speciesChoreView }),
    ...(welfareCertification === undefined ? {} : { welfareCertification }),
    ...(poultryNextActions === undefined ? {} : { poultryNextActions }),
    ...(v6 === undefined ? {} : { v6 }),
    ...(weather === undefined ? {} : { weather }),
    ...(diversified === undefined ? {} : { diversified }),
    ...(settlementBasis === undefined ? {} : { settlementBasis }),
    ...(metadata
      ? {
          observability: {
            level,
            notes: [
              `${omitted} record(s) are missing from this report at the '${level}' level.`,
              'Missing records are deliberately omitted rather than silently truncated; use history tools to recover retained records.',
              `noticeCount (${observation.noticeCount}) is the count before omission; noticesShown (${notices.length}) is the projected view.`,
              'Aggregate scheduler capacity and actionable-notice counts come from the unfiltered run; the record lists above are the projected view.',
            ],
          },
        }
      : {}),
  };
  // Every remaining dependent slice (sales quotes, lineage, insurance, ...)
  // must also stop naming omitted fields or herds, so walk the whole result
  // instead of trusting a hand-maintained list of slices.
  return dangling === undefined
    ? projected
    : (() => {
        const cleaned = pruneDangling(projected, dangling);
        return cleaned.notices.length === projected.notices.length
          ? cleaned
          : { ...cleaned, noticesShown: cleaned.notices.length };
      })();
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

function recordId(entry: unknown, index: number): string {
  if (entry !== null && typeof entry === 'object') {
    const record = entry as UnknownRecord;
    for (const key of [
      'id',
      'herdId',
      'fieldId',
      'lotId',
      'machineId',
      'workerId',
    ]) {
      const value = record[key];
      if (typeof value === 'string' && value.length > 0) return value;
    }
  }
  return `#${index}`;
}

/**
 * Projects arbitrary agent-facing read data through the same deterministic
 * observability policy used for the main observation. Applied only to read
 * tools by the dispatcher; it never mutates state and never adds fidelity
 * metadata to the payload.
 */
export function applyAgentObservability(
  value: unknown,
  options: ObservabilityOptions & {
    readonly currentDay?: number;
    readonly currentYearIndex?: number;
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
  // The observation transform keys its draws on the run date; use the same
  // date component so both surfaces publish the same value for one record.
  const baseKey = [
    level,
    options.currentYearIndex ?? 0,
    options.currentDay ?? 0,
    seed,
  ].join(':');
  const omitted = { count: 0 };
  const projected = projectValue(value, {
    level,
    seed,
    baseKey,
    currentDay: options.currentDay,
    currentYearIndex: options.currentYearIndex,
    currentAbsoluteDay,
    key: 'root',
    entityId: 'root',
    omitted,
    noiseScale: noiseScaleFor(options.knobs),
    missingRate:
      (options.knobs?.missingRecordPct ?? DEFAULT_MISSING_RECORD_PCT) / 100,
    protectedKeys: options.protectedKeys ?? [],
    staticReference: false,
  });
  // A bare root array has no object to carry the projected rows, so wrap it.
  if (Array.isArray(projected)) {
    return { items: projected };
  }
  return projected;
}

/** Container keys holding static reference data that missing must not thin. */
const STATIC_REFERENCE_KEYS = new Set([
  'catalogue',
  'catalog',
  'reference',
  'references',
  'guides',
  'definitions',
]);

/** Read-tool property names that carry the same physical metric as the
 * observation. Aliasing them keeps one draw per record across surfaces. */
const READ_TOOL_METRIC_ALIASES: Readonly<Record<string, string>> = {
  waterMm: 'soilWaterMm',
  water_mm: 'soilWaterMm',
  soil_water_mm: 'soilWaterMm',
  gdd: 'gddAccrued',
  gdd_accrued: 'gddAccrued',
  health_pct: 'healthPct',
  feed_reserve_kg: 'feedReserveKg',
  water_reserve_l: 'waterReserveL',
  soil_temperature_c: 'soilTemperatureC',
  soil_temp_c: 'soilTemperatureC',
};

/** Resolves a read-tool property to its canonical metric, if it is one. */
function resolveMetricKey(key: string, path: string): string | undefined {
  if (key in METRIC_TRANSFORMS) return METRIC_ALIASES[key] ?? key;
  const alias = READ_TOOL_METRIC_ALIASES[key];
  if (alias !== undefined) return alias;
  if (
    (key === 'temperatureC' || key === 'temperature_c') &&
    /(^|:)(soil|zoneSoils)(:|$)/.test(path)
  ) {
    return 'soilTemperatureC';
  }
  return undefined;
}

interface ProjectionContext {
  readonly level: ObservabilityLevel;
  readonly seed: string;
  readonly baseKey: string;
  readonly currentDay: number | undefined;
  readonly currentYearIndex: number | undefined;
  /** Absolute current ordinal; records dated at or after it are withheld at `delayed`. */
  readonly currentAbsoluteDay: number | undefined;
  readonly key: string;
  readonly entityId: string;
  readonly omitted: { count: number };
  readonly noiseScale: number;
  readonly missingRate: number;
  readonly protectedKeys: readonly string[];
  /** True while traversing a static catalogue/reference block. */
  readonly staticReference: boolean;
}

const OBSERVABILITY_DAYS_PER_YEAR = 365;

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

/** Absolute ordinal for a record whose day is explicitly a recorded/logged
 * day rather than a schedule or due date. */
function recordedAbsoluteDay(
  value: unknown,
  context: ProjectionContext,
): number | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const record = value as UnknownRecord;
  const day =
    record['recordedDay'] ?? record['createdDay'] ?? record['loggedDay'];
  if (typeof day !== 'number' || !Number.isFinite(day)) return undefined;
  const rawYear = record['recordedYearIndex'] ?? record['yearIndex'];
  const yearIndex = rawYear === undefined ? context.currentYearIndex : rawYear;
  if (typeof yearIndex !== 'number' || !Number.isFinite(yearIndex)) {
    return undefined;
  }
  return yearIndex * OBSERVABILITY_DAYS_PER_YEAR + day;
}

function projectionLeaf(key: string): string {
  if (key === 'root') return 'root';
  const separator = key.lastIndexOf(':');
  return separator === -1 ? key : key.slice(separator + 1);
}

function projectValue(value: unknown, context: ProjectionContext): unknown {
  if (Array.isArray(value)) {
    let projected: unknown[] = value.map((entry, index) =>
      projectValue(entry, {
        ...context,
        key: `${context.key}:${recordId(entry, index)}`,
        entityId: recordId(entry, index),
      }),
    );
    const leaf = projectionLeaf(context.key);
    if (
      context.level === 'delayed' &&
      context.currentAbsoluteDay !== undefined
    ) {
      // Only record-log reads are date-filtered: a bare root array (whose
      // schema is unknown) keeps the current-day predicate, and a record that
      // explicitly carries a recorded day is treated as a log row. Scheduled
      // rows (`day` as a due/availability date) are preserved.
      const current = context.currentAbsoluteDay;
      projected = projected.filter((entry) => {
        const absoluteDay =
          leaf === 'root'
            ? recordAbsoluteDay(entry, context)
            : recordedAbsoluteDay(entry, context);
        return absoluteDay === undefined || absoluteDay < current;
      });
    }
    if (
      context.level === 'missing' &&
      (leaf === 'root' || MISSING_RECORD_KEYS.has(leaf)) &&
      !context.protectedKeys.includes(leaf) &&
      !context.staticReference
    ) {
      const before = projected.length;
      projected = projected.filter((entry, index) => {
        const id = recordId(entry, index);
        return (
          unitDraw(`${context.seed}:${context.level}:missing:${id}`) >=
          context.missingRate
        );
      });
      context.omitted.count += before - projected.length;
    }
    return projected;
  }
  if (value === null || typeof value !== 'object') {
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
    const metric =
      context.level === 'noisy' &&
      typeof entry === 'number' &&
      Number.isFinite(entry)
        ? resolveMetricKey(key, `${context.key}:${key}`)
        : undefined;
    if (metric !== undefined) {
      next[key] = perturbMetric(
        entry as number,
        context.baseKey,
        context.entityId,
        metric,
        context.noiseScale,
      );
      continue;
    }
    next[key] = projectValue(entry, {
      ...context,
      key: `${context.key}:${key}`,
      staticReference:
        context.staticReference || STATIC_REFERENCE_KEYS.has(key),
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
