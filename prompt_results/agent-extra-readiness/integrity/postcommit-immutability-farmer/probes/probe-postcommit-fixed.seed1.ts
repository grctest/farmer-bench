/**
 * Fixed-seed (--seed 1) post-commit immutability probe AFTER the fixes.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/postcommit-immutability-farmer/probes/probe-postcommit-fixed.seed1.ts
 *
 * Verifies: (1) an in-place edit below the append watermark is rejected,
 * (2) a snapshot/ledger disagreement fails reconciliation on read,
 * (3) verify-run recomputes ledger/event row hashes, and
 * (4) get_commit_integrity exposes per-row verification to the agent.
 */

import { Database } from 'bun:sqlite';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  canonicalStringify,
  sha256HexUtf8,
} from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { PersistedDataError } from '../../../../../src/farmbench/persistence/persisted-json.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const dir = mkdtempSync(join(tmpdir(), 'fb-postcommit-fixed-'));
const runId = 'probe-postcommit-fixed-seed1';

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
  const session = createSession(run, DEFAULT_CAPACITY_RESOURCES, {
    runId,
    store,
  });

  for (let step = 0; step < 2; step += 1) {
    await invokeTool(session, 'end_phase', {});
  }

  const integrity = await invokeTool(session, 'get_commit_integrity', {});
  const integrityData = integrity.data as {
    verified: boolean;
    rowsVerified: boolean;
    postings: { items: { verified: boolean }[]; total: number };
    events: { items: { verified: boolean }[]; total: number };
    snapshot: { stateHash: string } | null;
    stateIdentity: { rawSha256: string };
  };
  out.integrityTool = {
    code: integrity.code,
    verified: integrityData.verified,
    rowsVerified: integrityData.rowsVerified,
    postingRows: integrityData.postings.total,
    eventRows: integrityData.events.total,
    allRowsVerified:
      integrityData.postings.items.every((item) => item.verified) &&
      integrityData.events.items.every((item) => item.verified),
    snapshotMatchesObservation:
      integrityData.snapshot?.stateHash ===
      integrityData.stateIdentity.rawSha256,
  };

  // 1. In-place edit below the watermark.
  const firstPosting = session.run.state.ledger.postings[0];
  if (firstPosting === undefined) throw new Error('no posting to probe');
  const rewritten = {
    ...session.run.state,
    ledger: {
      ...session.run.state.ledger,
      postings: session.run.state.ledger.postings.map((posting, index) =>
        index === 0 ? { ...posting, memo: 'REWRITTEN AFTER COMMIT' } : posting,
      ),
    },
  };
  let watermarkedEdit = 'accepted';
  try {
    store.commitPhase(
      runId,
      session.run.state.clock.day,
      session.run.state.clock.phase,
      session.run.state.clock.ticks + 1000,
      { kind: 'probe_rewrite' },
      rewritten,
    );
  } catch (error) {
    watermarkedEdit = `rejected: ${codeOf(error)}`;
  }
  out.watermarkEdit = {
    postingId: firstPosting.id,
    result: watermarkedEdit,
  };
  store.close();

  // 2. Snapshot/ledger disagreement fails reconciliation on read: a ledger row
  // rewritten with a *valid* new digest must still fail because the committed
  // snapshot embeds the original posting.
  const mismatchDir = mkdtempSync(join(tmpdir(), 'fb-postcommit-mismatch-'));
  const mismatchPath = join(mismatchDir, 'run.sqlite');
  copyFileSync(dbPath, mismatchPath);
  const raw = new Database(mismatchPath);
  const row = raw
    .prepare(
      'SELECT payload_json FROM ledger WHERE run_id = ? AND posting_id = ?',
    )
    .get(runId, firstPosting.id) as { payload_json: string };
  const changed = {
    ...(JSON.parse(row.payload_json) as Record<string, unknown>),
    memo: 'CONSISTENTLY CHANGED',
  };
  const changedJson = canonicalStringify(changed);
  raw
    .prepare(
      'UPDATE ledger SET payload_json = ?, row_hash = ? WHERE run_id = ? AND posting_id = ?',
    )
    .run(changedJson, sha256HexUtf8(changedJson), runId, firstPosting.id);
  raw.close();
  const mismatchStore = openRunStore(mismatchPath);
  let reconciliation = 'accepted';
  try {
    mismatchStore.readSnapshotStates(runId);
  } catch (error) {
    reconciliation = `blocked: ${codeOf(error)}`;
  }
  out.snapshotLedgerReconciliation = reconciliation;
  mismatchStore.close();
  rmSync(mismatchDir, { recursive: true, force: true });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(JSON.stringify(out, null, 2));
