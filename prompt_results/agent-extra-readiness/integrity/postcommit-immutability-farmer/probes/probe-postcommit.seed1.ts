/**
 * Fixed-seed (--seed 1) post-commit immutability probe.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/postcommit-immutability-farmer/probes/probe-postcommit.seed1.ts
 *
 * Exercises: orientation, posting/event commit, row parsing, mutation probe,
 * tamper evidence, and replay read over 3 committed phases (day 1 morning ->
 * day 2 morning), then destructive probes on copies of the run store.
 */
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import { PersistedDataError } from '../../../../../src/farmbench/persistence/persisted-json.ts';
import { TOOL_REGISTRY } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const dir = mkdtempSync(join(tmpdir(), 'fb-postcommit-'));
const runId = 'probe-postcommit-seed1';

function codeOf(error: unknown): string {
  return error instanceof PersistedDataError ? error.code : String(error);
}

try {
  const dbPath = join(dir, 'run.sqlite');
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
  const session = createSession(run, DEFAULT_CAPACITY_RESOURCES, { runId, store });

  // 1. Orientation: read tools before mutation.
  const obs = await invokeTool(session, 'get_observation', {});
  const financial = await invokeTool(session, 'get_financial_report', {});
  const eventsBefore = await invokeTool(session, 'get_events', {});
  out.orientation = {
    get_observation: obs.code,
    get_financial_report: financial.code,
    get_events: eventsBefore.code,
    ledgerPostingsBefore: session.run.state.ledger.postings.length,
    eventsBefore: session.run.state.events.length,
  };

  // 2. Arm a catalog event (public tool) so the event append path is exercised.
  const armed = await invokeTool(session, 'arm_disaster_campaign', {
    eventId: 'drought',
    startDay: 3,
  });
  out.armEvent = {
    code: armed.code,
    eventsAfterArm: session.run.state.events.length,
  };

  // 3-4. Commit via end_phase (session-commit -> commitPhase -> writeSnapshotImpl).
  const phaseCodes: string[] = [];
  for (let step = 0; step < 3; step += 1) {
    const res = await invokeTool(session, 'end_phase', {});
    phaseCodes.push(res.code);
  }
  out.commit = {
    phaseCodes,
    clock: session.run.state.clock,
    ledgerPostingsAfter: session.run.state.ledger.postings.length,
    eventsAfter: session.run.state.events.length,
    ledgerRows: store.readLedgerEvidence(runId).length,
    eventRows: store.readEventEvidence(runId).length,
    snapshotRows: (store.db
      .prepare('SELECT COUNT(*) AS n FROM state_snapshot WHERE run_id = ?')
      .get(runId) as { n: number }).n,
  };

  // Enumerate the public tool surface for any rewrite/repost/void tool.
  const rewriteTools = Object.keys(TOOL_REGISTRY).filter((name) =>
    /(ledger|posting|void|revers|edit_record|rewrite|amend)/i.test(name),
  );
  out.publicRewriteToolNames = rewriteTools;

  // 5. Mutation probe on a copy of the committed store so the original
  // store stays clean for the replay read.
  const mutationDir = mkdtempSync(join(tmpdir(), 'fb-mutate-'));
  copyFileSync(dbPath, join(mutationDir, 'run.sqlite'));
  const mutationStore = openRunStore(join(mutationDir, 'run.sqlite'));
  const firstPosting = session.run.state.ledger.postings[0];
  if (firstPosting === undefined) throw new Error('no posting to probe');
  const watermarkBefore = store.readAppendWatermarks(runId);

  // (a) Edit an already-watermarked posting in place and re-commit.
  const rewrittenState = {
    ...session.run.state,
    ledger: {
      ...session.run.state.ledger,
      postings: session.run.state.ledger.postings.map((posting, index) =>
        index === 0 ? { ...posting, memo: 'REWRITTEN AFTER COMMIT' } : posting,
      ),
    },
  };
  let watermarkedEditResult = 'accepted';
  try {
    mutationStore.commitPhase(
      runId,
      session.run.state.clock.day,
      session.run.state.clock.phase,
      session.run.state.clock.ticks + 1000,
      { kind: 'probe_rewrite' },
      rewrittenState,
    );
  } catch (error) {
    watermarkedEditResult = `rejected: ${codeOf(error)}`;
  }
  const storedRow = mutationStore.db
    .prepare('SELECT payload_json, row_hash FROM ledger WHERE run_id = ? AND posting_id = ?')
    .get(runId, firstPosting.id) as { payload_json: string; row_hash: string } | null;
  const normalizedRowIntact =
    storedRow !== null && JSON.parse(storedRow.payload_json).memo === firstPosting.memo;
  const latestState = mutationStore.readLatestSnapshot(runId);
  const snapshotPosting = latestState?.ledger.postings[0];
  out.mutationProbe = {
    watermarkBefore,
    postingId: firstPosting.id,
    originalMemo: firstPosting.memo,
    watermarkedEditResult,
    normalizedRowIntact,
    snapshotCarriesRewrittenMemo: snapshotPosting?.memo === 'REWRITTEN AFTER COMMIT',
    note:
      'persistLedgerAndEvents only scans from the watermark, so an in-place edit below it is neither rejected nor reconciled with the normalized ledger table.',
  };

  // (b) Append-id collision: a posting reusing a committed id with new content,
  // forced through a full rescan (watermark reset).
  const collisionState = {
    ...session.run.state,
    ledger: {
      ...session.run.state.ledger,
      postings: [
        ...session.run.state.ledger.postings,
        { ...firstPosting, id: firstPosting.id, memo: 'COLLISION' },
      ],
    },
  };
  let collisionResult = 'accepted';
  try {
    mutationStore.db
      .prepare('UPDATE run_meta SET posting_watermark = 0 WHERE run_id = ?')
      .run(runId);
    mutationStore.commitPhase(
      runId,
      session.run.state.clock.day,
      session.run.state.clock.phase,
      session.run.state.clock.ticks + 2000,
      { kind: 'probe_collision' },
      collisionState,
    );
  } catch (error) {
    collisionResult = `rejected: ${codeOf(error)} / ${error instanceof Error ? error.message : error}`;
  }
  out.appendCollisionProbe = collisionResult;
  mutationStore.close();
  rmSync(mutationDir, { recursive: true, force: true });

  // 7. Replay read on the untouched committed store.
  store.close();
  const replayStore = openRunStore(dbPath, { readonly: true });
  const replayLedger = replayStore.readLedgerEvidence(runId);
  const replayEvents = replayStore.readEventEvidence(runId);
  const replayStates = replayStore.readSnapshotStates(runId);
  out.replayRead = {
    ledgerRows: replayLedger.length,
    eventRows: replayEvents.length,
    snapshotFrames: replayStates.length,
    stateHashes: replayStates.map((frame) => frame.stateHash.slice(0, 12)),
    terminalClock: replayStates.at(-1)?.clock,
    terminalLedgerPostings: replayStates.at(-1)?.state.ledger.postings.length,
  };
  replayStore.close();

  // 6. Tamper evidence on a copy of the committed store.
  const tamperDirA = mkdtempSync(join(tmpdir(), 'fb-tamper-ledger-'));
  copyFileSync(dbPath, join(tamperDirA, 'run.sqlite'));
  const tamperA = openRunStore(join(tamperDirA, 'run.sqlite'));
  tamperA.db
    .prepare('UPDATE ledger SET payload_json = ? WHERE run_id = ? AND posting_id = ?')
    .run(
      JSON.stringify({ ...firstPosting, memo: 'SQL TAMPER' }),
      runId,
      firstPosting.id,
    );
  let ledgerTamper = 'accepted';
  try {
    tamperA.readLedgerEvidence(runId);
  } catch (error) {
    ledgerTamper = `blocked: ${codeOf(error)}`;
  }
  tamperA.close();

  const tamperDirB = mkdtempSync(join(tmpdir(), 'fb-tamper-snapshot-'));
  copyFileSync(dbPath, join(tamperDirB, 'run.sqlite'));
  const tamperB = openRunStore(join(tamperDirB, 'run.sqlite'));
  tamperB.db
    .prepare(
      "UPDATE state_snapshot SET state_json = json_set(state_json, '$.finance.cashCents', 999999999) WHERE run_id = ?",
    )
    .run(runId);
  let snapshotTamper = 'accepted';
  try {
    tamperB.readLatestSnapshot(runId);
  } catch (error) {
    snapshotTamper = `blocked: ${codeOf(error)}`;
  }
  tamperB.close();

  const tamperDirC = mkdtempSync(join(tmpdir(), 'fb-tamper-event-'));
  copyFileSync(dbPath, join(tamperDirC, 'run.sqlite'));
  const tamperC = openRunStore(join(tamperDirC, 'run.sqlite'));
  const eventRow = tamperC.db
    .prepare('SELECT event_id, payload_json FROM events WHERE run_id = ? LIMIT 1')
    .get(runId) as { event_id: string; payload_json: string } | null;
  let eventTamper = 'no event row to tamper';
  if (eventRow !== null) {
    tamperC.db
      .prepare('UPDATE events SET payload_json = ? WHERE run_id = ? AND event_id = ?')
      .run(JSON.stringify({ ...JSON.parse(eventRow.payload_json), id: eventRow.event_id, name: 'TAMPERED' }), runId, eventRow.event_id);
    try {
      tamperC.readEventEvidence(runId);
      eventTamper = 'accepted';
    } catch (error) {
      eventTamper = `blocked: ${codeOf(error)}`;
    }
  }
  tamperC.close();
  out.tamperEvidence = { ledger: ledgerTamper, snapshot: snapshotTamper, event: eventTamper };


  for (const tmp of [tamperDirA, tamperDirB, tamperDirC]) {
    rmSync(tmp, { recursive: true, force: true });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(JSON.stringify(out, null, 2));
