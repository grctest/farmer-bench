/** Steps through persisted runs with ledger, event, and diff views. */
import type { UnknownRecord } from 'type-fest';
import { canonicalHash } from '../core/canonical.ts';
import { addSafeIntegers } from '../core/money.ts';
import {
  computeNav,
  withNpcCapacityAdjustmentForState,
} from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { RunStoreReader } from '../persistence/run-store.ts';
import {
  buildRunTimeline,
  type RunTimelineDayLog,
  type RunTimelineEntry,
  type RunTimelineEventInput,
  type TranscriptTimelineEntry,
  transcriptToTimeline,
} from './timeline.ts';

/** Structured replay frame exchanged between replay cursor callers. */
export interface ReplayFrame {
  readonly index: number;
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  /** Raw SHA-256 of the canonical snapshot string (the persistence family). */
  readonly stateHash: string;
  /**
   * Domain-prefixed canonical digest of the same state (the facade family),
   * published beside the raw hash so a frame can be compared with an
   * observation envelope without crossing hash families.
   */
  readonly canonicalStateHash: string;
  readonly stateHashFamily: 'raw-sha256';
  readonly state: FarmState;
}

/** Structured replay cursor exchanged between replay cursor callers. */
export interface ReplayCursor {
  readonly runId: string;
  readonly frames: readonly ReplayFrame[];
  readonly position: number;
}

/** Lot quantity/value movement between two frames. */
export interface LotDelta {
  readonly lotId: string;
  readonly quantityDelta: number;
  readonly valueDeltaCents: number;
}

/** Work-order status movement between two frames. */
export interface WorkOrderDelta {
  readonly workOrderId: string;
  readonly from: string;
  readonly to: string;
}

export interface ReplayToolCallRef {
  readonly tick: number;
  readonly round: number;
  readonly name: string;
  readonly toolCallId?: string;
  readonly argHash?: string;
}

/** Structured frame diff exchanged between replay cursor callers. */
export interface FrameDiff {
  readonly fromTick: number;
  readonly toTick: number;
  readonly cashDeltaCents: number;
  /** Holding-NAV movement between the frames (attributes NAV moves to agency). */
  readonly navDeltaCents: number;
  readonly addedPostingIds: readonly string[];
  readonly removedPostingIds: readonly string[];
  readonly addedEventIds: readonly string[];
  readonly removedEventIds: readonly string[];
  readonly addedNoticeIds: readonly string[];
  readonly removedNoticeIds: readonly string[];
  readonly lotDeltas: readonly LotDelta[];
  readonly workOrderDeltas: readonly WorkOrderDelta[];
  readonly intervalToolCalls?: readonly ReplayToolCallRef[];
  readonly intervalToolCallIds?: readonly string[];
}

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
/** Opens a step-through cursor over a run's committed snapshots. */
export function openReplayCursor(
  store: RunStoreReader,
  runId: string,
  options: { readonly offset?: number; readonly limit?: number } = {},
): ReplayCursor {
  // Paged replay: callers can load a window instead of the whole run. Indices
  // stay absolute so `seekCursor`/frame labels match the full timeline.
  const offset = options.offset ?? 0;
  const snapshots = store.readSnapshotStates(runId, {
    ...(options.offset === undefined ? {} : { offset }),
    ...(options.limit === undefined ? {} : { limit: options.limit }),
  });
  if (snapshots.length === 0) {
    throw new RangeError(`run ${runId} has no committed snapshots to replay`);
  }
  return {
    runId,
    frames: snapshots.map((snapshot, index) => ({
      index: offset + index,
      tick: snapshot.tick,
      day: snapshot.clock.day,
      phase: snapshot.clock.phase,
      stateHash: snapshot.stateHash,
      canonicalStateHash: canonicalHash(snapshot.state),
      stateHashFamily: 'raw-sha256' as const,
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
  // Frames are tick-ordered; binary-search the last frame at or before tick.
  let low = 0;
  let high = cursor.frames.length - 1;
  let position = 0;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const frame = cursor.frames[middle];
    if (frame === undefined) break;
    if (frame.tick <= tick) {
      position = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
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

/** Diffs ledger, events, notices, cash, NAV, lots, and work orders between two frames. */
export function diffFrames(from: ReplayFrame, to: ReplayFrame): FrameDiff {
  return {
    fromTick: from.tick,
    toTick: to.tick,
    cashDeltaCents: addSafeIntegers(
      to.state.finance.cashCents,
      -from.state.finance.cashCents,
      'cashDeltaCents',
    ),
    navDeltaCents: addSafeIntegers(
      withNpcCapacityAdjustmentForState(computeNav(to.state), to.state).total,
      -withNpcCapacityAdjustmentForState(computeNav(from.state), from.state)
        .total,
      'navDeltaCents',
    ),
    lotDeltas: diffLots(from.state, to.state),
    workOrderDeltas: diffWorkOrders(from.state, to.state),
    ...diffAllIds(from.state, to.state),
  };
}

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function alignedStrings(
  value: unknown,
): readonly (string | undefined)[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((item) => (typeof item === 'string' ? item : undefined));
}

export function replayToolCallsFromProviderTurns(
  turns: readonly unknown[],
): readonly ReplayToolCallRef[] {
  const refs: ReplayToolCallRef[] = [];
  for (const turn of turns) {
    const record = asRecord(turn);
    if (record === null) continue;
    const tick = record['tick'];
    const round = record['round'];
    if (
      typeof tick !== 'number' ||
      !Number.isSafeInteger(tick) ||
      typeof round !== 'number' ||
      !Number.isSafeInteger(round)
    ) {
      continue;
    }
    const toolCalls = record['toolCalls'];
    if (Array.isArray(toolCalls)) {
      const ids = alignedStrings(record['toolCallIds']);
      const hashes = alignedStrings(record['toolCallArgHashes']);
      for (const [index, call] of toolCalls.entries()) {
        if (typeof call !== 'string') continue;
        const toolCallId = ids?.[index];
        const argHash = hashes?.[index];
        refs.push({
          tick,
          round,
          name: call,
          ...(toolCallId === undefined ? {} : { toolCallId }),
          ...(argHash === undefined ? {} : { argHash }),
        });
      }
      continue;
    }
    const name = record['name'];
    if (typeof name !== 'string') continue;
    const toolCallId = record['toolCallId'];
    const argHash = record['argHash'];
    refs.push({
      tick,
      round,
      name,
      ...(typeof toolCallId === 'string' ? { toolCallId } : {}),
      ...(typeof argHash === 'string' ? { argHash } : {}),
    });
  }
  return refs;
}

export function diffFramesWithToolCalls(
  from: ReplayFrame,
  to: ReplayFrame,
  turns: readonly unknown[] = [],
): FrameDiff {
  const diff = diffFrames(from, to);
  const intervalToolCalls = replayToolCallsFromProviderTurns(turns).filter(
    (ref) => ref.tick >= from.tick && ref.tick <= to.tick,
  );
  if (intervalToolCalls.length === 0) return diff;
  const intervalToolCallIds = intervalToolCalls.flatMap((ref) =>
    ref.toolCallId === undefined ? [] : [ref.toolCallId],
  );
  return {
    ...diff,
    intervalToolCalls,
    ...(intervalToolCallIds.length === 0 ? {} : { intervalToolCallIds }),
  };
}

/** One pass per id collection; results expanded into the FrameDiff fields. */
function diffAllIds(
  from: FarmState,
  to: FarmState,
): Pick<
  FrameDiff,
  | 'addedPostingIds'
  | 'removedPostingIds'
  | 'addedEventIds'
  | 'removedEventIds'
  | 'addedNoticeIds'
  | 'removedNoticeIds'
> {
  const postings = diffIds(
    from.ledger.postings.map((posting) => posting.id),
    to.ledger.postings.map((posting) => posting.id),
  );
  const events = diffIds(
    from.events.map((event) => event.id),
    to.events.map((event) => event.id),
  );
  const notices = diffIds(
    from.notices.map((notice) => notice.id),
    to.notices.map((notice) => notice.id),
  );
  return {
    addedPostingIds: postings.added,
    removedPostingIds: postings.removed,
    addedEventIds: events.added,
    removedEventIds: events.removed,
    addedNoticeIds: notices.added,
    removedNoticeIds: notices.removed,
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
  readonly events?: readonly RunTimelineEventInput[];
  readonly transcript?: readonly TranscriptTimelineEntry[];
}): readonly RunTimelineEntry[] {
  const base = buildRunTimeline({
    dayLogs: input.dayLogs ?? [],
    events: input.events ?? [],
  });
  const transcript = transcriptToTimeline(input.transcript ?? []);
  const orderOf = (entry: { readonly seq?: number }): number =>
    entry.seq ?? Number.MAX_SAFE_INTEGER;
  return [...base, ...transcript].sort((left, right) => {
    if (left.tick !== right.tick) return left.tick - right.tick;
    if (orderOf(left) !== orderOf(right)) return orderOf(left) - orderOf(right);
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
}

/** Diffs inventory lots by id: quantity and value movement, including add/remove. */
function diffLots(from: FarmState, to: FarmState): LotDelta[] {
  const before = new Map(from.inventory.map((lot) => [lot.id, lot] as const));
  const after = new Map(to.inventory.map((lot) => [lot.id, lot] as const));
  const deltas: LotDelta[] = [];
  for (const [lotId, next] of after) {
    const prev = before.get(lotId);
    const quantityDelta = next.quantity - (prev?.quantity ?? 0);
    const valueDeltaCents = addSafeIntegers(
      next.valueCents,
      -(prev?.valueCents ?? 0),
      'lotValueDeltaCents',
    );
    if (quantityDelta !== 0 || valueDeltaCents !== 0) {
      deltas.push({ lotId, quantityDelta, valueDeltaCents });
    }
    before.delete(lotId);
  }
  for (const [lotId, prev] of before) {
    deltas.push({
      lotId,
      quantityDelta: -prev.quantity,
      valueDeltaCents: -prev.valueCents,
    });
  }
  return deltas.sort((left, right) => (left.lotId < right.lotId ? -1 : 1));
}

/** Diffs work-order statuses by id, including opened and closed orders. */
function diffWorkOrders(from: FarmState, to: FarmState): WorkOrderDelta[] {
  const before = new Map(
    from.workOrders.map((order) => [order.id, order.status] as const),
  );
  const after = new Map(
    to.workOrders.map((order) => [order.id, order.status] as const),
  );
  const deltas: WorkOrderDelta[] = [];
  for (const [orderId, status] of after) {
    const prev = before.get(orderId);
    if (prev === undefined) {
      deltas.push({ workOrderId: orderId, from: 'opened', to: status });
    } else if (prev !== status) {
      deltas.push({ workOrderId: orderId, from: prev, to: status });
    }
    before.delete(orderId);
  }
  for (const [orderId, status] of before) {
    deltas.push({ workOrderId: orderId, from: status, to: 'closed' });
  }
  return deltas.sort((left, right) =>
    left.workOrderId < right.workOrderId ? -1 : 1,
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
 * one line per changed ledger/event/notice set plus cash, NAV, lot, and
 * work-order movement. Empty diffs report identity instead of printing
 * empty sections.
 */
export function formatFrameDiff(diff: FrameDiff): string {
  const lines = [
    `State diff tick ${diff.fromTick} -> ${diff.toTick}: cash ${diff.cashDeltaCents}c, nav ${diff.navDeltaCents}c.`,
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
  if (diff.lotDeltas.length > 0) {
    changed = true;
    for (const lot of diff.lotDeltas) {
      lines.push(
        `~ lot ${lot.lotId}: quantity ${lot.quantityDelta}, value ${lot.valueDeltaCents}c`,
      );
    }
  }
  if (diff.workOrderDeltas.length > 0) {
    changed = true;
    for (const order of diff.workOrderDeltas) {
      lines.push(
        `~ work order ${order.workOrderId}: ${order.from} -> ${order.to}`,
      );
    }
  }
  if (!changed)
    lines.push('No ledger, event, notice, lot, or work-order changes.');
  return lines.join('\n');
}
