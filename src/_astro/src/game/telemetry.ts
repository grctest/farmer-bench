import type { JsonObject, JsonValue } from 'type-fest';

/**
 * Local, per-session instrumentation for the validation pass. Counters live in
 * localStorage only; nothing is sent anywhere. The point is to answer "did the
 * player find the loop, and how fast" without real-player playtests.
 */
// @lat: [[web-client#Web client#Game logic#Local telemetry]]
export const TELEMETRY_EVENTS = [
  'session_started',
  'action_chosen',
  'action_blocked',
  'suggestion_clicked',
  'panel_opened',
  'harvest',
] as const;

export type TelemetryEvent = (typeof TELEMETRY_EVENTS)[number];

export interface TelemetrySnapshot {
  readonly counts: Readonly<Partial<Record<TelemetryEvent, number>>>;
  readonly startedAt?: string;
  readonly lastAt?: string;
  /** Day the first chore was submitted. */
  readonly firstActionDay?: number;
  /** Day the first harvest resolved. */
  readonly firstHarvestDay?: number;
}

export const EMPTY_TELEMETRY: TelemetrySnapshot = { counts: {} };

const KEY_PREFIX = 'farmbench:game:telemetry:';

function wholeNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : undefined;
}

/** Reads a stored snapshot defensively; a hostile value degrades to empty. */
export function parseTelemetrySnapshot(value: unknown): TelemetrySnapshot {
  if (typeof value !== 'object' || value === null) return EMPTY_TELEMETRY;
  const record = value as JsonObject;
  const rawCounts =
    typeof record['counts'] === 'object' && record['counts'] !== null
      ? (record['counts'] as JsonObject)
      : {};
  const counts: Partial<Record<TelemetryEvent, number>> = {};
  for (const event of TELEMETRY_EVENTS) {
    const count = wholeNumber(rawCounts[event]);
    if (count !== undefined) counts[event] = count;
  }
  const startedAt =
    typeof record['startedAt'] === 'string' ? record['startedAt'] : undefined;
  const lastAt =
    typeof record['lastAt'] === 'string' ? record['lastAt'] : undefined;
  const firstActionDay = wholeNumber(record['firstActionDay']);
  const firstHarvestDay = wholeNumber(record['firstHarvestDay']);
  return {
    counts,
    ...(startedAt === undefined ? {} : { startedAt }),
    ...(lastAt === undefined ? {} : { lastAt }),
    ...(firstActionDay === undefined ? {} : { firstActionDay }),
    ...(firstHarvestDay === undefined ? {} : { firstHarvestDay }),
  };
}

export function recordTelemetry(
  snapshot: TelemetrySnapshot,
  event: TelemetryEvent,
  day: number,
  at = new Date().toISOString(),
): TelemetrySnapshot {
  const firstActionDay =
    snapshot.firstActionDay ?? (event === 'action_chosen' ? day : undefined);
  const firstHarvestDay =
    snapshot.firstHarvestDay ?? (event === 'harvest' ? day : undefined);
  return {
    counts: { ...snapshot.counts, [event]: (snapshot.counts[event] ?? 0) + 1 },
    ...(snapshot.startedAt === undefined
      ? { startedAt: at }
      : { startedAt: snapshot.startedAt }),
    lastAt: at,
    ...(firstActionDay === undefined ? {} : { firstActionDay }),
    ...(firstHarvestDay === undefined ? {} : { firstHarvestDay }),
  };
}

export function readTelemetry(sessionId: string): TelemetrySnapshot {
  if (typeof window === 'undefined') return EMPTY_TELEMETRY;
  try {
    const raw = window.localStorage.getItem(`${KEY_PREFIX}${sessionId}`);
    if (raw === null) return EMPTY_TELEMETRY;
    return parseTelemetrySnapshot(JSON.parse(raw) as JsonValue);
  } catch {
    return EMPTY_TELEMETRY;
  }
}

export function appendTelemetry(
  sessionId: string,
  event: TelemetryEvent,
  day: number,
): TelemetrySnapshot {
  const next = recordTelemetry(readTelemetry(sessionId), event, day);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        `${KEY_PREFIX}${sessionId}`,
        JSON.stringify(next),
      );
    } catch {
      // instrumentation is a convenience; storage failure is non-fatal
    }
  }
  return next;
}

export interface TelemetryRow {
  readonly label: string;
  readonly value: string;
}

const EVENT_LABELS: Readonly<Record<TelemetryEvent, string>> = {
  session_started: 'Sessions opened',
  action_chosen: 'Chores done',
  action_blocked: 'Chores refused',
  suggestion_clicked: 'Tips followed',
  panel_opened: 'Panels opened',
  harvest: 'Harvests',
};

export function summarizeTelemetry(
  snapshot: TelemetrySnapshot,
): TelemetryRow[] {
  const rows: TelemetryRow[] = TELEMETRY_EVENTS.filter(
    (event) => (snapshot.counts[event] ?? 0) > 0,
  ).map((event) => ({
    label: EVENT_LABELS[event],
    value: String(snapshot.counts[event]),
  }));
  if (snapshot.firstActionDay !== undefined) {
    rows.push({
      label: 'First chore on day',
      value: String(snapshot.firstActionDay),
    });
  }
  if (snapshot.firstHarvestDay !== undefined) {
    rows.push({
      label: 'First harvest on day',
      value: String(snapshot.firstHarvestDay),
    });
  }
  return rows;
}
