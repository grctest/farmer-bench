/**
 * Forward schema migrations for the SQLite run store. Order is the schema
 * version: never reorder existing entries, and keep the latest version aligned
 * with `assertCurrentSchema` and the store tests.
 */

// @lat: [[persistence-formats#Persistence formats#Migrations module]]
export const MIGRATIONS = [
  {
    version: 1,
    sql: `
CREATE TABLE IF NOT EXISTS run_meta (
 run_id TEXT PRIMARY KEY,
 seed TEXT NOT NULL,
 catalog_hash TEXT NOT NULL,
 created_at TEXT NOT NULL,
 status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS state_snapshot (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id TEXT NOT NULL,
 tick INTEGER NOT NULL,
 state_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS ledger (
 run_id TEXT NOT NULL,
 posting_id TEXT NOT NULL,
 tick INTEGER NOT NULL,
 payload_json TEXT NOT NULL,
 PRIMARY KEY (run_id, posting_id),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS events (
 run_id TEXT NOT NULL,
 event_id TEXT NOT NULL,
 start_tick INTEGER NOT NULL,
 payload_json TEXT NOT NULL,
 PRIMARY KEY (run_id, event_id),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS tasks (
 snapshot_id INTEGER NOT NULL,
 run_id TEXT NOT NULL,
 task_id TEXT NOT NULL,
 status TEXT NOT NULL,
 payload_json TEXT NOT NULL,
 PRIMARY KEY (snapshot_id, task_id),
 FOREIGN KEY (snapshot_id) REFERENCES state_snapshot(id),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS memory_snapshot (
 snapshot_id INTEGER PRIMARY KEY,
 run_id TEXT NOT NULL,
 memory_json TEXT NOT NULL,
 FOREIGN KEY (snapshot_id) REFERENCES state_snapshot(id),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS day_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id TEXT NOT NULL,
 day INTEGER NOT NULL,
 phase TEXT NOT NULL,
 tick INTEGER NOT NULL,
 payload_json TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE TABLE IF NOT EXISTS inference_request (
 request_id TEXT PRIMARY KEY,
 run_id TEXT NOT NULL,
 started_at TEXT NOT NULL,
 completed_at TEXT,
 status TEXT NOT NULL CHECK (status IN ('started', 'completed', 'failed')),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
`,
  },
  {
    version: 2,
    sql: `
CREATE TABLE IF NOT EXISTS run_score (
 run_id TEXT PRIMARY KEY,
 outcome TEXT NOT NULL,
 score_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
`,
  },
  { version: 3, sql: '' },
  {
    version: 4,
    sql: `
CREATE TABLE IF NOT EXISTS transcript_entry (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id TEXT NOT NULL,
 tick INTEGER NOT NULL,
 phase TEXT NOT NULL,
 round INTEGER NOT NULL,
 tool_calls_json TEXT NOT NULL,
 error_code TEXT,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE INDEX IF NOT EXISTS idx_transcript_entry_run_id
 ON transcript_entry (run_id, id);
`,
  },
  {
    // Stored state hashes make reads tamper-evident; per-run watermarks make
    // phase commits append only records newer than the last commit.
    version: 5,
    sql: `
ALTER TABLE state_snapshot ADD COLUMN state_hash TEXT;
ALTER TABLE run_meta ADD COLUMN posting_watermark INTEGER NOT NULL DEFAULT 0;
ALTER TABLE run_meta ADD COLUMN event_watermark INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_state_snapshot_run
 ON state_snapshot (run_id, id);
`,
  },
  {
    version: 6,
    sql: `
CREATE TABLE IF NOT EXISTS provider_turn (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id TEXT NOT NULL,
 request_id TEXT NOT NULL,
 payload_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE INDEX IF NOT EXISTS idx_provider_turn_run
 ON provider_turn (run_id, id);
`,
  },
  {
    // PF-05: metadata-only snapshot listing never selects state_json.
    version: 7,
    sql: `
ALTER TABLE state_snapshot ADD COLUMN year_index INTEGER;
ALTER TABLE state_snapshot ADD COLUMN day INTEGER;
ALTER TABLE state_snapshot ADD COLUMN phase TEXT;
UPDATE state_snapshot SET
 year_index = json_extract(state_json, '$.clock.yearIndex'),
 day = json_extract(state_json, '$.clock.day'),
 phase = json_extract(state_json, '$.clock.phase');
CREATE INDEX IF NOT EXISTS idx_state_snapshot_clock
 ON state_snapshot (run_id, year_index, day, phase);
`,
  },
  {
    // Immutable opening state: snapshot retention may prune the original
    // state_snapshot row, but scoring must never fall back to a later state.
    version: 8,
    sql: `
CREATE TABLE IF NOT EXISTS run_opening (
 run_id TEXT PRIMARY KEY,
 state_json TEXT NOT NULL,
 state_hash TEXT NOT NULL,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
`,
  },
  {
    // Grid truth lives outside FarmState; bind each field snapshot to the
    // phase snapshot so realism replay can restore its rasters.
    version: 9,
    sql: `
CREATE TABLE IF NOT EXISTS grid_snapshot (
 snapshot_id INTEGER NOT NULL,
 run_id TEXT NOT NULL,
 field_id TEXT NOT NULL,
 seed TEXT NOT NULL,
 record_json TEXT NOT NULL,
 record_hash TEXT NOT NULL,
 PRIMARY KEY (snapshot_id, field_id),
 FOREIGN KEY (snapshot_id) REFERENCES state_snapshot(id),
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE INDEX IF NOT EXISTS idx_grid_snapshot_run
 ON grid_snapshot (run_id, snapshot_id);
CREATE INDEX IF NOT EXISTS idx_day_log_run
 ON day_log (run_id, id);
`,
  },
  {
    // PF-P0: per-row digests make ledger/event evidence tamper-evident, and
    // dedup indexes keep retries from minting duplicate snapshots/timeline ids.
    // Rows written before v10 are digested by backfillRowHashes in run-store.ts
    // inside this same transaction, so a NULL digest afterwards means tampering.
    version: 10,
    sql: `
ALTER TABLE ledger ADD COLUMN row_hash TEXT;
ALTER TABLE events ADD COLUMN row_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_state_snapshot_dedup
  ON state_snapshot (run_id, tick, state_hash);
CREATE INDEX IF NOT EXISTS idx_day_log_dedup
  ON day_log (run_id, tick, phase, payload_json);
 `,
  },
  {
    // Decision-trace state deltas: the bounded before/after readings a call
    // moved, so the trace panel can show what changed rather than the tool name.
    version: 11,
    sql: `
ALTER TABLE transcript_entry ADD COLUMN deltas_json TEXT;
`,
  },
  {
    // Write-ahead phase journal: a pass is recorded before the engine mutates
    // state and settled by the commit that persists it, so a crash between the
    // two leaves an explicit `started` marker instead of silent loss. Snapshot
    // dedupe becomes a unique index so retries rely on INSERT ... ON CONFLICT
    // rather than a SELECT-then-INSERT race.
    version: 12,
    sql: `
CREATE TABLE IF NOT EXISTS phase_journal (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id TEXT NOT NULL,
 tick INTEGER NOT NULL,
 phase TEXT NOT NULL,
 state TEXT NOT NULL CHECK (state IN ('started', 'committed')),
 payload_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
CREATE INDEX IF NOT EXISTS idx_phase_journal_run
 ON phase_journal (run_id, tick);
CREATE UNIQUE INDEX IF NOT EXISTS idx_phase_journal_dedupe
 ON phase_journal (run_id, tick, phase);
DROP INDEX IF EXISTS idx_state_snapshot_dedup;
CREATE UNIQUE INDEX idx_state_snapshot_dedup
 ON state_snapshot (run_id, tick, state_hash);
`,
  },
  {
    // Bounded tool reads: the digest, original byte size and cap travel with
    // the transcript row so a truncated result stays auditable after the
    // session, without persisting the raw payload.
    version: 13,
    sql: `
ALTER TABLE transcript_entry ADD COLUMN result_json TEXT;
`,
  },
] as const;

/** Latest supported schema version: the version of the last migration entry. */
export function latestSchemaVersion(
  migrations: readonly { readonly version: number }[] = MIGRATIONS,
): number {
  return migrations[migrations.length - 1]?.version ?? 0;
}

/** Asserts the migration list is contiguous and ordered: version === index + 1.
 *
 * The array index is the schema version recorded in `PRAGMA user_version`, so a
 * duplicated, skipped or reordered entry would silently mis-gate the
 * version-dependent readers. Called at module load and again inside migrate.
 */
export function assertMigrationSequence(
  migrations: readonly { readonly version: number }[] = MIGRATIONS,
): void {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new RangeError(
        `migration at index ${index} declares version ${migration.version}; expected ${index + 1}`,
      );
    }
  });
}

assertMigrationSequence();
