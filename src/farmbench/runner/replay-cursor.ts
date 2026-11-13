/** Steps through persisted runs with ledger, event, and diff views. */
import type { EventState, FarmState } from '../engine/state/types.ts';
import type { RunStoreReader } from '../persistence/run-store.ts';
import {
  buildRunTimeline,
  type RunTimelineDayLog,
  type RunTimelineEntry,
  type TranscriptTimelineEntry,
  transcriptToTimeline,
} from './timeline.ts';

/** Structured replay frame exchanged between replay cursor callers. */
export interface ReplayFrame {
  readonly index: number;
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  readonly stateHash: string;
  readonly state: FarmState;
}

/** Structured replay cursor exchanged between replay cursor callers. */
export interface ReplayCursor {
  readonly runId: string;
  readonly frames: readonly ReplayFrame[];
  readonly position: number;
}

/** Structured frame diff exchanged between replay cursor callers. */
export interface FrameDiff {
  readonly fromTick: number;
  readonly toTick: number;
  readonly cashDeltaCents: number;
  readonly addedPostingIds: readonly string[];
  readonly removedPostingIds: readonly string[];
  readonly addedEventIds: readonly string[];
  readonly removedEventIds: readonly string[];
  readonly addedNoticeIds: readonly string[];
  readonly removedNoticeIds: readonly string[];
}

/** Opens a step-through cursor over a run's committed snapshots. */
export function openReplayCursor(
  store: RunStoreReader,
  runId: string,
): ReplayCursor {
  const snapshots = store.readSnapshotStates(runId);
  if (snapshots.length === 0) {
    throw new RangeError(`run ${runId} has no committed snapshots to replay`);
  }
  return {
    runId,
    frames: snapshots.map((snapshot, index) => ({
      index,
      tick: snapshot.tick,
      day: snapshot.clock.day,
      phase: snapshot.clock.phase,
      stateHash: snapshot.stateHash,
      state: snapshot.state,
    })),
    position: 0,
  };
}

/** Returns the frame at the cursor position. */
export function cursorFrame(cursor: ReplayCursor): ReplayFrame {
  const frame = cursor.frames[cursor.position];
  if (frame === undefined) {
    throw new RangeError('replay cursor is out of range');
  }
  return frame;
}

/** Steps the cursor forward or backward, clamped to the frame range. */
export function stepCursor(
  cursor: ReplayCursor,
  direction: 1 | -1,
): ReplayCursor {
  const position = Math.max(
    0,
    Math.min(cursor.frames.length - 1, cursor.position + direction),
  );
  return { ...cursor, position };
}

/** Seeks the latest frame at or before a tick. */
export function seekCursor(cursor: ReplayCursor, tick: number): ReplayCursor {
  if (!Number.isSafeInteger(tick) || tick < 0) {
    throw new RangeError('replay tick must be a non-negative integer');
  }
  let position = 0;
  for (const [index, frame] of cursor.frames.entries()) {
    if (frame.tick <= tick) position = index;
    else break;
  }
  return { ...cursor, position };
}

/** Ledger postings visible at the cursor frame. */
export function frameLedgerView(frame: ReplayFrame): readonly {
  readonly id: string;
  readonly memo: string;
  readonly tick: number;
}[] {
  return frame.state.ledger.postings.map((posting) => ({
    id: posting.id,
    memo: posting.memo,
    tick: posting.tick,
  }));
}

/** Events recorded at the cursor frame. */
export function frameEventsView(frame: ReplayFrame): readonly {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
}[] {
  return frame.state.events.map((event) => ({
    id: event.id,
    eventId: event.eventId,
    name: event.name,
  }));
}

/** Diffs ledger, events, notices, and cash between two frames. */
export function diffFrames(from: ReplayFrame, to: ReplayFrame): FrameDiff {
  return {
    fromTick: from.tick,
    toTick: to.tick,
    cashDeltaCents: to.state.finance.cashCents - from.state.finance.cashCents,
    addedPostingIds: diffIds(
      from.state.ledger.postings.map((posting) => posting.id),
      to.state.ledger.postings.map((posting) => posting.id),
    ).added,
    removedPostingIds: diffIds(
      from.state.ledger.postings.map((posting) => posting.id),
      to.state.ledger.postings.map((posting) => posting.id),
    ).removed,
    addedEventIds: diffIds(
      from.state.events.map((event) => event.id),
      to.state.events.map((event) => event.id),
    ).added,
    removedEventIds: diffIds(
      from.state.events.map((event) => event.id),
      to.state.events.map((event) => event.id),
    ).removed,
    addedNoticeIds: diffIds(
      from.state.notices.map((notice) => notice.id),
      to.state.notices.map((notice) => notice.id),
    ).added,
    removedNoticeIds: diffIds(
      from.state.notices.map((notice) => notice.id),
      to.state.notices.map((notice) => notice.id),
    ).removed,
  };
}

/**
 * Replays a recorded run without re-executing the model or engine: merges
 * persisted day logs, recorded events, and the recorded agent/tool
 * transcript into one chronological timeline. Read-only; the seed is never
 * exposed and nothing is re-invoked.
 */
export function buildFullReplayTimeline(input: {
  readonly dayLogs?: readonly RunTimelineDayLog[];
  readonly events?: readonly EventState[];
  readonly transcript?: readonly TranscriptTimelineEntry[];
}): readonly RunTimelineEntry[] {
  const base = buildRunTimeline({
    dayLogs: input.dayLogs ?? [],
    events: input.events ?? [],
  });
  const transcript = transcriptToTimeline(input.transcript ?? []);
  return [...base, ...transcript].sort((left, right) =>
    left.tick !== right.tick
      ? left.tick - right.tick
      : left.id < right.id
        ? -1
        : left.id > right.id
          ? 1
          : 0,
  );
}

/** Splits identifier sets into added and removed members. */
function diffIds(
  from: readonly string[],
  to: readonly string[],
): { readonly added: string[]; readonly removed: string[] } {
  const before = new Set(from);
  const after = new Set(to);
  return {
    added: [...after].filter((id) => !before.has(id)),
    removed: [...before].filter((id) => !after.has(id)),
  };
}

/**
 * Renders a frame diff as the human-readable state-diff viewer (M9-04/B):
 * one line per changed ledger/event/notice set plus the cash delta. Empty
 * diffs report identity instead of printing empty sections.
 */
export function formatFrameDiff(diff: FrameDiff): string {
  const lines = [
    `State diff tick ${diff.fromTick} -> ${diff.toTick}: cash ${diff.cashDeltaCents}c.`,
  ];
  const sections: ReadonlyArray<{
    readonly label: string;
    readonly added: readonly string[];
    readonly removed: readonly string[];
  }> = [
    {
      label: 'postings',
      added: diff.addedPostingIds,
      removed: diff.removedPostingIds,
    },
    {
      label: 'events',
      added: diff.addedEventIds,
      removed: diff.removedEventIds,
    },
    {
      label: 'notices',
      added: diff.addedNoticeIds,
      removed: diff.removedNoticeIds,
    },
  ];
  let changed = false;
  for (const section of sections) {
    if (section.added.length === 0 && section.removed.length === 0) continue;
    changed = true;
    if (section.added.length > 0) {
      lines.push(`+ ${section.label}: ${section.added.join(', ')}`);
    }
    if (section.removed.length > 0) {
      lines.push(`- ${section.label}: ${section.removed.join(', ')}`);
    }
  }
  if (!changed) lines.push('No ledger, event, or notice changes.');
  return lines.join('\n');
}
