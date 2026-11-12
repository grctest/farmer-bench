/**
 * Applies partial-observability levels to agent-facing observations.
 *
 * The transform is deterministic, read-only and seed-addressed: the same
 * observation, level, seed and clock always produce the same result, and the
 * farm state is never included or mutated. Levels model noisy readings,
 * delayed records and missing records as separate reporting groups.
 */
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

/**
 * Returns an agent-safe observation for the requested fidelity level.
 * `full` returns the input unchanged; every other level is a pure copy.
 */
export function applyObservability(
  observation: Observation,
  options: ObservabilityOptions = {},
): Observation {
  const level = options.level ?? 'full';
  if (level === 'full') return observation;

  const seed = options.seed ?? 'observability';
  const baseKey = `${observationKey(observation, level)}:${seed}`;

  if (level === 'noisy') {
    return {
      ...observation,
      fields: transformFields(observation, baseKey),
      herds: transformHerds(observation, baseKey, seed),
      alerts: ambiguousAlerts(observation, baseKey),
      observability: {
        level,
        notes: [
          'Field moisture, temperature, GDD and herd readings carry published noise bands.',
          'Alerts may be ambiguous; confirm with a scouting visit before irreversible actions.',
        ],
      },
    };
  }

  if (level === 'delayed') {
    return {
      ...observation,
      notices: observation.notices.filter(
        (notice) => notice.day < observation.date.runDay,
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
    herds,
    workOrders,
    workOrderIds: workOrders.map((order) => order.id),
    workOrderCount: workOrders.length,
    notices,
    noticeCount: notices.length,
    observability: {
      level,
      notes: [
        `${omitted} record(s) are missing from this report at the '${level}' level.`,
        'Missing records are deliberately omitted rather than silently truncated; use history tools to recover retained records.',
      ],
    },
  };
}

/** Builds a deterministic report key for grouping results by observability. */
export function observabilityReportKey(config: ObservabilityConfig): string {
  return `${config.level}:${config.seed ?? 'default'}`;
}
