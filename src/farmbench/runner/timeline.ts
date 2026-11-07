/** Builds a chronological, evidence-linked convenience timeline from recorded run data. */
import { clockAtTick } from '../engine/clock.ts';
import type { EventState } from '../engine/state/types.ts';

export interface RunTimelineDayLog {
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
  readonly payload: unknown;
}

export interface RunTimelineEntry {
  readonly tick: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
  readonly kind: 'day_log' | 'event';
  readonly id: string;
  readonly summary: string;
  readonly linkedIds: readonly string[];
}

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
