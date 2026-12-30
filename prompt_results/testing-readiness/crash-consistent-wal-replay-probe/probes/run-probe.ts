/**
 * Orchestrates the crash-consistent write-ahead replay probe (seed 1, no LLM).
 *
 * Writes `probe-evidence.json` next to itself with every observed fact.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stateIdentity } from '../../../../src/farmbench/validity/state-identity.ts';
import {
  createRun,
  type FarmRun,
  restoreRun,
  stateHash,
} from '../../../../src/farmbench/engine/facade.ts';
import {
  readLatestGridSnapshots,
} from '../../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  writeRunArchiveManifest,
  verifyRunArchiveManifest,
} from '../../../../src/farmbench/persistence/archive.ts';
import {
  verifyRunManifest,
  writeRunManifest,
} from '../../../../src/farmbench/persistence/run-manifest.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { scoreFarmRun } from '../../../../src/farmbench/engine/scoring.ts';
import {
  advanceToTick,
  bootstrap,
  RUN_ID,
  RUN_SEED,
} from './scenario-lib.ts';

const here = import.meta.dir;
const results: Record<string, unknown> = {};

function runChild(script: string, dir: string): { status: number | null; signal: string | null; stderr: string } {
  mkdirSync(dir, { recursive: true });
  const child = spawnSync(process.execPath, [join(here, script), dir], {
    encoding: 'utf8',
    timeout: 180_000,
  });
  return { status: child.status, signal: child.signal, stderr: (child.stderr ?? '').slice(-4000) };
}

function snapshotReport(dir: string) {
  const store = openRunStore(join(dir, 'run.sqlite'), { readonly: true });
  try {
    const snapshots = store.listSnapshots(RUN_ID);
    const dayLogs = store.listDayLogs(RUN_ID);
    const states = store.readSnapshotStates(RUN_ID);
    const ledger = store.readLedgerEvidence(RUN_ID);
    const events = store.readEventEvidence(RUN_ID);
    const tables = (
      store.db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as { name: string }[]
    ).map((row) => row.name);
    const nightSnapshots = snapshots.filter(
      (entry) => entry.clock.phase === 'night',
    ).length;
    const tick3DayLogs = dayLogs.filter((entry) => entry.tick === 3).length;
    return {
      tables,
      snapshotTicks: snapshots.map((entry) => ({
        tick: entry.tick,
        day: entry.clock.day,
        phase: entry.clock.phase,
        stateHash: entry.stateHash,
      })),
      dayLogCount: dayLogs.length,
      dayLogTicks: dayLogs.map((entry) => entry.tick),
      nightSnapshots,
      tick3DayLogs,
      ledgerRowCount: ledger.length,
      eventRowCount: events.length,
      revalidatedStateCount: states.length,
      watermarks: store.readAppendWatermarks(RUN_ID),
      latestTick: snapshots.at(-1)?.tick ?? null,
      latestPhase: snapshots.at(-1)?.clock.phase ?? null,
    };
  } finally {
    store.close();
  }
}

async function runClean(dir: string, targetTick: number) {
  mkdirSync(dir, { recursive: true });
  const { store, session, catalogHash } = await bootstrap(join(dir, 'run.sqlite'));
  const openingState = session.run.state;
  await advanceToTick(session, targetTick);
  const terminalState = session.run.state;
  const hash = stateHash(terminalState);
  const postingIds = terminalState.ledger.postings.map((p) => p.id).sort();
  const eventIds = terminalState.events.map((e) => e.id).sort();
  const score = scoreFarmRun(openingState, terminalState, 'completed');
  store.writeSnapshot(RUN_ID, terminalState);
  store.close();
  return { hash, postingIds, eventIds, terminalState, catalogHash, score };
}

async function main() {
  const root = mkdtempSync(join(tmpdir(), 'farmbench-wal-probe-'));
  const nightDir = join(root, 'night-crash');
  const midtxDir = join(root, 'midtx-crash');
  const committedDir = join(root, 'night-committed');
  const cleanDir = join(root, 'clean');
  const freshDir = join(root, 'fresh-seed');

  // --- Scenario A: kill after Night mutation, before commit -----------------
  const nightChild = runChild('scenario-night-crash.ts', nightDir);
  const nightMarker = JSON.parse(
    readFileSync(join(nightDir, 'crash-marker.json'), 'utf8'),
  ) as Record<string, unknown>;
  const afterCrash = snapshotReport(nightDir);

  // Resume from the last committed snapshot and finish to tick 4.
  const resumeStore = openRunStore(join(nightDir, 'run.sqlite'));
  const stored = resumeStore.readRun(RUN_ID);
  if (stored === null) throw new Error('crashed run has no readable snapshot');
  const gridRecords = readLatestGridSnapshots(resumeStore.db, RUN_ID);
  const restored = await restoreRun({
    seed: RUN_SEED,
    catalogHash: stored.meta.catalogHash,
    state: stored.state,
  });
  const resumeSession = createSession(
    restored,
    undefined,
    { runId: RUN_ID, store: resumeStore },
    { gridSnapshots: gridRecords },
  );
  const resumePhases = await advanceToTick(resumeSession, 4);
  const resumedState = resumeSession.run.state;
  const resumedHash = stateHash(resumedState);
  const resumedPostingIds = resumedState.ledger.postings.map((p) => p.id).sort();
  const resumedEventIds = resumedState.events.map((e) => e.id).sort();
  const preNightPostingIds = new Set(
    stored.state.ledger.postings.map((p) => p.id),
  );
  const nightAddedPostingIds = resumedPostingIds.filter(
    (id) => !preNightPostingIds.has(id),
  );
  const resumedSnapshots = resumeStore.listSnapshots(RUN_ID);
  const resumedStates = resumeStore.readSnapshotStates(RUN_ID);
  const resumedLedgerRows = resumeStore.readLedgerEvidence(RUN_ID).length;
  const resumedEventRows = resumeStore.readEventEvidence(RUN_ID).length;

  // Idempotent re-commit: committing the same terminal state again must reuse
  // the existing snapshot row and reuse content-addressed ledger/event rows.
  const snapshotsBeforeRecommit = resumedSnapshots.length;
  const ledgerRowsBeforeRecommit = resumedLedgerRows;
  resumeStore.commitPhase(
    RUN_ID,
    resumedState.clock.day,
    resumedState.clock.phase,
    resumedState.clock.ticks,
    { kind: 'probe_idempotent_recommit' },
    resumedState,
  );
  const snapshotsAfterRecommit = resumeStore.listSnapshots(RUN_ID).length;
  const ledgerRowsAfterRecommit = resumeStore.readLedgerEvidence(RUN_ID).length;

  // Chain validity on the recovered store.
  const catalog = await loadCatalogBundle();
  const manifestWritten = await (async () => {
    await writeRunManifest(
      nightDir,
      RUN_ID,
      resumedState,
      stored.meta.catalogHash,
    );
    return verifyRunManifest(
      nightDir,
      RUN_ID,
      resumedState,
      stored.meta.catalogHash,
    );
  })();
  const archive = await writeRunArchiveManifest(nightDir, RUN_ID);
  const archiveOk = await verifyRunArchiveManifest(nightDir, RUN_ID);
  const identity = stateIdentity(resumedState);
  const recoveredSnapshotRow = resumedSnapshots.at(-1);
  const openingState = resumeStore.readOpeningState(RUN_ID);
  const resumedScore =
    openingState === null
      ? null
      : scoreFarmRun(openingState, resumedState, 'completed');
  // Tamper check on a copy: mutate one semantic field of the newest snapshot payload.
  const tamperedDir = join(root, 'tampered');
  cpSync(nightDir, tamperedDir, { recursive: true });
  const tamperedStore = openRunStore(join(tamperedDir, 'run.sqlite'));
  let tamperCode = 'NO_ERROR';
  try {
    const row = tamperedStore.db
      .prepare(
        'SELECT id, state_json FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
      )
      .get(RUN_ID) as { id: number; state_json: string };
    const broken = row.state_json.replace(
      /"cashCents":(-?\d+)/,
      (_match, cents: string) => `"cashCents":${Number(cents) + 1}`,
    );
    tamperedStore.db
      .prepare('UPDATE state_snapshot SET state_json = ? WHERE id = ?')
      .run(broken, row.id);
    tamperedStore.readLatestSnapshot(RUN_ID);
  } catch (error) {
    tamperCode =
      error instanceof Error && 'code' in error
        ? String((error as { code?: unknown }).code)
        : error instanceof Error
          ? error.message
          : String(error);
  } finally {
    tamperedStore.close();
  }
  resumeStore.close();

  // --- Scenario B: kill inside an open commit transaction -------------------
  const midtxChild = runChild('scenario-midtx-crash.ts', midtxDir);
  const midtxReport = snapshotReport(midtxDir);

  // --- Scenario C: kill immediately after the Night snapshot committed ------
  const committedChild = runChild(
    'scenario-night-committed-crash.ts',
    committedDir,
  );
  const committedMarker = JSON.parse(
    readFileSync(join(committedDir, 'crash-marker.json'), 'utf8'),
  ) as Record<string, unknown>;
  const committedAfterCrash = snapshotReport(committedDir);
  const committedStore = openRunStore(join(committedDir, 'run.sqlite'));
  const committedStored = committedStore.readRun(RUN_ID);
  if (committedStored === null) throw new Error('committed run is unreadable');
  const committedRestored = await restoreRun({
    seed: RUN_SEED,
    catalogHash: committedStored.meta.catalogHash,
    state: committedStored.state,
  });
  const committedSession = createSession(
    committedRestored,
    undefined,
    { runId: RUN_ID, store: committedStore },
    {
      gridSnapshots: readLatestGridSnapshots(committedStore.db, RUN_ID),
    },
  );
  const committedResumePhases = await advanceToTick(committedSession, 4);
  const committedResumedState = committedSession.run.state;
  const committedResumedHash = stateHash(committedResumedState);
  const committedPostingIds = committedResumedState.ledger.postings
    .map((p) => p.id)
    .sort();
  const committedLedgerRows = committedStore.readLedgerEvidence(RUN_ID).length;
  committedStore.close();

  // --- Clean reference run (seed 1) and fresh seed-1 run --------------------
  const clean = await runClean(cleanDir, 4);
  const fresh = await runClean(freshDir, 4);

  results['paths'] = { root, nightDir, midtxDir, committedDir, cleanDir, freshDir };
  results['scenarioA'] = {
    child: nightChild,
    marker: nightMarker,
    afterCrash,
    resumePhases,
    resumedHash,
    recoveredSnapshotCount: resumedSnapshots.length,
    resumedStateRevalidated: resumedStates.length,
    resumedLedgerRows,
    resumedEventRows,
    nightAddedPostingIds,
    nightAddedPostingCount: nightAddedPostingIds.length,
    idempotentRecommit: {
      snapshotsBefore: snapshotsBeforeRecommit,
      snapshotsAfter: snapshotsAfterRecommit,
      ledgerRowsBefore: ledgerRowsBeforeRecommit,
      ledgerRowsAfter: ledgerRowsAfterRecommit,
      snapshotCountUnchanged: snapshotsBeforeRecommit === snapshotsAfterRecommit,
      ledgerRowCountUnchanged:
        ledgerRowsBeforeRecommit === ledgerRowsAfterRecommit,
    },
    resumedScoreTotal: resumedScore?.terminal.total ?? null,
    resumedScore,
    manifestWrittenAndVerified: manifestWritten,
    archiveRootHash: archive.rootHash,
    archiveVerified: archiveOk,
    stateIdentity: identity,
    latestSnapshotStateHash: recoveredSnapshotRow?.stateHash ?? null,
    latestSnapshotStateHashMatchesRaw: recoveredSnapshotRow?.stateHash === identity.rawSha256,
    latestSnapshotCanonicalMatches: stateHash(resumedState) === identity.canonical,
    tamperCode,
  };
  results['scenarioB'] = { child: midtxChild, afterCrash: midtxReport };
  results['scenarioC'] = {
    child: committedChild,
    marker: committedMarker,
    afterCrash: committedAfterCrash,
    resumePhases: committedResumePhases,
    resumedHash: committedResumedHash,
    postingIds: committedPostingIds,
    ledgerRows: committedLedgerRows,
  };
  results['clean'] = {
    hash: clean.hash,
    postingIds: clean.postingIds,
    eventIds: clean.eventIds,
  };
  results['fresh'] = { hash: fresh.hash };
  results['comparison'] = {
    resumedEqualsClean: resumedHash === clean.hash,
    committedCrashEqualsClean: committedResumedHash === clean.hash,
    committedCrashPostingsEqual:
      JSON.stringify(committedPostingIds) === JSON.stringify(clean.postingIds),
    freshEqualsResumed: fresh.hash === resumedHash,
    cleanEqualsFresh: clean.hash === fresh.hash,
    postingsEqual:
      JSON.stringify(resumedPostingIds) === JSON.stringify(clean.postingIds),
    eventsEqual:
      JSON.stringify(resumedEventIds) === JSON.stringify(clean.eventIds),
    scoresEqual:
      JSON.stringify(resumedScore) === JSON.stringify(clean.score),
    resumedScoreTotal: resumedScore?.terminal.total ?? null,
    cleanScoreTotal: clean.score.terminal.total,
    postingCountResumed: resumedPostingIds.length,
    postingCountClean: clean.postingIds.length,
    postingIdsUnique:
      new Set(resumedPostingIds).size === resumedPostingIds.length,
    ledgerRowsMatchState: resumedLedgerRows === resumedState.ledger.postings.length,
    cleanLedgerRowCount: clean.postingIds.length,
  };
  results['catalogHash'] = catalog.hash;

  writeFileSync(
    join(here, 'probe-evidence.json'),
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify(results, null, 2));
}

await main();
