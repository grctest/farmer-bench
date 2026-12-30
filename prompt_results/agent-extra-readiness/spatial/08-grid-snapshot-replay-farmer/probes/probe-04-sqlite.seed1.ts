/** Probe 4: real endPhase commit writes grid rows; readLatestGridSnapshots verifies + orders. */
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import { canonicalStringify, sha256HexUtf8 } from '../../../../../src/farmbench/core/canonical.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { gridLiveChecksum } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  readLatestGridSnapshots,
  restoreGridSnapshotsForReplay,
} from '../../../../../src/farmbench/persistence/grid-snapshots.ts';
import { createManagedRun } from '../../../../../src/farmbench/persistence/run-manager.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-grid-probe-'));
const runId = 'probe-04';
const opened = await createManagedRun(
  { dataDir },
  {
    provider: 'probe',
    modelKey: 'probe',
    runId,
    seed: '1',
    catalogHash: catalog.hash,
    state: run.state,
  },
);
const session = createSession(run, undefined, { runId, store: opened.store });
const db = opened.store.db;
const sqlitePath = join(opened.directory, 'run.sqlite');

const countRows = () =>
  (db.prepare('SELECT COUNT(*) AS n FROM grid_snapshot WHERE run_id = ?').get(runId) as { n: number }).n;

const atOpen = countRows();

for (let i = 0; i < 3; i += 1) {
  const r = await invokeTool(session, 'end_phase', {});
  if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
}
const liveChecksumAtTick4 = gridLiveChecksum(session.gridWorld);
const afterDay = countRows();
const records = readLatestGridSnapshots(db, runId);
const firstRecord = records[0];

const latestSnapshot = db
  .prepare('SELECT id, tick FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1')
  .get(runId) as { id: number; tick: number };

const commitRows = db
  .prepare('SELECT COUNT(*) AS n, MIN(snapshot_id) AS minSnap, MAX(snapshot_id) AS maxSnap FROM grid_snapshot WHERE run_id = ?')
  .get(runId) as { n: number; minSnap: number; maxSnap: number };

const replay = restoreGridSnapshotsForReplay(db, runId);

// Advance a whole extra day so a new snapshot supersedes the old rows.
await invokeTool(session, 'advance_one_day', {});
const afterNextDay = countRows();
const liveChecksumAfterDay2 = gridLiveChecksum(session.gridWorld);
const replay2 = restoreGridSnapshotsForReplay(db, runId);

// Tamper newest grid row's record_json on a copy and confirm detection.
const tamperPath = join(dataDir, 'tampered.sqlite');
copyFileSync(sqlitePath, tamperPath);
const tamperDb = new Database(tamperPath);
const row = tamperDb
  .prepare('SELECT snapshot_id, field_id, record_json FROM grid_snapshot WHERE run_id = ? ORDER BY snapshot_id DESC LIMIT 1')
  .get(runId) as { snapshot_id: number; field_id: string; record_json: string };
const parsed = JSON.parse(row.record_json) as Record<string, unknown>;
(parsed['record'] as Record<string, unknown>)['checksum'] = 'deadbeef';
tamperDb
  .prepare('UPDATE grid_snapshot SET record_json = ? WHERE snapshot_id = ? AND field_id = ? AND run_id = ?')
  .run(JSON.stringify(parsed), row.snapshot_id, row.field_id, runId);
let tamperError: string | null = null;
try {
  readLatestGridSnapshots(tamperDb, runId);
} catch (error) {
  tamperError = error instanceof Error ? error.message : String(error);
}
tamperDb.close();

// Synthetic second-field row to confirm ORDER BY field_id ordering.
const orderPath = join(dataDir, 'order.sqlite');
copyFileSync(sqlitePath, orderPath);
const orderDb = new Database(orderPath);
const newest = orderDb
  .prepare('SELECT snapshot_id, seed, record_json FROM grid_snapshot WHERE run_id = ? ORDER BY snapshot_id DESC LIMIT 1')
  .get(runId) as { snapshot_id: number; seed: string; record_json: string };
const clone = JSON.parse(newest.record_json) as Record<string, unknown>;
(clone['record'] as Record<string, unknown>)['fieldId'] = 'F-000';
const cloneJson = canonicalStringify(clone);
orderDb
  .prepare('INSERT INTO grid_snapshot (snapshot_id, run_id, field_id, seed, record_json, record_hash) VALUES (?, ?, ?, ?, ?, ?)')
  .run(newest.snapshot_id, runId, 'F-000', newest.seed, cloneJson, sha256HexUtf8(cloneJson));
const ordered = readLatestGridSnapshots(orderDb, runId).map((r) => r.record.fieldId);
orderDb.close();

console.log(JSON.stringify({
  runId,
  rowsAtOpen: atOpen,
  rowsAfterFirstDay: afterDay,
  rowsAfterSecondDay: afterNextDay,
  latestSnapshot,
  gridRowsBySnapshot: commitRows,
  latestRecord: {
    fieldId: firstRecord?.record.fieldId,
    kind: firstRecord?.record.kind,
    deltaLayers: firstRecord?.record.deltas?.length,
    dirtyChunkSample: firstRecord?.record.deltas?.[0]?.gridChunks.length ?? null,
    recordKeys: Object.keys(firstRecord?.record ?? {}).sort(),
  },
  restoreReplay: {
    restored: replay.restored,
    checksum: replay.checksum,
    liveChecksumAtTick4,
    checksumMatchesLive: replay.checksum === liveChecksumAtTick4,
    verifiedChecksums: replay.verifiedChecksums,
    deltaStats: replay.deltaStats,
  },
  afterAdvanceDay: {
    liveChecksumAfterDay2,
    replay2Checksum: replay2.checksum,
    matchesLive: replay2.checksum === liveChecksumAfterDay2,
  },
  tamperDetection: tamperError,
  fieldOrder: ordered,
}, null, 2));

await opened.close();
rmSync(dataDir, { recursive: true, force: true });
