/** Snapshot, watermark, ledger/event, and task/memory persistence helpers.
 *
 * Purpose: keep row storage mechanics out of the run-store facade while the
 * facade retains transaction boundaries and the public RunStore surface.
 *
 * Owner: persistence/snapshot-storage.ts.
 */
import type { Database } from 'bun:sqlite';
import { canonicalStringify, sha256HexUtf8 } from '../core/canonical.ts';
import { errorMessage } from '../core/errors.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type { FarmState } from '../engine/state/types.ts';
import { persistGridSnapshots } from './grid-snapshots.ts';
import {
  decodeJsonArtifact,
  PersistedDataError,
  parsePersistedState,
} from './persisted-json.ts';
import { statementsFor } from './statement-cache.ts';

/** Loads schema version from the current state or persisted store. */
export function readSchemaVersion(db: Database): number {
  const statement = statementsFor(db).get('PRAGMA user_version');
  const row = statement.get() as { user_version: number };
  return row.user_version;
}

/** Drops snapshots older than the configured retention window. */
export function pruneSnapshots(
  db: Database,
  runId: string,
  retention: number,
): void {
  if (retention <= 0) return;
  const statements = statementsFor(db);
  const cutoff = statements.get(
    'SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?',
  );
  const row = cutoff.get(runId, retention - 1) as { id: number } | null;
  if (row === null) return;
  statements
    .get(
      'DELETE FROM tasks WHERE snapshot_id IN (SELECT id FROM state_snapshot WHERE run_id = ? AND id < ?)',
    )
    .run(runId, row.id);
  statements
    .get(
      'DELETE FROM memory_snapshot WHERE snapshot_id IN (SELECT id FROM state_snapshot WHERE run_id = ? AND id < ?)',
    )
    .run(runId, row.id);
  statements
    .get('DELETE FROM grid_snapshot WHERE run_id = ? AND snapshot_id < ?')
    .run(runId, row.id);
  statements
    .get('DELETE FROM state_snapshot WHERE run_id = ? AND id < ?')
    .run(runId, row.id);
}

/** Persists snapshot impl so it can be restored by a later operation. */
// @lat: [[persistence-formats#Persistence formats#Snapshot storage module]]
export function writeSnapshotImpl(
  db: Database,
  runId: string,
  state: FarmState,
  gridSnapshots?: readonly GridSnapshotRecord[],
): number {
  persistLedgerAndEvents(db, runId, state);
  // One serialization feeds both the stored JSON and its integrity hash. The
  // stored digest is the RAW sha256 of the canonical string, distinct from the
  // domain-prefixed `canonicalHash` used by run/attempt manifests; the two
  // families are exposed together by `validity/state-identity.ts`. Serialize
  // without the identity cache so an in-place mutation can never yield a
  // stale digest.
  const stateJson = canonicalStringify(state);
  const stateHash = sha256HexUtf8(stateJson);
  // Reflection resolution and retries can re-commit the same state at the same
  // tick. Reuse the existing row so neither snapshots nor derived timeline ids
  // are duplicated.
  const existing = statementsFor(db)
    .get(
      'SELECT id FROM state_snapshot WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1',
    )
    .get(runId, state.clock.ticks, stateHash) as { id: number } | null;
  if (existing !== null) return existing.id;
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
  return readWatermarksOrNull(db, runId) ?? { postingCount: 0, eventCount: 0 };
}

/**
 * Reads append watermarks, or null when the run has no metadata row. Callers
 * that display a cursor must use this form: zero is a real watermark, absence
 * is "this store cannot publish a cursor yet".
 */
export function readWatermarksOrNull(
  db: Database,
  runId: string,
): { readonly postingCount: number; readonly eventCount: number } | null {
  const statement = statementsFor(db).get(
    'SELECT posting_watermark, event_watermark FROM run_meta WHERE run_id = ?',
  );
  const row = statement.get(runId) as {
    posting_watermark: number;
    event_watermark: number;
  } | null;
  return row === null
    ? null
    : {
        postingCount: row.posting_watermark,
        eventCount: row.event_watermark,
      };
}

/** Stores the new append watermarks after a commit. */
export function writeWatermarks(
  db: Database,
  runId: string,
  postingCount: number,
  eventCount: number,
): void {
  statementsFor(db)
    .get(
      'UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?',
    )
    .run(postingCount, eventCount, runId);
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
  const statements = statementsFor(db);
  // Migration v3 backfills normalized rows before v10 introduces row hashes.
  const hasRowHashes = readSchemaVersion(db) >= 10;
  const insertPosting = statements.get(
    hasRowHashes
      ? 'INSERT INTO ledger (run_id, posting_id, tick, payload_json, row_hash) VALUES (?, ?, ?, ?, ?) ON CONFLICT (run_id, posting_id) DO NOTHING'
      : 'INSERT INTO ledger (run_id, posting_id, tick, payload_json) VALUES (?, ?, ?, ?) ON CONFLICT (run_id, posting_id) DO NOTHING',
  );
  const readPosting = statements.get(
    hasRowHashes
      ? 'SELECT payload_json, row_hash FROM ledger WHERE run_id = ? AND posting_id = ?'
      : 'SELECT payload_json, NULL AS row_hash FROM ledger WHERE run_id = ? AND posting_id = ?',
  );
  const insertEvent = statements.get(
    hasRowHashes
      ? 'INSERT INTO events (run_id, event_id, start_tick, payload_json, row_hash) VALUES (?, ?, ?, ?, ?) ON CONFLICT (run_id, event_id) DO NOTHING'
      : 'INSERT INTO events (run_id, event_id, start_tick, payload_json) VALUES (?, ?, ?, ?) ON CONFLICT (run_id, event_id) DO NOTHING',
  );
  const readEvent = statements.get(
    hasRowHashes
      ? 'SELECT payload_json, row_hash FROM events WHERE run_id = ? AND event_id = ?'
      : 'SELECT payload_json, NULL AS row_hash FROM events WHERE run_id = ? AND event_id = ?',
  );
  for (const posting of state.ledger.postings.slice(postingStart)) {
    const payload = canonicalStringify(posting);
    const payloadHash = sha256HexUtf8(payload);
    const result = hasRowHashes
      ? insertPosting.run(runId, posting.id, posting.tick, payload, payloadHash)
      : insertPosting.run(runId, posting.id, posting.tick, payload);
    if (result.changes === 0) {
      const existing = readPosting.get(runId, posting.id) as {
        payload_json: string;
        row_hash: string | null;
      } | null;
      if (
        existing?.payload_json !== payload ||
        (existing.row_hash !== null && existing.row_hash !== payloadHash)
      ) {
        throw new Error(`ledger posting ${posting.id} changed after commit`);
      }
    }
  }
  for (const event of state.events.slice(eventStart)) {
    const payload = canonicalStringify(event);
    const payloadHash = sha256HexUtf8(payload);
    const result = hasRowHashes
      ? insertEvent.run(runId, event.id, event.startTick, payload, payloadHash)
      : insertEvent.run(runId, event.id, event.startTick, payload);
    if (result.changes === 0) {
      const existing = readEvent.get(runId, event.id) as {
        payload_json: string;
        row_hash: string | null;
      } | null;
      if (
        existing?.payload_json !== payload ||
        (existing.row_hash !== null && existing.row_hash !== payloadHash)
      ) {
        throw new Error(`event ${event.id} changed after commit`);
      }
    }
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

/** Decodes and verifies one ledger/event row against its stored digest.
 *
 * Migration v10 backfills every pre-existing row, so a NULL digest here means
 * the row lost its hash after migration: treat it as a mismatch, not as
 * unverified legacy data.
 */
function parseHashedRow(
  row: { readonly payload_json: string; readonly row_hash?: string | null },
  label: string,
): unknown {
  const decoded = decodeJsonArtifact(row.payload_json, label);
  const stored = row.row_hash ?? null;
  if (stored === null) {
    throw new PersistedDataError(
      'ROW_HASH_MISMATCH',
      `${label} has no stored digest`,
    );
  }
  const recomputed = sha256HexUtf8(canonicalStringify(decoded));
  if (stored !== recomputed) {
    throw new PersistedDataError(
      'ROW_HASH_MISMATCH',
      `${label} payload does not match its stored digest`,
    );
  }
  return decoded;
}

/** Verifies one stored ledger posting at read time. */
function parseLedgerRow(row: {
  readonly payload_json: string;
  readonly row_hash?: string | null;
}): unknown {
  return parseHashedRow(row, 'ledger posting');
}

/** Verifies one stored event row at read time. */
function parseEventRow(row: {
  readonly payload_json: string;
  readonly row_hash?: string | null;
}): unknown {
  return parseHashedRow(row, 'event');
}

/** Reads all ledger postings for a run, verifying every per-row digest. */
export function readLedgerRows(db: Database, runId: string): unknown[] {
  const rows = statementsFor(db)
    .get(
      'SELECT payload_json, row_hash FROM ledger WHERE run_id = ? ORDER BY tick, posting_id',
    )
    .all(runId) as { payload_json: string; row_hash: string | null }[];
  return rows.map((row) => parseLedgerRow(row));
}

/** Reads all normalized events for a run, verifying every per-row digest. */
export function readEventRows(db: Database, runId: string): unknown[] {
  const rows = statementsFor(db)
    .get(
      'SELECT payload_json, row_hash FROM events WHERE run_id = ? ORDER BY start_tick, event_id',
    )
    .all(runId) as { payload_json: string; row_hash: string | null }[];
  return rows.map((row) => parseEventRow(row));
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
  const statements = statementsFor(db);
  const insertTask = statements.get(
    'INSERT INTO tasks (snapshot_id, run_id, task_id, status, payload_json) VALUES (?, ?, ?, ?, ?)',
  );
  for (const task of state.workOrders) {
    insertTask.run(
      snapshotId,
      runId,
      task.id,
      task.status,
      canonicalStringify(task),
    );
  }

  const insertMemory = statements.get(
    'INSERT INTO memory_snapshot (snapshot_id, run_id, memory_json) VALUES (?, ?, ?)',
  );
  insertMemory.run(
    snapshotId,
    runId,
    canonicalStringify(state.memory ?? { sections: {}, scratchpad: '' }),
  );
}

/**
 * Parses one stored snapshot and verifies it against its stored hash.
 *
 * Recomputing the canonical hash is the tamper check: a modified `state_json`
 * cannot match the `state_hash` written at commit time. The v5/v10 migrations
 * backfill every row, so a null hash is not an acceptable legacy state — it is
 * rejected rather than silently replaced with the recomputed digest.
 */
export function parseSnapshotRow(row: {
  readonly state_json: string;
  readonly state_hash?: string | null;
}): { readonly state: FarmState; readonly stateHash: string } {
  const state = parsePersistedState(
    decodeJsonArtifact(row.state_json, 'state snapshot'),
  );
  const recomputed = sha256HexUtf8(canonicalStringify(state));
  const stored = row.state_hash ?? null;
  if (stored === null) {
    throw new PersistedDataError(
      'STATE_HASH_MISMATCH',
      'snapshot state hash is missing',
    );
  }
  if (stored !== recomputed) {
    throw new PersistedDataError(
      'STATE_HASH_MISMATCH',
      'snapshot state hash does not match its stored digest',
    );
  }
  try {
    assertStateInvariants(state);
  } catch (error) {
    if (error instanceof PersistedDataError) throw error;
    throw new PersistedDataError('INVALID_PERSISTED_DATA', errorMessage(error));
  }
  return { state, stateHash: stored };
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
  const statement = statementsFor(db).get(
    `SELECT state_json, state_hash FROM state_snapshot WHERE run_id = ? ORDER BY id ${order} LIMIT 1`,
  );
  const row = statement.get(runId) as {
    state_json: string;
    state_hash: string | null;
  } | null;
  if (row == null) {
    return null;
  }
  return parseSnapshotRow(row).state;
}
