/** Snapshot, watermark, ledger/event, and task/memory persistence helpers.
 *
 * Purpose: keep row storage mechanics out of the run-store facade while the
 * facade retains transaction boundaries and the public RunStore surface.
 *
 * Owner: persistence/snapshot-storage.ts.
 */
import type { Database } from 'bun:sqlite';
import {
  canonicalStringify,
  canonicalStringifyCached,
  sha256HexUtf8,
} from '../core/canonical.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import type { FarmState } from '../engine/state/types.ts';
import { persistGridSnapshots } from './grid-snapshots.ts';
import {
  decodeJsonArtifact,
  PersistedDataError,
  parsePersistedState,
} from './persisted-json.ts';

/** Loads schema version from the current state or persisted store. */
export function readSchemaVersion(db: Database): number {
  const statement = db.prepare('PRAGMA user_version');
  try {
    const row = statement.get() as { user_version: number };
    return row.user_version;
  } finally {
    statement.finalize();
  }
}

/** Drops snapshots older than the configured retention window. */
export function pruneSnapshots(
  db: Database,
  runId: string,
  retention: number,
): void {
  if (retention <= 0) return;
  const cutoff = db.prepare(
    'SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?',
  );
  let row: { id: number } | null;
  try {
    row = cutoff.get(runId, retention - 1) as { id: number } | null;
  } finally {
    cutoff.finalize();
  }
  if (row === null) return;
  const removeTasks = db.prepare(
    'DELETE FROM tasks WHERE snapshot_id IN (SELECT id FROM state_snapshot WHERE run_id = ? AND id < ?)',
  );
  const removeMemory = db.prepare(
    'DELETE FROM memory_snapshot WHERE snapshot_id IN (SELECT id FROM state_snapshot WHERE run_id = ? AND id < ?)',
  );
  const removeGrid = db.prepare(
    'DELETE FROM grid_snapshot WHERE run_id = ? AND snapshot_id < ?',
  );
  const removeSnapshots = db.prepare(
    'DELETE FROM state_snapshot WHERE run_id = ? AND id < ?',
  );
  try {
    removeTasks.run(runId, row.id);
    removeMemory.run(runId, row.id);
    removeGrid.run(runId, row.id);
    removeSnapshots.run(runId, row.id);
  } finally {
    removeGrid.finalize();
    removeTasks.finalize();
    removeMemory.finalize();
    removeSnapshots.finalize();
  }
}

/** Persists snapshot impl so it can be restored by a later operation. */
export function writeSnapshotImpl(
  db: Database,
  runId: string,
  state: FarmState,
  gridSnapshots?: readonly GridSnapshotRecord[],
): number {
  persistLedgerAndEvents(db, runId, state);
  // One serialization feeds both the stored JSON and its integrity hash
  // (canonicalHash = sha256 over the canonical string).
  const stateJson = canonicalStringifyCached(state);
  const stateHash = sha256HexUtf8(stateJson);
  const statement = db.prepare(
    'INSERT INTO state_snapshot (run_id, tick, state_json, state_hash, created_at, year_index, day, phase) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  let snapshotId: number;
  try {
    const result = statement.run(
      runId,
      state.clock.ticks,
      stateJson,
      stateHash,
      new Date().toISOString(),
      state.clock.yearIndex,
      state.clock.day,
      state.clock.phase,
    );
    snapshotId = Number(result.lastInsertRowid);
  } finally {
    statement.finalize();
  }
  persistTasksAndMemory(db, runId, snapshotId, state);
  if (gridSnapshots !== undefined && gridSnapshots.length > 0) {
    persistGridSnapshots(db, runId, snapshotId, gridSnapshots);
  }
  return snapshotId;
}

/** Writes ledger and events to durable storage as part of run completion. */
/** Reads the per-run append watermarks (records already persisted). */
export function readWatermarks(
  db: Database,
  runId: string,
): { readonly postingCount: number; readonly eventCount: number } {
  const statement = db.prepare(
    'SELECT posting_watermark, event_watermark FROM run_meta WHERE run_id = ?',
  );
  try {
    const row = statement.get(runId) as {
      posting_watermark: number;
      event_watermark: number;
    } | null;
    return {
      postingCount: row?.posting_watermark ?? 0,
      eventCount: row?.event_watermark ?? 0,
    };
  } finally {
    statement.finalize();
  }
}

/** Stores the new append watermarks after a commit. */
export function writeWatermarks(
  db: Database,
  runId: string,
  postingCount: number,
  eventCount: number,
): void {
  const statement = db.prepare(
    'UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?',
  );
  try {
    statement.run(postingCount, eventCount, runId);
  } finally {
    statement.finalize();
  }
}

export function persistLedgerAndEvents(
  db: Database,
  runId: string,
  state: FarmState,
): void {
  // Migration v3 backfills normalized rows before v5 adds the watermark
  // columns, so the legacy full scan runs until the schema reaches v5.
  const hasWatermarks = readSchemaVersion(db) >= 5;
  const watermarks = hasWatermarks
    ? readWatermarks(db, runId)
    : { postingCount: 0, eventCount: 0 };
  // A rollback can shrink the arrays below the stored watermark; rescan from
  // zero then (content-addressed inserts make re-persistence idempotent).
  const postingStart =
    state.ledger.postings.length < watermarks.postingCount
      ? 0
      : watermarks.postingCount;
  const eventStart =
    state.events.length < watermarks.eventCount ? 0 : watermarks.eventCount;
  const insertPosting = db.prepare(
    'INSERT INTO ledger (run_id, posting_id, tick, payload_json) VALUES (?, ?, ?, ?) ON CONFLICT (run_id, posting_id) DO NOTHING',
  );
  const readPosting = db.prepare(
    'SELECT payload_json FROM ledger WHERE run_id = ? AND posting_id = ?',
  );
  const insertEvent = db.prepare(
    'INSERT INTO events (run_id, event_id, start_tick, payload_json) VALUES (?, ?, ?, ?) ON CONFLICT (run_id, event_id) DO NOTHING',
  );
  const readEvent = db.prepare(
    'SELECT payload_json FROM events WHERE run_id = ? AND event_id = ?',
  );
  try {
    for (const posting of state.ledger.postings.slice(postingStart)) {
      const payload = canonicalStringify(posting);
      const result = insertPosting.run(
        runId,
        posting.id,
        posting.tick,
        payload,
      );
      if (result.changes === 0) {
        const existing = readPosting.get(runId, posting.id) as {
          payload_json: string;
        } | null;
        if (existing?.payload_json !== payload) {
          throw new Error(`ledger posting ${posting.id} changed after commit`);
        }
      }
    }
    for (const event of state.events.slice(eventStart)) {
      const payload = canonicalStringify(event);
      const result = insertEvent.run(runId, event.id, event.startTick, payload);
      if (result.changes === 0) {
        const existing = readEvent.get(runId, event.id) as {
          payload_json: string;
        } | null;
        if (existing?.payload_json !== payload) {
          throw new Error(`event ${event.id} changed after commit`);
        }
      }
    }
  } finally {
    insertPosting.finalize();
    readPosting.finalize();
    insertEvent.finalize();
    readEvent.finalize();
  }
  if (hasWatermarks) {
    writeWatermarks(
      db,
      runId,
      state.ledger.postings.length,
      state.events.length,
    );
  }
}

/**
 * Tasks and memory tables are the authoritative normalized read model for
 * queued work and memory, while `state_json` remains the replay frame. They
 * are intentionally written together so a replay and querying operator agree.
 */
export function persistTasksAndMemory(
  db: Database,
  runId: string,
  snapshotId: number,
  state: FarmState,
): void {
  const insertTask = db.prepare(
    'INSERT INTO tasks (snapshot_id, run_id, task_id, status, payload_json) VALUES (?, ?, ?, ?, ?)',
  );
  try {
    for (const task of state.workOrders) {
      insertTask.run(
        snapshotId,
        runId,
        task.id,
        task.status,
        canonicalStringify(task),
      );
    }
  } finally {
    insertTask.finalize();
  }

  const insertMemory = db.prepare(
    'INSERT INTO memory_snapshot (snapshot_id, run_id, memory_json) VALUES (?, ?, ?)',
  );
  try {
    insertMemory.run(
      snapshotId,
      runId,
      canonicalStringify(state.memory ?? { sections: {}, scratchpad: '' }),
    );
  } finally {
    insertMemory.finalize();
  }
}

/**
 * Parses one stored snapshot and verifies it against its stored hash.
 *
 * Recomputing the canonical hash is the tamper check: a modified `state_json`
 * cannot match the `state_hash` written at commit time. Legacy rows migrated
 * by v5 are backfilled, so a null hash here means a genuinely old store.
 */
export function parseSnapshotRow(row: {
  readonly state_json: string;
  readonly state_hash?: string | null;
}): { readonly state: FarmState; readonly stateHash: string } {
  const state = parsePersistedState(
    decodeJsonArtifact(row.state_json, 'state snapshot'),
  );
  const recomputed = sha256HexUtf8(canonicalStringifyCached(state));
  const stored = row.state_hash ?? null;
  if (stored !== null && stored !== recomputed) {
    throw new PersistedDataError(
      'STATE_HASH_MISMATCH',
      'snapshot state hash does not match its stored digest',
    );
  }
  return { state, stateHash: stored ?? recomputed };
}

/** Loads latest snapshot impl from the current state or persisted store. */
export function readLatestSnapshotImpl(
  db: Database,
  runId: string,
): FarmState | null {
  return readSnapshotImpl(db, runId, 'DESC');
}

/** Loads snapshot impl from the current state or persisted store. */
export function readSnapshotImpl(
  db: Database,
  runId: string,
  order: 'ASC' | 'DESC',
): FarmState | null {
  const statement = db.prepare(
    `SELECT state_json, state_hash FROM state_snapshot WHERE run_id = ? ORDER BY id ${order} LIMIT 1`,
  );
  let row: { state_json: string; state_hash: string | null } | null;
  try {
    row = statement.get(runId) as typeof row;
  } finally {
    statement.finalize();
  }
  if (row == null) {
    return null;
  }
  return parseSnapshotRow(row).state;
}
