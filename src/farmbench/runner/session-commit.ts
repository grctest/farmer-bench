/** Phase commit and grid snapshot helpers split out of dispatcher.
 *
 * Purpose: keep session persistence mechanics testable and keep the dispatcher
 * under the file-length gate. Callers import from here (or the dispatcher
 * barrel re-export) with no behavior change.
 *
 * Owner: runner/session-commit.ts.
 */

import type { FarmRun } from '../engine/facade.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import {
  gridLiveChecksum,
  snapshotFieldGrid,
} from '../engine/spatial/grid-tick.ts';
import {
  liveRollupCacheStats,
  rollupCacheStats,
} from '../engine/spatial/parallel/rollup-cache.ts';
import type {
  CommitPhaseResult,
  RunCheckpoint,
} from '../persistence/run-store.ts';
import type { ToolSession } from './dispatcher.ts';
import { MAX_TRANSCRIPT_ENTRIES } from './limits.ts';

/** Captures all live grid entries as persistence-safe snapshot records. */
export function snapshotSessionGrid(
  session: ToolSession,
): readonly GridSnapshotRecord[] {
  const records: GridSnapshotRecord[] = [];
  for (const entry of session.gridWorld.store.values()) {
    records.push({
      seed: entry.seed,
      record: snapshotFieldGrid(
        entry.seed,
        entry.field.grid.fieldId,
        session.gridWorld,
      ),
    });
  }
  return records;
}

/**
 * Live (per-session) spatial telemetry: the world's own roll-up cache plus a
 * checksum that changes whenever any raster in that world diverges.
 */
export function sessionSpatialTelemetry(session: ToolSession): {
  readonly checksum: string;
  readonly rollupCache: ReturnType<typeof rollupCacheStats>;
  readonly scopes: ReturnType<typeof liveRollupCacheStats>;
} {
  return {
    checksum: gridLiveChecksum(session.gridWorld),
    rollupCache: rollupCacheStats(session.gridWorld.rollupCache),
    scopes: liveRollupCacheStats(),
  };
}

/** Merges newly created row IDs into the session's durable watermarks. */
function mergeCommittedCheckpoint(
  current: RunCheckpoint | null | undefined,
  committed: CommitPhaseResult | undefined,
): RunCheckpoint | null {
  if (committed === undefined) return current ?? null;
  return {
    dayLogId: Math.max(current?.dayLogId ?? 0, committed.dayLogId ?? 0),
    snapshotId: Math.max(current?.snapshotId ?? 0, committed.snapshotId ?? 0),
    transcriptId: Math.max(
      current?.transcriptId ?? 0,
      committed.transcriptId ?? 0,
    ),
  };
}

/** Commits a phase with the transcript slice recorded since the previous commit.
 *
 * Transcript entries are appended after their tool call returns, so the slice
 * committed here ends at the previously committed length; the current call's
 * entry rides the following commit. The length bump makes the next slice exact.
 */
// @lat: [[runner-internals#Runner internals#Concurrency and commit helpers]]
export function commitSessionPhase(
  session: ToolSession,
  day: number,
  phase: string,
  tick: number,
  payload: unknown,
  state: FarmRun['state'],
): void {
  if (session.persistence === undefined) return;
  const slice = session.transcript.slice(session.persistedTranscriptLength);
  const committed = session.persistence.store.commitPhase(
    session.persistence.runId,
    day,
    phase,
    tick,
    payload,
    state,
    slice,
    () => snapshotSessionGrid(session),
  );
  session.lastCommitted = mergeCommittedCheckpoint(
    session.lastCommitted,
    committed,
  );
  session.persistedTranscriptLength = session.transcript.length;
  if (session.transcript.length > MAX_TRANSCRIPT_ENTRIES) {
    const drop = session.transcript.length - MAX_TRANSCRIPT_ENTRIES;
    session.transcript.splice(0, drop);
    session.persistedTranscriptLength = Math.max(
      0,
      session.persistedTranscriptLength - drop,
    );
  }
}
