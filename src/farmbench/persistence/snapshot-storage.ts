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
import { assertNoCatalogReferences } from '../engine/state/catalog-reference.ts';
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type { FarmState } from '../engine/state/types.ts';
import { persistGridSnapshots } from './grid-snapshots.ts';
import { latestSchemaVersion } from './migrations.ts';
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

/**
 * Defence-in-depth schema gate for snapshot row reads and writes: the store
 * facade already gates at open time, but these helpers can be reached with a
 * raw `Database`, so they re-check `PRAGMA user_version` themselves.
 */
function assertSchemaAtLatest(db: Database, operation: string): void {
  const version = readSchemaVersion(db);
  const latestVersion = latestSchemaVersion();
  if (version > latestVersion) {
    throw new RangeError(
      `run store schema ${version} is newer than supported schema ${latestVersion}`,
    );
  }
  if (version < latestVersion) {
    throw new RangeError(
      `run store schema ${version} must be migrated to ${latestVersion} before ${operation}`,
    );
  }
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
  catalog?: unknown,
): number {
  assertSchemaAtLatest(db, 'writing a snapshot');
  // Guard the serialization boundary itself: a caller that bypasses the
  // dispatcher must not persist a state that embeds catalog objects, because
  // canonical JSON would serialize the row and its digest would still verify.
  if (catalog !== undefined) {
    assertNoCatalogReferences(state, catalog);
  }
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
  // tick. The unique dedupe index turns the insert into a no-op conflict, and
  // the read-back reuses the existing row so neither snapshots nor derived
  // timeline ids are duplicated.
  const statement = db.prepare(
    `INSERT INTO state_snapshot
       (run_id, tick, state_json, state_hash, created_at, year_index, day, phase)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (run_id, tick, state_hash) DO NOTHING`,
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
    if (result.changes === 0) {
      const existing = statementsFor(db)
        .get(
          'SELECT id FROM state_snapshot WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1',
        )
        .get(runId, state.clock.ticks, stateHash) as { id: number } | null;
      if (existing === null) {
        throw new Error(
          `snapshot tick ${state.clock.ticks} conflicted with no stored row`,
        );
      }
      return existing.id;
    }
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

/** Reads the per-run append watermarks (records already persisted).
 *
 * @deprecated Prefer {@link readWatermarksOrNull}: this helper conflates a
 * missing `run_meta` row with a real zero cursor. Callers that display a
 * cursor to an agent must use the null-preserving form.
 */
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
  const result = statementsFor(db)
    .get(
      'UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?',
    )
    .run(postingCount, eventCount, runId);
  // A missing run_meta row must fail loudly: silently leaving watermarks
  // unwritten would make the next commit rescan and drift from the cursor.
  if (result.changes !== 1) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `run ${runId} has no run_meta row to update append watermarks`,
    );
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
    ? (readWatermarksOrNull(db, runId) ?? { postingCount: 0, eventCount: 0 })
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
  // With row hashes in force, each posting below the watermark was committed
  // in an earlier snapshot. Re-verify that prefix against the stored rows: an
  // in-place edit to an already-committed posting would otherwise never be
  // inspected by the suffix-only append loop and would slip into the next
  // snapshot while the normalized row kept its original content.
  if (hasRowHashes && postingStart > 0) {
    for (const posting of state.ledger.postings.slice(0, postingStart)) {
      const payload = canonicalStringify(posting);
      const payloadHash = sha256HexUtf8(payload);
      const existing = readPosting.get(runId, posting.id) as {
        payload_json: string;
        row_hash: string | null;
      } | null;
      if (
        existing === null ||
        existing.payload_json !== payload ||
        existing.row_hash !== payloadHash
      ) {
        throw new PersistedDataError(
          'ROW_HASH_MISMATCH',
          `ledger posting ${posting.id} differs from its committed row`,
        );
      }
    }
  }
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
  if (hasRowHashes && eventStart > 0) {
    for (const event of state.events.slice(0, eventStart)) {
      const payload = canonicalStringify(event);
      const payloadHash = sha256HexUtf8(payload);
      const existing = readEvent.get(runId, event.id) as {
        payload_json: string;
        row_hash: string | null;
      } | null;
      if (
        existing === null ||
        existing.payload_json !== payload ||
        existing.row_hash !== payloadHash
      ) {
        throw new PersistedDataError(
          'ROW_HASH_MISMATCH',
          `event ${event.id} differs from its committed row`,
        );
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

/** Verifies one stored ledger/event payload against its stored digest.
 *
 * Shared by runtime reads and the agent-facing integrity read so both apply
 * the exact same digest rule.
 */
export function verifyHashedRowPayload(
  payloadJson: string,
  rowHash: string | null | undefined,
  label: string,
): unknown {
  const decoded = decodeJsonArtifact(payloadJson, label);
  const stored = rowHash ?? null;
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
  return verifyHashedRowPayload(row.payload_json, row.row_hash, label);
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

/** One normalized ledger/event row as stored for snapshot reconciliation. */
export interface NormalizedRowFingerprint {
  readonly payloadJson: string;
  readonly rowHash: string | null;
}

/** Normalized ledger/event rows for a run keyed by committed record id. */
export interface NormalizedRowIndex {
  readonly postings: ReadonlyMap<string, NormalizedRowFingerprint>;
  readonly events: ReadonlyMap<string, NormalizedRowFingerprint>;
}

/** Loads the normalized ledger/event rows once for snapshot reconciliation. */
export function readNormalizedRowIndex(
  db: Database,
  runId: string,
): NormalizedRowIndex {
  const hasRowHashes = readSchemaVersion(db) >= 10;
  const postingRows = statementsFor(db)
    .get(
      hasRowHashes
        ? 'SELECT posting_id, payload_json, row_hash FROM ledger WHERE run_id = ?'
        : 'SELECT posting_id, payload_json, NULL AS row_hash FROM ledger WHERE run_id = ?',
    )
    .all(runId) as {
    posting_id: string;
    payload_json: string;
    row_hash: string | null;
  }[];
  const eventRows = statementsFor(db)
    .get(
      hasRowHashes
        ? 'SELECT event_id, payload_json, row_hash FROM events WHERE run_id = ?'
        : 'SELECT event_id, payload_json, NULL AS row_hash FROM events WHERE run_id = ?',
    )
    .all(runId) as {
    event_id: string;
    payload_json: string;
    row_hash: string | null;
  }[];
  return {
    postings: new Map(
      postingRows.map((row) => [
        row.posting_id,
        { payloadJson: row.payload_json, rowHash: row.row_hash },
      ]),
    ),
    events: new Map(
      eventRows.map((row) => [
        row.event_id,
        { payloadJson: row.payload_json, rowHash: row.row_hash },
      ]),
    ),
  };
}

/**
 * Rejects a snapshot whose embedded ledger/event rows disagree with storage.
 *
 * The snapshot hash proves the frame was not edited, and the row hashes prove
 * each normalized row was not edited, but only this cross-check proves the two
 * views of one commit agree. Without it a frame carrying an amended posting
 * could read clean while the normalized ledger kept the original content.
 */
export function assertSnapshotMatchesNormalizedRows(
  index: NormalizedRowIndex,
  state: FarmState,
): void {
  for (const posting of state.ledger.postings) {
    const row = index.postings.get(posting.id);
    const payload = canonicalStringify(posting);
    if (row === undefined) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `snapshot ledger posting ${posting.id} has no committed row`,
      );
    }
    if (row.payloadJson !== payload) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `snapshot ledger posting ${posting.id} disagrees with its committed row`,
      );
    }
    if (row.rowHash !== null && row.rowHash !== sha256HexUtf8(payload)) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `ledger posting ${posting.id} payload does not match its stored digest`,
      );
    }
  }
  for (const event of state.events) {
    const row = index.events.get(event.id);
    const payload = canonicalStringify(event);
    if (row === undefined) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `snapshot event ${event.id} has no committed row`,
      );
    }
    if (row.payloadJson !== payload) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `snapshot event ${event.id} disagrees with its committed row`,
      );
    }
    if (row.rowHash !== null && row.rowHash !== sha256HexUtf8(payload)) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `event ${event.id} payload does not match its stored digest`,
      );
    }
  }
}

/** Verifies that one snapshot state agrees with the normalized rows. */
export function verifySnapshotMatchesLedger(
  db: Database,
  runId: string,
  state: FarmState,
): void {
  assertSnapshotMatchesNormalizedRows(readNormalizedRowIndex(db, runId), state);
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
  assertSchemaAtLatest(db, 'reading a snapshot');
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
  const parsed = parseSnapshotRow(row);
  // Reconcile the frame against the normalized ledger/event rows so a snapshot
  // that disagrees with the committed rows can never be restored silently.
  verifySnapshotMatchesLedger(db, runId, parsed.state);
  return parsed.state;
}
