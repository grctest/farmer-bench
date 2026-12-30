/**
 * Fixed-seed (--seed 1) concurrent-rollback snapshot probe.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/probes/probe-rollback.seed1.ts
 *
 * Exercises the transactional-batch rollback seams through the live dispatcher
 * and persistence store: orientation disclosure, mutable-seam coverage,
 * monotonic strike counters, grid deep-copy + rollup-cache clearing, durable
 * checkpoint truncation, and a contending-session semaphore/commit-order check.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  snapshotSessionMutable,
  restoreSessionMutable,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import { TOOL_REGISTRY } from '../../../../../src/farmbench/tools/registry.ts';
import { ProviderSemaphore } from '../../../../../src/farmbench/runner/semaphore.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';
import { stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import {
  gridLiveChecksum,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  rollupCacheStats,
} from '../../../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const dir = mkdtempSync(join(tmpdir(), 'fb-rollback-'));
const dbPath = join(dir, 'run.sqlite');
const runId = 'probe-rollback-seed1';

function rowCount(
  store: ReturnType<typeof openRunStore>,
  table: string,
): number {
  return (
    store.db
      .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE run_id = ?`)
      .get(runId) as { n: number }
  ).n;
}

function durableCounts(store: ReturnType<typeof openRunStore>) {
  return {
    dayLogs: rowCount(store, 'day_log'),
    snapshots: rowCount(store, 'state_snapshot'),
    transcript: rowCount(store, 'transcript_entry'),
    memorySnapshots: rowCount(store, 'memory_snapshot'),
    gridSnapshots: rowCount(store, 'grid_snapshot'),
  };
}

try {
  const store = openRunStore(dbPath);
  const run = await createRun({ seed });
  store.createRun(
    {
      runId,
      seed,
      catalogHash: run.catalog.hash,
      createdAt: new Date().toISOString(),
      status: 'running',
    },
    run.state,
  );
  const session = createSession(run, DEFAULT_CAPACITY_RESOURCES, {
    runId,
    store,
  });

  // 1. Orientation: what does the public observation disclose before a batch?
  const obs = await invokeTool(session, 'get_observation', {});
  const observationKeys = Object.keys((obs.data ?? {}) as object);
  const observationText = JSON.stringify(obs.data ?? {});
  out.orientation = {
    getObservationCode: obs.code,
    disclosesRoundBudget: observationKeys.includes('rounds'),
    rounds: (obs.data as Record<string, unknown>)['rounds'],
    disclosesPhaseLocks: observationKeys.includes('phaseLocks'),
    disclosesSnapshotSeams: /snapshot|rollback|batch/i.test(observationText),
    matchingToolNames: TOOL_REGISTRY.filter((tool) =>
      /(snapshot|rollback|batch|checkpoint)/i.test(tool.name),
    ).map((tool) => tool.name),
    matchingObservationKeys: observationKeys.filter((key) =>
      /(snapshot|rollback|batch|checkpoint|lock)/i.test(key),
    ),
  };

  // Commit one phase so the grid world exists and durable watermarks are non-zero.
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'get_grid_status', {});
  const afterPhase = {
    phase: session.run.state.clock.phase,
    tick: session.run.state.clock.ticks,
    stateHash: stateHash(session.run.state),
    gridEntries: session.gridWorld.store.size,
    gridChecksum: gridLiveChecksum(session.gridWorld),
    rollupCache: rollupCacheStats(session.gridWorld.rollupCache),
    transcriptLength: session.transcript.length,
    persistedTranscriptLength: session.persistedTranscriptLength,
    durable: durableCounts(store),
    lastCommitted: session.lastCommitted,
  };

  // 2. Take the pre-batch snapshot and run a mixed batch (one success, one failure).
  const snapshot = snapshotSessionMutable(session);
  const preStateHash = stateHash(session.run.state);
  const gridKey = [...session.gridWorld.store.keys()][0]!;
  const preGridEntry = session.gridWorld.store.get(gridKey)!;
  const preGridClone = snapshot.gridStore.get(gridKey)!;
  const preLogCount =
    session.run.state.extendedSystems?.operationsLog?.length ?? 0;

  const batch = await invokeBatch(session, [
    { name: 'file_log_entry', args: { action: 'probe-rollback', note: 'probe' } },
    { name: 'no_such_tool_xyz' },
  ]);
  const afterBatch = {
    ok: batch.map((entry) => entry.ok),
    codes: batch.map((entry) => entry.code),
    hasRolledBackField: batch.some(
      (entry) => (entry.data as Record<string, unknown>)?.['rolledBack'] !== undefined,
    ),
    logCountAfterBatch:
      session.run.state.extendedSystems?.operationsLog?.length ?? 0,
    logEntrySurvivedBatch:
      (session.run.state.extendedSystems?.operationsLog?.length ?? 0) >
      preLogCount,
    transcriptLength: session.transcript.length,
    roundsUsed: session.roundsUsed,
    failureCountKeys: [...session.failureCounts.keys()].length,
    idempotencySize: session.idempotency.size,
    callIdFingerprintsSize: session.callIdFingerprints.size,
    stateChanged: stateHash(session.run.state) !== preStateHash,
  };

  // 3. Restore and compare every seam against the pre-batch snapshot.
  restoreSessionMutable(session, snapshot);
  assertStateInvariants(session.run.state);
  const restoredGridEntry = session.gridWorld.store.get(gridKey);
  const afterRestore = {
    stateHashMatchesPreBatch: stateHash(session.run.state) === preStateHash,
    runIdentityRestored: session.run === snapshot.run,
    phase: session.run.state.clock.phase,
    tick: session.run.state.clock.ticks,
    roundsUsed: session.roundsUsed,
    transcriptLength: session.transcript.length,
    persistedTranscriptLength: session.persistedTranscriptLength,
    idempotencySize: session.idempotency.size,
    failureCountsSurvivedRestore: [...session.failureCounts.entries()],
    lockedCallsSurvivedRestore: [...session.lockedCalls],
    memoryScratchpadAfterRestore: (
      session.run.state.memory as Record<string, unknown> | undefined
    )?.['scratchpad'],
    logCountAfterRestore:
      session.run.state.extendedSystems?.operationsLog?.length ?? 0,
    logCountMatchesPreBatch:
      (session.run.state.extendedSystems?.operationsLog?.length ?? 0) ===
      preLogCount,
    gridChecksumMatchesPreBatch:
      gridLiveChecksum(session.gridWorld) === afterPhase.gridChecksum,
    gridEntryIsNewObject: restoredGridEntry !== preGridEntry,
    gridFieldArraysDistinct:
      restoredGridEntry !== undefined &&
      restoredGridEntry.field !== preGridEntry.field,
    gridDirtyRestored:
      restoredGridEntry !== undefined &&
      JSON.stringify(restoredGridEntry.dirty.dirtyList()) ===
        JSON.stringify(preGridEntry.dirty.dirtyList()),
    snapshotGridCloneDistinct: preGridClone !== preGridEntry,
    restoredStoreAliasesSnapshot:
      restoredGridEntry === snapshot.gridStore.get(gridKey),
    restoredRoundsByPhaseAliasesSnapshot:
      session.roundsByPhase === snapshot.roundsByPhase,
    restoredIdempotencyAliasesSnapshot:
      session.idempotency === snapshot.idempotency,
    rollupEntriesAfterRestore:
      rollupCacheStats(session.gridWorld.rollupCache).entries,
    rollupEntriesBeforeBatch: afterPhase.rollupCache.entries,
    rollupVersionAfterRestore:
      rollupCacheStats(session.gridWorld.rollupCache).version,
    rollupVersionBeforeBatch: afterPhase.rollupCache.version,
    durable: durableCounts(store),
    lastCommitted: session.lastCommitted,
  };

  // 4. Monotonic strike counters: three failures earn the lock, then restore
  // must not erase it.
  const beforeStrikes = snapshotSessionMutable(session);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await invokeTool(session, 'no_such_tool_xyz');
  }
  const strikeState = {
    failureCounts: [...session.failureCounts.entries()],
    lockedCalls: [...session.lockedCalls],
    codesAfterThird: (await invokeTool(session, 'no_such_tool_xyz')).code,
  };
  restoreSessionMutable(session, beforeStrikes);
  const afterStrikeRestore = {
    failureCounts: [...session.failureCounts.entries()],
    lockedCalls: [...session.lockedCalls],
    thirdCallLocked: session.lockedCalls.size > 0,
  };

  // 5. Durable truncation: advance and commit a phase, then restore to the
  // pre-advance checkpoint.
  const beforeCommit = durableCounts(store);
  const checksumBeforeCommit = gridLiveChecksum(session.gridWorld);
  await invokeTool(session, 'end_phase');
  const afterCommit = durableCounts(store);
  const tickAfterCommit = session.run.state.clock.ticks;
  restoreSessionMutable(session, beforeStrikes);
  const afterCommitRestore = {
    durableBefore: beforeCommit,
    durableAfterCommit: afterCommit,
    durableAfterRestore: durableCounts(store),
    tickRestored: session.run.state.clock.ticks === beforeStrikes.run.state.clock.ticks,
    tickAfterCommit,
    gridChecksumRestored:
      gridLiveChecksum(session.gridWorld) === checksumBeforeCommit,
  };

  // 6. Grid aliasing after restore: mutating the restored live entry must not
  // leak into the snapshot, or a second restore is corrupted.
  const aliasSnapshot = snapshotSessionMutable(session);
  restoreSessionMutable(session, aliasSnapshot);
  const liveEntry = session.gridWorld.store.get(gridKey);
  const snapshotEntry = aliasSnapshot.gridStore.get(gridKey);
  const liveChecksumBeforeMutation = gridLiveChecksum(session.gridWorld);
  let mutatedSnapshotAfterLiveChange = false;
  let liveEntryAliasesSnapshotEntry = false;
  if (liveEntry !== undefined && snapshotEntry !== undefined) {
    liveEntryAliasesSnapshotEntry = liveEntry === snapshotEntry;
    liveEntry.dirty.clearAll();
    mutatedSnapshotAfterLiveChange = snapshotEntry.dirty.dirtyCount === 0;
  }
  restoreSessionMutable(session, aliasSnapshot);
  const secondRestore = {
    gridChecksumMatchesBeforeMutation:
      gridLiveChecksum(session.gridWorld) === liveChecksumBeforeMutation,
    stateHashMatches: stateHash(session.run.state) === preStateHash,
  };

  // 7. Contending sessions: one semaphore slot, FIFO wake, independent worlds.
  const other = createSession(run);
  const sem = new ProviderSemaphore(1);
  const order: string[] = [];
  const releaseA = await sem.acquire();
  const waiting = sem.acquire().then((release) => {
    order.push('B');
    release?.();
  });
  order.push('A');
  releaseA?.();
  await waiting;
  out.contendingSessions = {
    semaphoreOrder: order,
    semaphoreActiveBeforeRelease: sem.active,
    semaphoreWaitingBeforeRelease: sem.waiting,
    separateGridWorlds: session.gridWorld !== other.gridWorld,
    separateGridStores: session.gridWorld.store !== other.gridWorld.store,
    separateRollupCaches:
      session.gridWorld.rollupCache !== other.gridWorld.rollupCache,
  };

  out.afterPhase = afterPhase;
  out.afterBatch = afterBatch;
  out.afterRestore = afterRestore;
  out.strikeState = strikeState;
  out.afterStrikeRestore = afterStrikeRestore;
  out.afterCommitRestore = afterCommitRestore;
  out.gridAliasing = {
    liveEntryAliasesSnapshotEntry,
    mutatedSnapshotAfterLiveChange,
    secondRestore,
  };
  store.close();
} finally {
  // temp dir left to the OS; kept small.
}

console.log(JSON.stringify(out, null, 2));
