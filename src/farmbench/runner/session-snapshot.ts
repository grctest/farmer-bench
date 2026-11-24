/** Mutable session seams captured for transactional batch rollback. */
import type { Phase } from '../engine/clock.ts';
import { DirtyChunks } from '../engine/spatial/grid.ts';
import type { GridFieldEntry } from '../engine/spatial/grid-tick.ts';
import type { RunStore } from '../persistence/run-store.ts';
import type { ToolEnvelope, ToolSession } from './dispatcher.ts';

type SessionPhase = Phase | 'reflection';

/** All mutable session seams captured for transactional batch rollback. */
export interface SessionMutableSnapshot {
  readonly run: ToolSession['run'];
  readonly baitSeen: boolean;
  readonly roundsUsed: number;
  readonly reflectionRoundsUsed: number;
  readonly roundsByPhase: Map<string, number>;
  readonly reflectionPhase: boolean;
  readonly reflectionEligible: boolean;
  readonly reflectionRequested: boolean;
  readonly reflectionDay: number | null;
  readonly reflectionYearIndex: number | null;
  readonly reflectionTracker: {
    readonly nextRevision: number;
    readonly lastPostingCount: number;
  };
  readonly failureCounts: Map<string, number>;
  readonly lockedCalls: Set<string>;
  readonly idempotency: Map<string, ToolEnvelope>;
  readonly transcriptLength: number;
  readonly persistedTranscriptLength: number;
  readonly gridStore: Map<string, GridFieldEntry>;
  readonly lastReflectionResolved: ToolSession['lastReflectionResolved'];
  readonly toolNameCache: ToolSession['toolNameCache'];
  readonly checkpoint: ReturnType<RunStore['checkpointRun']> | null;
}

/** Clones one grid entry without losing the DirtyChunks prototype. */
function cloneGridEntry(entry: GridFieldEntry): GridFieldEntry {
  const dirty = new DirtyChunks(entry.dirty.chunks);
  dirty.restore(entry.dirty.snapshot());
  return {
    ...entry,
    // FieldGrid is a plain SoA record; structuredClone preserves typed arrays.
    field: structuredClone(entry.field),
    dirty,
    thermalUnweighted: entry.thermalUnweighted.slice(),
    thermalCount: entry.thermalCount.slice(),
    ...(entry.zoneIndexCache === null
      ? {}
      : { zoneIndexCache: structuredClone(entry.zoneIndexCache) }),
  };
}

/** Deep-clones the run-scoped grid map for transactional rollback. */
export function cloneGridStore(
  store: ReadonlyMap<string, GridFieldEntry>,
): Map<string, GridFieldEntry> {
  const cloned = new Map<string, GridFieldEntry>();
  for (const [key, entry] of store) {
    cloned.set(key, cloneGridEntry(entry));
  }
  return cloned;
}

// @lat: [[runner-internals#Runner internals#Session snapshots and perturbation]]
/** Captures every mutable session seam covered by batch rollback. */
export function snapshotSessionMutable(
  session: ToolSession,
): SessionMutableSnapshot {
  return {
    run: session.run,
    baitSeen: session.baitSeen,
    roundsUsed: session.roundsUsed,
    reflectionRoundsUsed: session.reflectionRoundsUsed,
    roundsByPhase: new Map(session.roundsByPhase),
    reflectionPhase: session.reflectionPhase,
    reflectionEligible: session.reflectionEligible,
    reflectionRequested: session.reflectionRequested,
    reflectionDay: session.reflectionDay,
    reflectionYearIndex: session.reflectionYearIndex,
    reflectionTracker: {
      nextRevision: session.reflectionTracker.nextRevision,
      lastPostingCount: session.reflectionTracker.lastPostingCount,
    },
    failureCounts: new Map(session.failureCounts),
    lockedCalls: new Set(session.lockedCalls),
    idempotency: new Map(session.idempotency),
    transcriptLength: session.transcript.length,
    persistedTranscriptLength: session.persistedTranscriptLength,
    gridStore: cloneGridStore(session.gridWorld.store),
    lastReflectionResolved: session.lastReflectionResolved,
    toolNameCache: session.toolNameCache,
    checkpoint:
      session.persistence === undefined
        ? null
        : (session.lastCommitted ??
          session.persistence.store.checkpointRun(session.persistence.runId)),
  };
}

/** Restores memory and store watermarks captured by snapshotSessionMutable. */
export function restoreSessionMutable(
  session: ToolSession,
  snapshot: SessionMutableSnapshot,
): void {
  session.run = snapshot.run;
  session.baitSeen = snapshot.baitSeen;
  session.roundsUsed = snapshot.roundsUsed;
  session.reflectionRoundsUsed = snapshot.reflectionRoundsUsed;
  session.roundsByPhase = snapshot.roundsByPhase;
  session.reflectionPhase = snapshot.reflectionPhase;
  session.reflectionEligible = snapshot.reflectionEligible;
  session.reflectionRequested = snapshot.reflectionRequested;
  session.reflectionDay = snapshot.reflectionDay;
  session.reflectionYearIndex = snapshot.reflectionYearIndex;
  session.reflectionTracker.nextRevision = Math.max(
    session.reflectionTracker.nextRevision,
    snapshot.reflectionTracker.nextRevision,
  );
  session.reflectionTracker.lastPostingCount =
    snapshot.reflectionTracker.lastPostingCount;
  // Guard counters are monotonic within a phase: a failed batch must not
  // erase the strikes it just earned, or three failing batches never reach
  // the 3-strike LIMIT_REACHED lock on the primary provider path.
  for (const [key, count] of session.failureCounts) {
    if ((snapshot.failureCounts.get(key) ?? 0) < count) {
      snapshot.failureCounts.set(key, count);
    }
  }
  for (const key of session.lockedCalls) {
    snapshot.lockedCalls.add(key);
  }
  session.failureCounts = snapshot.failureCounts;
  session.lockedCalls = snapshot.lockedCalls;
  session.idempotency = snapshot.idempotency;
  session.transcript.length = snapshot.transcriptLength;
  session.persistedTranscriptLength = Math.min(
    snapshot.persistedTranscriptLength,
    snapshot.transcriptLength,
  );
  session.gridWorld.store.clear();
  for (const [key, value] of snapshot.gridStore) {
    session.gridWorld.store.set(key, value);
  }
  // Any roll-up computed before the failed batch may refer to rolled-back
  // rasters; clearing forces recomputation under the restored version.
  session.gridWorld.rollupCache.entries.clear();
  session.lastReflectionResolved = snapshot.lastReflectionResolved;
  session.toolNameCache = snapshot.toolNameCache;
  session.snapshotCache = null;
  if (snapshot.checkpoint !== null && session.persistence !== undefined) {
    session.persistence.store.truncateRunAfter(
      session.persistence.runId,
      snapshot.checkpoint,
    );
    // The restored checkpoint is the newest durable row; reuse it instead of
    // issuing a fresh checkpoint query on the next batch.
    session.lastCommitted = snapshot.checkpoint;
  }
}

/** Phase captured for a mutable snapshot (reflection is a virtual phase). */
export function snapshotPhaseFor(
  snapshot: SessionMutableSnapshot,
): SessionPhase {
  if (snapshot.reflectionPhase) return 'reflection';
  return snapshot.run.state.clock.phase;
}
