/** Mutable session seams captured for transactional batch rollback. */
import { isCacheVerificationEnabled } from '../core/canonical.ts';
import type { Phase } from '../engine/clock.ts';
import { stateHash } from '../engine/facade.ts';
import { DirtyChunks } from '../engine/spatial/grid.ts';
import {
  clearPendingZoneCommitDeltas,
  type GridFieldEntry,
} from '../engine/spatial/grid-tick.ts';
import type { RunStore } from '../persistence/run-store.ts';
import type { ToolEnvelope, ToolSession } from './dispatcher.ts';

type SessionPhase = Phase | 'reflection';

/** All mutable session seams captured for transactional batch rollback. */
export interface SessionMutableSnapshot {
  readonly run: ToolSession['run'];
  /** Canonical state digest captured under cache verification, else null. */
  readonly runStateHash: string | null;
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
  readonly callIdFingerprints: Map<string, string>;
  readonly harnessErrors: readonly ToolSession['harnessErrors'][number][];
  readonly idempotency: Map<string, ToolEnvelope>;
  readonly transcript: readonly ToolSession['transcript'][number][];
  readonly transcriptLength: number;
  readonly persistedTranscriptLength: number;
  readonly gridStore: Map<string, GridFieldEntry>;
  readonly lastStats: ToolSession['gridWorld']['lastStats'];
  readonly rollupCache: {
    readonly version: number;
    readonly hits: number;
    readonly misses: number;
    readonly bumps: number;
    readonly lastBumpReason: string | null;
  };
  readonly lastReflectionResolved: ToolSession['lastReflectionResolved'];
  readonly toolNameCache: ToolSession['toolNameCache'];
  readonly checkpoint: ReturnType<RunStore['checkpointRun']> | null;
}

/** Clones one grid entry without losing the DirtyChunks prototype. */
export function cloneGridEntry(entry: GridFieldEntry): GridFieldEntry {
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
/** Options controlling how much of the session a snapshot copies. */
export interface SnapshotSessionOptions {
  /**
   * Skip the grid raster deep clone. Only safe when the batch about to run
   * contains read-only calls that cannot mutate the live grid store.
   */
  readonly skipGridClone?: boolean;
}

/** Captures every mutable session seam covered by batch rollback. */
export function snapshotSessionMutable(
  session: ToolSession,
  options: SnapshotSessionOptions = {},
): SessionMutableSnapshot {
  return {
    run: session.run,
    runStateHash: isCacheVerificationEnabled()
      ? stateHash(session.run.state)
      : null,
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
    callIdFingerprints: new Map(session.callIdFingerprints),
    harnessErrors: session.harnessErrors.slice(),
    idempotency: new Map(session.idempotency),
    transcript: session.transcript.slice(),
    transcriptLength: session.transcript.length,
    persistedTranscriptLength: session.persistedTranscriptLength,
    gridStore:
      options.skipGridClone === true
        ? session.gridWorld.store
        : cloneGridStore(session.gridWorld.store),
    lastStats: session.gridWorld.lastStats.slice(),
    rollupCache: {
      version: session.gridWorld.rollupCache.version,
      hits: session.gridWorld.rollupCache.hits,
      misses: session.gridWorld.rollupCache.misses,
      bumps: session.gridWorld.rollupCache.bumps,
      lastBumpReason: session.gridWorld.rollupCache.lastBumpReason,
    },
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
  if (
    snapshot.runStateHash !== null &&
    isCacheVerificationEnabled() &&
    stateHash(snapshot.run.state) !== snapshot.runStateHash
  ) {
    throw new Error(
      'batch rollback snapshot run state was mutated in place during the batch',
    );
  }
  session.run = snapshot.run;
  session.baitSeen = snapshot.baitSeen;
  session.roundsUsed = snapshot.roundsUsed;
  session.reflectionRoundsUsed = snapshot.reflectionRoundsUsed;
  session.roundsByPhase = new Map(snapshot.roundsByPhase);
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
  // the 3-strike LIMIT_REACHED lock on the primary provider path. Merge into
  // copies so the captured snapshot stays a pure pre-batch image.
  const failureCounts = new Map(snapshot.failureCounts);
  for (const [key, count] of session.failureCounts) {
    if ((failureCounts.get(key) ?? 0) < count) {
      failureCounts.set(key, count);
    }
  }
  const lockedCalls = new Set(snapshot.lockedCalls);
  for (const key of session.lockedCalls) {
    lockedCalls.add(key);
  }
  session.failureCounts = failureCounts;
  session.lockedCalls = lockedCalls;
  session.callIdFingerprints = new Map(snapshot.callIdFingerprints);
  session.harnessErrors = snapshot.harnessErrors.slice();
  session.idempotency = new Map(snapshot.idempotency);
  session.transcript.length = 0;
  for (const entry of snapshot.transcript) {
    session.transcript.push(entry);
  }
  session.persistedTranscriptLength = Math.min(
    snapshot.persistedTranscriptLength,
    snapshot.transcriptLength,
  );
  session.gridWorld.store.clear();
  for (const [key, value] of snapshot.gridStore) {
    session.gridWorld.store.set(key, cloneGridEntry(value));
  }
  session.gridWorld.lastStats = snapshot.lastStats.slice();
  // Zone-commit raster deltas queued by the failed batch are outside the grid
  // store and would be applied by the next grid tick, so drop this session's
  // queues too.
  clearPendingZoneCommitDeltas(session.gridWorld);
  clearPendingZoneCommitDeltas(snapshot.run.seed);
  // Any roll-up computed before the failed batch may refer to rolled-back
  // rasters; clearing forces recomputation under the restored version and
  // stats.
  const cache = session.gridWorld.rollupCache;
  cache.entries.clear();
  cache.staleEntries.clear();
  cache.version = snapshot.rollupCache.version;
  cache.hits = snapshot.rollupCache.hits;
  cache.misses = snapshot.rollupCache.misses;
  cache.bumps = snapshot.rollupCache.bumps;
  cache.lastBumpReason = snapshot.rollupCache.lastBumpReason;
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
