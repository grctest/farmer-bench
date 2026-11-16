/** SQLite persistence helpers for run-scoped grid truth snapshots. */
import type { Database } from 'bun:sqlite';
import { canonicalStringify, sha256HexUtf8 } from '../core/canonical.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import { decodeJsonArtifact, PersistedDataError } from './persisted-json.ts';

// @lat: [[persistence-formats#Persistence formats#Grid snapshots]]
/** Persists grid records for one state snapshot. */
export function persistGridSnapshots(
  db: Database,
  runId: string,
  snapshotId: number,
  records: readonly GridSnapshotRecord[],
): void {
  const statement = db.prepare(
    'INSERT INTO grid_snapshot (snapshot_id, run_id, field_id, seed, record_json, record_hash) VALUES (?, ?, ?, ?, ?, ?)',
  );
  try {
    for (const { seed, record } of records) {
      const json = canonicalStringify(record);
      statement.run(
        snapshotId,
        runId,
        record.fieldId,
        seed,
        json,
        sha256HexUtf8(json),
      );
    }
  } finally {
    statement.finalize();
  }
}

/** Loads grid records attached to the newest snapshot. */
export function readLatestGridSnapshots(
  db: Database,
  runId: string,
): readonly GridSnapshotRecord[] {
  const latest = db.prepare(
    'SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
  );
  let snapshotId: number | null;
  try {
    const row = latest.get(runId) as { id: number } | null;
    snapshotId = row?.id ?? null;
  } finally {
    latest.finalize();
  }
  if (snapshotId === null) return [];
  const read = db.prepare(
    'SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? ORDER BY field_id',
  );
  let rows: { seed: string; record_json: string; record_hash: string }[];
  try {
    rows = read.all(snapshotId) as typeof rows;
  } finally {
    read.finalize();
  }
  return rows.map((row) => {
    const record = decodeJsonArtifact(
      row.record_json,
      'grid snapshot record',
    ) as GridSnapshotRecord['record'];
    if (sha256HexUtf8(canonicalStringify(record)) !== row.record_hash) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        'grid snapshot record hash does not match its stored digest',
      );
    }
    return { seed: row.seed, record };
  });
}
