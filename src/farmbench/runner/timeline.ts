/** Builds a chronological, evidence-linked convenience timeline from recorded run data. */
import { canonicalHash } from '../core/canonical.ts';
import { clockAtTick } from '../engine/clock.ts';
import type { EventState } from '../engine/state/types.ts';

/** Structured run timeline day log exchanged between timeline callers. */
export interface RunTimelineDayLog {
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
  readonly payload: unknown;
  /** Commit order when sourced from the run store; absent for ad-hoc inputs. */
  readonly seq?: number;
}

/** Structured run timeline entry exchanged between timeline callers. */
export interface RunTimelineEntry {
  readonly tick: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
  readonly kind: 'day_log' | 'event' | 'transcript';
  readonly id: string;
  readonly summary: string;
  readonly linkedIds: readonly string[];
  /** Commit order when sourced from the run store; absent for ad-hoc inputs. */
  readonly seq?: number;
}

/** Named run timeline input variant used across timeline. */
export type RunTimelineInput =
  | readonly RunTimelineDayLog[]
  | {
      readonly dayLogs?: readonly RunTimelineDayLog[];
      readonly events?: readonly EventState[];
    };

const phaseOrder: Record<string, number> = {
  morning: 0,
  afternoon: 1,
  evening: 2,
  night: 3,
};

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
/** Returns recorded day logs and events in chronological order without causal attribution. */
export function buildRunTimeline(
  input: RunTimelineInput,
  events: readonly EventState[] = [],
): readonly RunTimelineEntry[] {
  const normalized = Array.isArray(input)
    ? { dayLogs: input, events }
    : {
        dayLogs:
          (input as { readonly dayLogs?: readonly RunTimelineDayLog[] })
            .dayLogs ?? [],
        events:
          (input as { readonly events?: readonly EventState[] }).events ??
          events,
      };
  const entries: RunTimelineEntry[] = [];
  for (const log of normalized.dayLogs) {
    const clock = clockAtTick(log.tick);
    entries.push({
      tick: log.tick,
      yearIndex: clock.yearIndex,
      day: log.day,
      phase: log.phase,
      kind: 'day_log',
      id: `day-log:${clock.yearIndex}:${log.day}:${log.phase}:${log.tick}`,
      summary: `Recorded ${log.phase} day log for day ${log.day}.`,
      linkedIds: [],
      ...(log.seq === undefined ? {} : { seq: log.seq }),
    });
  }
  for (const event of normalized.events) {
    entries.push({
      tick: event.startTick,
      yearIndex: event.yearIndex,
      day: event.day,
      phase: event.phase,
      kind: 'event',
      id: event.id,
      summary: `${event.name} (${event.eventId}) was recorded with ${event.severity} severity.`,
      linkedIds: [event.id, event.eventId],
    });
  }
  return entries.sort((left, right) => {
    if (left.tick !== right.tick) return left.tick - right.tick;
    if (left.yearIndex !== right.yearIndex)
      return left.yearIndex - right.yearIndex;
    if (left.day !== right.day) return left.day - right.day;
    const leftPhase = phaseOrder[left.phase] ?? 99;
    const rightPhase = phaseOrder[right.phase] ?? 99;
    if (leftPhase !== rightPhase) return leftPhase - rightPhase;
    if (left.kind !== right.kind) return left.kind < right.kind ? -1 : 1;
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
}

/** Structured transcript timeline entry exchanged between timeline callers. */
export interface TranscriptTimelineEntry {
  readonly tick: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
  readonly round: number;
  readonly promptFingerprint: string;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  /** Commit order when sourced from the run store; absent for file inputs. */
  readonly seq?: number;
}

export interface StoredTranscriptFingerprintInput {
  readonly seq?: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
}

const STORED_TRANSCRIPT_FINGERPRINT_DOMAIN =
  'farmbench-stored-transcript-fingerprint-v1';

export function storeTranscriptFingerprint(
  entry: StoredTranscriptFingerprintInput,
): string {
  const projection: Record<string, unknown> = {
    domain: STORED_TRANSCRIPT_FINGERPRINT_DOMAIN,
    toolCalls: [...entry.toolCalls],
  };
  if (entry.seq !== undefined && Number.isSafeInteger(entry.seq)) {
    projection['seq'] = entry.seq;
  }
  if (Number.isSafeInteger(entry.tick)) {
    projection['tick'] = entry.tick;
  }
  if (entry.phase.length > 0) {
    projection['phase'] = entry.phase;
  }
  if (Number.isSafeInteger(entry.round)) {
    projection['round'] = entry.round;
  }
  if (entry.errorCode !== null) {
    projection['errorCode'] = entry.errorCode;
  }
  return canonicalHash(projection);
}

/** Shape-checks one decoded transcript timeline entry from an external file. */
export function isTranscriptTimelineEntry(
  value: unknown,
): value is TranscriptTimelineEntry {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    Number.isSafeInteger(record['tick']) &&
    Number.isSafeInteger(record['yearIndex']) &&
    Number.isSafeInteger(record['day']) &&
    typeof record['phase'] === 'string' &&
    Number.isSafeInteger(record['round']) &&
    typeof record['promptFingerprint'] === 'string' &&
    Array.isArray(record['toolCalls']) &&
    record['toolCalls'].every((call) => typeof call === 'string') &&
    (record['errorCode'] === null || typeof record['errorCode'] === 'string') &&
    (record['seq'] === undefined || Number.isSafeInteger(record['seq']))
  );
}

/**
 * Exports provider-day transcript rounds into the chronological timeline
 * without future data: entries carry only their recorded tick and calls.
 */
export function transcriptToTimeline(
  transcript: readonly TranscriptTimelineEntry[],
): readonly RunTimelineEntry[] {
  return transcript.map((entry) => ({
    tick: entry.tick,
    yearIndex: entry.yearIndex,
    day: entry.day,
    phase: entry.phase,
    kind: 'transcript' as const,
    id: `transcript:${entry.yearIndex}:${entry.day}:${entry.phase}:${entry.round}:${entry.tick}`,
    summary:
      `Round ${entry.round} used ${entry.toolCalls.length} tool call(s)` +
      (entry.errorCode === null ? '.' : ` with error ${entry.errorCode}.`),
    linkedIds: [entry.promptFingerprint, ...entry.toolCalls],
    ...(entry.seq === undefined ? {} : { seq: entry.seq }),
  }));
}
