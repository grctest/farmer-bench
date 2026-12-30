/**
 * Fixed-seed (--seed 1) snapshot-watermark probe.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/snapshot-watermark-farmer/probes/probe-watermark.seed1.ts
 *
 * Exercises: orientation, watermark read, commit phase, watermark write,
 * row parsing, replay, and rollback/rescan, all through the public dispatcher
 * where a tool surface exists and through the live persistence helpers where
 * the agent has no tool.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import { readWatermarksOrNull } from '../../../../../src/farmbench/persistence/snapshot-storage.ts';
import {
  diffFrames,
  frameLedgerView,
  openReplayCursor,
  seekCursor,
  stepCursor,
} from '../../../../../src/farmbench/runner/replay-cursor.ts';
import { TOOL_REGISTRY } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const dir = mkdtempSync(join(tmpdir(), 'fb-watermark-'));
const dbPath = join(dir, 'run.sqlite');
const runId = 'probe-watermark-seed1';

function countRows(
  store: ReturnType<typeof openRunStore>,
  table: string,
  run: string,
): number {
  return (
    store.db
      .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE run_id = ?`)
      .get(run) as { n: number }
  ).n;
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

  // 1. Orientation: does the public tool surface expose watermark/cursor state?
  const obs = await invokeTool(session, 'get_observation', {});
  const cursorToolNames = Object.keys(TOOL_REGISTRY).filter((name) =>
    /(watermark|cursor|snapshot|replay|checkpoint|append)/i.test(name),
  );
  out.orientation = {
    getObservationCode: obs.code,
    topLevelObservationKeys: Object.keys((obs.data ?? {}) as object).sort(),
    toolNamesMatchingCursorSurface: cursorToolNames,
    watermarksAtCreate: readWatermarksOrNull(store.db, runId),
    watermarkFieldsInObservation: JSON.stringify(obs.data ?? {}).includes(
      'watermark',
    ),
  };

  // 2-4. Commit through the public dispatcher and watch the append cursors.
  // A full day is three end_phase calls (morning->afternoon->evening->night)
  // followed by end_day to reach the next morning.
  const commits: Array<Record<string, unknown>> = [];
  for (let day = 0; day < 4; day += 1) {
    for (const tool of ['end_phase', 'end_phase', 'end_phase', 'end_day']) {
      const res = await invokeTool(session, tool, {});
      const wm = readWatermarksOrNull(store.db, runId);
      commits.push({
        step: commits.length,
        tool,
        code: res.code,
        clock: {
          day: session.run.state.clock.day,
          phase: session.run.state.clock.phase,
          ticks: session.run.state.clock.ticks,
        },
        statePostings: session.run.state.ledger.postings.length,
        stateEvents: session.run.state.events.length,
        watermark: wm,
        snapshotRows: countRows(store, 'state_snapshot', runId),
        dayLogRows: countRows(store, 'day_log', runId),
        ledgerRows: countRows(store, 'ledger', runId),
        eventRows: countRows(store, 'events', runId),
      });
    }
  }
  out.commitSeries = commits;

  const finalWm = readWatermarksOrNull(store.db, runId);
  const finalState = session.run.state;
  out.watermarkMatchesState = {
    postingWatermark: finalWm?.postingCount,
    statePostingCount: finalState.ledger.postings.length,
    eventWatermark: finalWm?.eventCount,
    stateEventCount: finalState.events.length,
    ledgerRows: countRows(store, 'ledger', runId),
    eventRows: countRows(store, 'events', runId),
  };

  // 5-7. Replay probe: every committed snapshot parsed once, diffs lossless.
  const snapshotRows = store.readSnapshotStates(runId);
  const duplicateTicks = snapshotRows.length - new Set(snapshotRows.map((row) => row.tick)).size;
  const seenIds = new Set<string>();
  let duplicatePostingIds = 0;
  let replayCount = 0;
  for (const frame of snapshotRows) {
    for (const posting of frameLedgerView(frame)) {
      replayCount += 1;
      if (seenIds.has(posting.id)) duplicatePostingIds += 1;
      seenIds.add(posting.id);
    }
  }
  const diffPostingAdds = new Set<string>();
  let diffRepeats = 0;
  for (let index = 1; index < snapshotRows.length; index += 1) {
    const prev = { ...snapshotRows[index - 1]!, index: index - 1 } as never;
    const next = { ...snapshotRows[index]!, index } as never;
    const diff = diffFrames(prev, next);
    for (const id of diff.addedPostingIds) {
      if (diffPostingAdds.has(id)) diffRepeats += 1;
      diffPostingAdds.add(id);
    }
  }
  const cursor = openReplayCursor(store, runId, { offset: 0, limit: 5 });
  const cursor2 = openReplayCursor(store, runId, { offset: 5, limit: 5 });
  out.replayProbe = {
    snapshotCount: snapshotRows.length,
    duplicateTicks,
    cumulativePostingIds: replayCount,
    uniquePostingIds: seenIds.size,
    duplicatePostingIdsAcrossFrames: duplicatePostingIds,
    diffAddedPostingIds: diffPostingAdds.size,
    diffRepeatedAddedIds: diffRepeats,
    page1Indices: cursor.frames.map((frame) => frame.index),
    page2Indices: cursor2.frames.map((frame) => frame.index),
    seekTickAfterStep: seekCursor(stepCursor(cursor, 1), 1).position,
  };

  // Commit retry: same state/tick/payload must not duplicate or double-advance.
  const retrySnapshotBefore = countRows(store, 'state_snapshot', runId);
  const retryLogBefore = countRows(store, 'day_log', runId);
  const retryWmBefore = readWatermarksOrNull(store.db, runId);
  const clock = finalState.clock;
  store.commitPhase(runId, clock.day, clock.phase, clock.ticks, { kind: 'retry' }, finalState);
  store.commitPhase(runId, clock.day, clock.phase, clock.ticks, { kind: 'retry' }, finalState);
  out.commitRetryProbe = {
    snapshotBefore: retrySnapshotBefore,
    snapshotAfter: countRows(store, 'state_snapshot', runId),
    dayLogBefore: retryLogBefore,
    dayLogAfter: countRows(store, 'day_log', runId),
    watermarkBefore: retryWmBefore,
    watermarkAfter: readWatermarksOrNull(store.db, runId),
  };

  // 6. Rollback probe: truncate a day's commits, rescan, check for orphan rows.
  const checkpoint = store.checkpointRun(runId);
  const stateAtCheckpoint = session.run.state;
  const ledgerRowsAtCheckpoint = countRows(store, 'ledger', runId);
  const eventRowsAtCheckpoint = countRows(store, 'events', runId);
  const snapshotAtCheckpoint = countRows(store, 'state_snapshot', runId);
  for (const tool of ['end_phase', 'end_phase', 'end_phase', 'end_day']) {
    await invokeTool(session, tool, {});
  }
  const afterAdvanceWm = readWatermarksOrNull(store.db, runId);
  const ledgerAfterAdvance = countRows(store, 'ledger', runId);
  const eventAfterAdvance = countRows(store, 'events', runId);

  store.truncateRunAfter(runId, checkpoint);
  const wmAfterTruncate = readWatermarksOrNull(store.db, runId);
  const ledgerAfterTruncate = countRows(store, 'ledger', runId);
  const eventAfterTruncate = countRows(store, 'events', runId);

  // Re-commit the pre-rollback state, exactly as a rescan would.
  const clockAtCheckpoint = stateAtCheckpoint.clock;
  store.commitPhase(
    runId,
    clockAtCheckpoint.day,
    clockAtCheckpoint.phase,
    clockAtCheckpoint.ticks,
    { kind: 'rescan' },
    stateAtCheckpoint,
  );
  const wmAfterRescan = readWatermarksOrNull(store.db, runId);
  const ledgerEvidenceAfterRescan = store.readLedgerEvidence(runId).length;
  const eventEvidenceAfterRescan = store.readEventEvidence(runId).length;
  const ledgerIdsInState = new Set(
    stateAtCheckpoint.ledger.postings.map((posting) => posting.id),
  );
  const ledgerIdsInTable = (
    store.db
      .prepare('SELECT posting_id FROM ledger WHERE run_id = ?')
      .all(runId) as { posting_id: string }[]
  ).map((row) => row.posting_id);
  const orphanLedgerIds = ledgerIdsInTable.filter(
    (id) => !ledgerIdsInState.has(id),
  );
  out.rollbackProbe = {
    checkpoint,
    snapshotAtCheckpoint,
    snapshotAfterTruncate: countRows(store, 'state_snapshot', runId),
    watermarkAfterAdvance: afterAdvanceWm,
    watermarkAfterTruncate: wmAfterTruncate,
    ledgerRowsAtCheckpoint,
    ledgerRowsAfterAdvance: ledgerAfterAdvance,
    ledgerRowsAfterTruncate: ledgerAfterTruncate,
    ledgerRowsAfterRescan: ledgerEvidenceAfterRescan,
    ledgerRowsInStateAfterRescan: stateAtCheckpoint.ledger.postings.length,
    eventRowsAtCheckpoint,
    eventRowsAfterAdvance: eventAfterAdvance,
    eventRowsAfterTruncate: eventAfterTruncate,
    eventRowsAfterRescan: eventEvidenceAfterRescan,
    eventRowsInStateAfterRescan: stateAtCheckpoint.events.length,
    watermarkAfterRescan: wmAfterRescan,
    orphanLedgerRowCount: orphanLedgerIds.length,
    orphanLedgerIds: orphanLedgerIds.slice(0, 5),
  };

  // Snapshot mode probe: nightly cursors must still advance exactly once.
  const nightlyPath = join(dir, 'nightly.sqlite');
  const nightlyStore = openRunStore(nightlyPath, { snapshotMode: 'nightly' });
  const nightlyRunId = 'probe-watermark-nightly-seed1';
  const nightlyRun = await createRun({ seed });
  nightlyStore.createRun(
    {
      runId: nightlyRunId,
      seed,
      catalogHash: nightlyRun.catalog.hash,
      createdAt: new Date().toISOString(),
      status: 'running',
    },
    nightlyRun.state,
  );
  const nightlySession = createSession(nightlyRun, DEFAULT_CAPACITY_RESOURCES, {
    runId: nightlyRunId,
    store: nightlyStore,
  });
  const nightlySeries: Array<Record<string, unknown>> = [];
  for (const tool of ['end_phase', 'end_phase', 'end_phase', 'end_day']) {
    await invokeTool(nightlySession, tool, {});
    nightlySeries.push({
      tool,
      clock: {
        day: nightlySession.run.state.clock.day,
        phase: nightlySession.run.state.clock.phase,
        ticks: nightlySession.run.state.clock.ticks,
      },
      statePostings: nightlySession.run.state.ledger.postings.length,
      watermark: readWatermarksOrNull(nightlyStore.db, nightlyRunId),
      snapshotRows: countRows(nightlyStore, 'state_snapshot', nightlyRunId),
      ledgerRows: countRows(nightlyStore, 'ledger', nightlyRunId),
    });
  }
  out.nightlySnapshotProbe = nightlySeries;

  console.log(JSON.stringify(out, null, 2));
} finally {
  // Temp dirs are left to the OS tmp cleaner; the probe prints every value.
}
