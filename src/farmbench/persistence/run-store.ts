/** Persists farm state and run history in SQLite, including forward schema migrations. */
import { Database } from 'bun:sqlite';
import {
  canonicalStringify,
  canonicalStringifyCached,
  sha256HexUtf8,
} from '../core/canonical.ts';
import {
  type FarmOutcome,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  persistGridSnapshots,
  readLatestGridSnapshots,
} from './grid-snapshots.ts';
import {
  decodeJsonArtifact,
  PersistedDataError,
  parsePersistedScore,
  parsePersistedState,
  parsePersistedToolCalls,
} from './persisted-json.ts';

/** Structured run meta exchanged between run store callers. */
export interface RunMeta {
  readonly runId: string;
  readonly seed: string;
  readonly catalogHash: string;
  readonly createdAt: string;
  readonly status: 'running' | 'completed' | 'failed';
}

/** Structured inference request exchanged between run store callers. */
export interface InferenceRequest {
  readonly runId: string;
  readonly requestId: string;
  readonly startedAt: string;
  readonly completedAt: string | null;
  readonly status: 'started' | 'completed' | 'failed';
}

/** Transcript slice persisted atomically with a phase commit.
 *
 * Structural (not imported from engine/observe.ts) so persistence stays below
 * the engine in the dependency graph; TranscriptObservation is assignable.
 */
export interface PersistedTranscriptEntry {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
}

// @lat: [[design-decisions#Design decisions#Resource discipline]]
/** Maximum provider-turn rows retained per run (oldest are dropped first). */
export const PROVIDER_TURN_RETENTION = 5_000;

// @lat: [[persistence#Persistence#Run store]]
// @lat: [[provenance-integrity#Provenance and integrity#Snapshot integrity]]
/** Structured run store exchanged between run store callers. */
export interface RunStore {
  readonly db: Database;
  createRun(meta: RunMeta, state: FarmState): void;
  listRunIds(): string[];
  readRun(runId: string): { meta: RunMeta; state: FarmState } | null;
  scoreRunAtStop(runId: string, outcome?: FarmOutcome): FarmScoreBreakdown;
  readRunScore(runId: string): FarmScoreBreakdown | null;
  /** Reads the immutable opening state written when the run was created. */
  readOpeningState(runId: string): FarmState | null;
  commitPhase(
    runId: string,
    day: number,
    phase: string,
    tick: number,
    payload: unknown,
    state: FarmState,
    transcriptSlice?: readonly PersistedTranscriptEntry[],
    gridSnapshots?: () => readonly GridSnapshotRecord[],
  ): void;
  /** Appends transcript entries outside a phase commit (recovery paths only). */
  appendTranscriptEntries(
    runId: string,
    entries: readonly PersistedTranscriptEntry[],
  ): void;
  /** Lists persisted transcript entries in commit order with their row order. */
  listTranscriptEntries(runId: string): {
    readonly seq: number;
    readonly tick: number;
    readonly phase: string;
    readonly round: number;
    readonly toolCalls: readonly string[];
    readonly errorCode: string | null;
  }[];
  /** Captures day-log/snapshot/transcript watermarks for a later truncateRunAfter. */
  checkpointRun(runId: string): {
    readonly dayLogId: number;
    readonly snapshotId: number;
    readonly transcriptId: number;
  };
  /** Removes day-logs/snapshots (and their task/memory/transcript rows) past a checkpoint.
   *
   * Ledger/event rows are content-addressed (posting/event id with
   * DO-NOTHING on conflict plus a payload-equality guard) and intentionally
   * retained: re-committed runs converge instead of duplicating.
   */
  truncateRunAfter(
    runId: string,
    checkpoint: {
      readonly dayLogId: number;
      readonly snapshotId: number;
      readonly transcriptId: number;
    },
  ): void;
  writeSnapshot(
    runId: string,
    state: FarmState,
    gridSnapshots?: readonly GridSnapshotRecord[],
  ): void;
  readLatestSnapshot(runId: string): FarmState | null;
  /** Grid records stored with the newest state snapshot. */
  readLatestGridSnapshots(runId: string): readonly GridSnapshotRecord[];
  readSnapshotStates(
    runId: string,
    options?: { readonly offset?: number; readonly limit?: number },
  ): {
    tick: number;
    clock: FarmState['clock'];
    stateHash: string;
    state: FarmState;
  }[];
  listSnapshots(
    runId: string,
    options?: { readonly offset?: number; readonly limit?: number },
  ): {
    tick: number;
    clock: FarmState['clock'];
    stateHash: string;
  }[];
  appendDayLog(
    runId: string,
    day: number,
    phase: string,
    tick: number,
    payload: unknown,
  ): void;
  beginInferenceRequest(
    runId: string,
    requestId: string,
    startedAt: string,
  ): void;
  finishInferenceRequest(
    runId: string,
    requestId: string,
    completedAt: string,
    status: 'completed' | 'failed',
  ): void;
  /** Persists one provider turn payload (transcript evidence). */
  recordProviderTurn(runId: string, turn: unknown): void;
  /** Persists a bounded batch of provider turns in one transaction. */
  recordProviderTurns(runId: string, turns: readonly unknown[]): void;
  listIncompleteInferenceRequests(runId: string): InferenceRequest[];
  listInferenceRequests(runId: string): InferenceRequest[];
  /** Lists persisted provider-turn evidence in commit order. */
  listProviderTurns(runId: string): readonly unknown[];
  listDayLogs(runId: string): {
    day: number;
    phase: string;
    tick: number;
    payload: string;
    /** Commit order of the day-log row. */
    seq: number;
  }[];
  close(): void;
}

/** Named run store reader variant used across run store. */
export type RunStoreReader = Pick<
  RunStore,
  | 'db'
  | 'listRunIds'
  | 'readRun'
  | 'readRunScore'
  | 'readOpeningState'
  | 'readLatestSnapshot'
  | 'readLatestGridSnapshots'
  | 'readSnapshotStates'
  | 'listSnapshots'
  | 'listIncompleteInferenceRequests'
  | 'listInferenceRequests'
  | 'listProviderTurns'
  | 'listDayLogs'
  | 'listTranscriptEntries'
  | 'close'
>;

const MIGRATIONS = [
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
] as const;

/** Opens (or creates) a SQLite run store, optionally enforcing read-only access. */
/** Snapshot cadence: every phase (legacy) or night checkpoints only. */
export type SnapshotMode = 'phase' | 'nightly';

/** Structured run store options exchanged between run store callers. */
export interface RunStoreOptions {
  readonly readonly?: boolean;
  readonly snapshotMode?: SnapshotMode;
  /** Keep at most this many newest snapshots per run (0 disables pruning). */
  readonly snapshotRetention?: number;
}

// @lat: [[architecture#Architecture#Run lifecycle]]
// @lat: [[navigation#Navigation guide#Persistence and providers]]
export function openRunStore(path: string): RunStore;
/** Opens run store and prepares it for the requested access mode. */
export function openRunStore(
  path: string,
  options: {
    readonly: true;
    readonly snapshotMode?: SnapshotMode;
    readonly snapshotRetention?: number;
  },
): RunStoreReader;
/** Opens run store and prepares it for the requested access mode. */
export function openRunStore(
  path: string,
  options: {
    readonly?: false;
    readonly snapshotMode?: SnapshotMode;
    readonly snapshotRetention?: number;
  },
): RunStore;
/** Opens run store and prepares it for the requested access mode. */
export function openRunStore(
  path: string,
  options: RunStoreOptions = {},
): RunStore | RunStoreReader {
  const readonly = options.readonly === true;
  const snapshotMode = options.snapshotMode ?? 'phase';
  const snapshotRetention = Math.max(0, options.snapshotRetention ?? 0);
  const db = new Database(
    path,
    readonly ? { readonly: true } : { create: true },
  );
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA busy_timeout = 5000;');
    if (readonly) {
      assertCurrentSchema(db);
    } else {
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA synchronous = FULL;');
      migrate(db);
    }
  } catch (error) {
    try {
      db.close();
    } catch (closeError) {
      throw new AggregateError(
        [error, closeError],
        'Could not open or close the run store',
      );
    }
    throw error;
  }

  return {
    db,
    /** Atomically creates run metadata and its initial state snapshot. */
    createRun(meta, state) {
      db.transaction(() => {
        const insertMeta = db.prepare(
          'INSERT INTO run_meta (run_id, seed, catalog_hash, created_at, status) VALUES (?, ?, ?, ?, ?)',
        );
        try {
          insertMeta.run(
            meta.runId,
            meta.seed,
            meta.catalogHash,
            meta.createdAt,
            meta.status,
          );
        } finally {
          insertMeta.finalize();
        }
        writeOpeningImpl(db, meta.runId, state);
        writeSnapshotImpl(db, meta.runId, state);
      })();
    },
    /** Lists persisted run IDs in lexical order. */
    listRunIds() {
      const statement = db.prepare(
        'SELECT run_id FROM run_meta ORDER BY run_id',
      );
      let rows: { run_id: string }[];
      try {
        rows = statement.all() as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => row.run_id);
    },
    /** Loads run metadata and its latest snapshot, or returns null if either is missing. */
    readRun(runId) {
      const statement = db.prepare(
        'SELECT run_id, seed, catalog_hash, created_at, status FROM run_meta WHERE run_id = ?',
      );
      let row: {
        run_id: string;
        seed: string;
        catalog_hash: string;
        created_at: string;
        status: string;
      } | null;
      try {
        row = statement.get(runId) as typeof row;
      } finally {
        statement.finalize();
      }
      if (row == null) {
        return null;
      }
      const state = readLatestSnapshotImpl(db, runId);
      if (state === null) {
        return null;
      }
      return {
        meta: {
          runId: row.run_id,
          seed: row.seed,
          catalogHash: row.catalog_hash,
          createdAt: row.created_at,
          status: row.status as RunMeta['status'],
        },
        state,
      };
    },
    /** Scores the run from its opening and terminal snapshots and persists the outcome. */
    scoreRunAtStop(runId, outcome) {
      return db.transaction(() => {
        const existingQuery = db.prepare(
          'SELECT run_id FROM run_score WHERE run_id = ?',
        );
        let existing: { run_id: string } | null;
        try {
          existing = existingQuery.get(runId) as typeof existing;
        } finally {
          existingQuery.finalize();
        }
        if (existing !== null) {
          throw new Error(`run ${runId} already has a persisted score`);
        }

        const openingState = readOpeningStateImpl(db, runId);
        const terminalState = readSnapshotImpl(db, runId, 'DESC');
        if (openingState === null) {
          throw new PersistedDataError(
            'INVALID_PERSISTED_DATA',
            `run ${runId} has no immutable opening state to score`,
          );
        }
        if (terminalState === null) {
          throw new Error(`run ${runId} has no committed snapshots to score`);
        }
        if (terminalState.clock.ticks < openingState.clock.ticks) {
          throw new PersistedDataError(
            'INVALID_PERSISTED_DATA',
            `run ${runId} terminal snapshot precedes its opening state`,
          );
        }

        const score = scoreFarmRun(openingState, terminalState, outcome);
        const insert = db.prepare(
          'INSERT INTO run_score (run_id, outcome, score_json, created_at) VALUES (?, ?, ?, ?)',
        );
        try {
          insert.run(
            runId,
            score.outcome,
            canonicalStringify(score),
            new Date().toISOString(),
          );
        } finally {
          insert.finalize();
        }

        const status =
          score.outcome === 'completed' || score.outcome === 'bankrupt'
            ? 'completed'
            : 'failed';
        const update = db.prepare(
          'UPDATE run_meta SET status = ? WHERE run_id = ?',
        );
        try {
          const result = update.run(status, runId);
          if (result.changes !== 1) {
            throw new Error(`run ${runId} does not exist`);
          }
        } finally {
          update.finalize();
        }
        return score;
      })();
    },
    /** Returns the persisted score for a run, or null when it has not been scored. */
    readRunScore(runId) {
      const statement = db.prepare(
        'SELECT score_json FROM run_score WHERE run_id = ?',
      );
      let row: { score_json: string } | null;
      try {
        row = statement.get(runId) as typeof row;
      } finally {
        statement.finalize();
      }
      return row === null
        ? null
        : parsePersistedScore(
            decodeJsonArtifact(row.score_json, `run ${runId} score`),
          );
    },
    /** Reads the immutable opening state written by createRun/migration v8. */
    readOpeningState(runId) {
      return readOpeningStateImpl(db, runId);
    },
    /** Stores a state snapshot in a transaction. */
    writeSnapshot(runId, state, gridSnapshots) {
      db.transaction(() => {
        writeSnapshotImpl(db, runId, state, gridSnapshots);
        pruneSnapshots(db, runId, snapshotRetention);
      })();
    },
    /** Atomically appends a phase log entry and saves the matching state snapshot. */
    commitPhase(
      runId,
      day,
      phase,
      tick,
      payload,
      state,
      transcriptSlice,
      gridSnapshots,
    ) {
      db.transaction(() => {
        appendDayLogImpl(db, runId, day, phase, tick, payload);
        // Nightly mode keeps one full checkpoint per crop day (plus tick 0)
        // and relies on day logs/transcripts for intra-day replay.
        const takeSnapshot =
          snapshotMode === 'phase' || tick === 0 || phase === 'night';
        if (takeSnapshot) {
          writeSnapshotImpl(db, runId, state, gridSnapshots?.());
        }
        if (transcriptSlice !== undefined && transcriptSlice.length > 0) {
          appendTranscriptEntriesImpl(db, runId, transcriptSlice);
        }
        pruneSnapshots(db, runId, snapshotRetention);
      })();
    },
    /** Appends transcript entries outside a phase commit (recovery paths only). */
    appendTranscriptEntries(runId, entries) {
      if (entries.length === 0) return;
      db.transaction(() => {
        appendTranscriptEntriesImpl(db, runId, entries);
      })();
    },
    /** Lists persisted transcript entries in commit order with their row order. */
    listTranscriptEntries(runId) {
      const statement = db.prepare(
        'SELECT id, tick, phase, round, tool_calls_json, error_code FROM transcript_entry WHERE run_id = ? ORDER BY id',
      );
      let rows: {
        id: number;
        tick: number;
        phase: string;
        round: number;
        tool_calls_json: string;
        error_code: string | null;
      }[];
      try {
        rows = statement.all(runId) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => ({
        seq: row.id,
        tick: row.tick,
        phase: row.phase,
        round: row.round,
        toolCalls: parsePersistedToolCalls(JSON.parse(row.tool_calls_json)),
        errorCode: row.error_code,
      }));
    },
    /** Captures day-log/snapshot watermarks for a later truncateRunAfter. */
    checkpointRun(runId) {
      return checkpointRunImpl(db, runId);
    },
    /** Removes day-logs/snapshots (and their task/memory/transcript rows) past a checkpoint. */
    truncateRunAfter(runId, checkpoint) {
      db.transaction(() => {
        truncateRunAfterImpl(
          db,
          runId,
          checkpoint.dayLogId,
          checkpoint.snapshotId,
          checkpoint.transcriptId,
        );
      })();
    },
    /** Returns the latest persisted state snapshot for a run. */
    readLatestSnapshot(runId) {
      return readLatestSnapshotImpl(db, runId);
    },
    /** Returns grid records stored with the newest state snapshot. */
    readLatestGridSnapshots(runId) {
      return readLatestGridSnapshots(db, runId);
    },
    /** Returns every persisted snapshot state in commit order for replay. */
    readSnapshotStates(runId, options) {
      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? -1;
      const statement = db.prepare(
        'SELECT tick, state_json, state_hash FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?',
      );
      let rows: {
        tick: number;
        state_json: string;
        state_hash: string | null;
      }[];
      try {
        rows = statement.all(runId, limit, offset) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => {
        const parsed = parseSnapshotRow(row);
        return {
          tick: row.tick,
          clock: parsed.state.clock,
          stateHash: parsed.stateHash,
          state: parsed.state,
        };
      });
    },
    /** Lists saved snapshot clocks and hashes in commit order (paged). */
    listSnapshots(runId, options) {
      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? -1;
      const statement = db.prepare(
        `SELECT tick, state_hash, year_index, day, phase
         FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?`,
      );
      let rows: {
        tick: number;
        state_hash: string | null;
        year_index: number | null;
        day: number | null;
        phase: string | null;
      }[];
      try {
        rows = statement.all(runId, limit, offset) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => {
        if (
          row.year_index === null ||
          row.day === null ||
          row.phase === null ||
          row.state_hash === null
        ) {
          throw new TypeError(
            `snapshot metadata is incomplete for run ${runId} tick ${row.tick}`,
          );
        }
        return {
          tick: row.tick,
          clock: {
            yearIndex: row.year_index,
            day: row.day,
            phase: row.phase as FarmState['clock']['phase'],
            ticks: row.tick,
          },
          stateHash: row.state_hash,
        };
      });
    },
    /** Appends a serialized record of a completed simulation phase. */
    appendDayLog(runId, day, phase, tick, payload) {
      appendDayLogImpl(db, runId, day, phase, tick, payload);
    },
    /** Records a provider request as started so incomplete work can be recovered. */
    beginInferenceRequest(runId, requestId, startedAt) {
      if (requestId.length === 0) {
        throw new RangeError('inference request ID must not be empty');
      }
      const statement = db.prepare(
        'INSERT INTO inference_request (request_id, run_id, started_at, completed_at, status) VALUES (?, ?, ?, NULL, ?)',
      );
      try {
        statement.run(requestId, runId, startedAt, 'started');
      } finally {
        statement.finalize();
      }
    },
    /** Marks a started provider request complete and rejects unknown or finished requests. */
    finishInferenceRequest(runId, requestId, completedAt, status) {
      const statement = db.prepare(
        "UPDATE inference_request SET completed_at = ?, status = ? WHERE run_id = ? AND request_id = ? AND status = 'started'",
      );
      try {
        const result = statement.run(completedAt, status, runId, requestId);
        if (result.changes !== 1) {
          throw new Error(
            `inference request ${requestId} is missing or already finished`,
          );
        }
      } finally {
        statement.finalize();
      }
    },
    /** Persists one provider turn payload for audit/replay. */
    recordProviderTurn(runId, turn) {
      const statement = db.prepare(
        'INSERT INTO provider_turn (run_id, request_id, payload_json, created_at) VALUES (?, ?, ?, ?)',
      );
      try {
        const record = turn as { readonly requestId?: unknown } | null;
        const requestId =
          record !== null && typeof record.requestId === 'string'
            ? record.requestId
            : '';
        statement.run(
          runId,
          requestId,
          canonicalStringify(turn),
          new Date().toISOString(),
        );
      } finally {
        statement.finalize();
      }
      const prune = db.prepare(
        `DELETE FROM provider_turn WHERE run_id = ? AND id <= (
           SELECT id FROM provider_turn WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?
         )`,
      );
      try {
        prune.run(runId, runId, PROVIDER_TURN_RETENTION - 1);
      } finally {
        prune.finalize();
      }
    },
    /** Persists a batch of provider turns in one transaction (PF-11). */
    recordProviderTurns(runId, turns) {
      if (turns.length === 0) return;
      const insert = db.prepare(
        'INSERT INTO provider_turn (run_id, request_id, payload_json, created_at) VALUES (?, ?, ?, ?)',
      );
      const createdAt = new Date().toISOString();
      try {
        db.transaction(() => {
          for (const turn of turns) {
            const record = turn as { readonly requestId?: unknown } | null;
            const requestId =
              record !== null && typeof record.requestId === 'string'
                ? record.requestId
                : '';
            insert.run(runId, requestId, canonicalStringify(turn), createdAt);
          }
        })();
      } finally {
        insert.finalize();
      }
      const prune = db.prepare(
        `DELETE FROM provider_turn WHERE run_id = ? AND id <= (
           SELECT id FROM provider_turn WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?
         )`,
      );
      try {
        prune.run(runId, runId, PROVIDER_TURN_RETENTION - 1);
      } finally {
        prune.finalize();
      }
    },
    /** Lists started provider requests in deterministic start-time and ID order. */
    listIncompleteInferenceRequests(runId) {
      const statement = db.prepare(
        "SELECT run_id, request_id, started_at, completed_at, status FROM inference_request WHERE run_id = ? AND status = 'started' ORDER BY started_at, request_id",
      );
      let rows: {
        run_id: string;
        request_id: string;
        started_at: string;
        completed_at: string | null;
        status: InferenceRequest['status'];
      }[];
      try {
        rows = statement.all(runId) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => ({
        runId: row.run_id,
        requestId: row.request_id,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        status: row.status,
      }));
    },
    /** Lists every recorded provider request in deterministic start order. */
    listInferenceRequests(runId) {
      const statement = db.prepare(
        'SELECT run_id, request_id, started_at, completed_at, status FROM inference_request WHERE run_id = ? ORDER BY started_at, request_id',
      );
      let rows: {
        run_id: string;
        request_id: string;
        started_at: string;
        completed_at: string | null;
        status: InferenceRequest['status'];
      }[];
      try {
        rows = statement.all(runId) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => ({
        runId: row.run_id,
        requestId: row.request_id,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        status: row.status,
      }));
    },
    /** Loads every recorded provider-turn payload in commit order. */
    listProviderTurns(runId) {
      const statement = db.prepare(
        'SELECT request_id, payload_json FROM provider_turn WHERE run_id = ? ORDER BY id',
      );
      let rows: { request_id: string; payload_json: string }[];
      try {
        rows = statement.all(runId) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) =>
        decodeJsonArtifact(row.payload_json, `provider turn ${row.request_id}`),
      );
    },
    /** Returns a run's phase log entries in commit order. */
    listDayLogs(runId) {
      const statement = db.prepare(
        'SELECT id, day, phase, tick, payload_json FROM day_log WHERE run_id = ? ORDER BY id',
      );
      let rows: {
        id: number;
        day: number;
        phase: string;
        tick: number;
        payload_json: string;
      }[];
      try {
        rows = statement.all(runId) as typeof rows;
      } finally {
        statement.finalize();
      }
      return rows.map((row) => ({
        day: row.day,
        phase: row.phase,
        tick: row.tick,
        payload: row.payload_json,
        seq: row.id,
      }));
    },
    /** Closes the SQLite connection owned by this store. */
    close() {
      db.close();
    },
  };
}

/** Applies each missing schema migration and updates the database version transactionally. */
function migrate(db: Database): void {
  const version = readSchemaVersion(db);
  const latestVersion = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
  if (version > latestVersion) {
    throw new RangeError(
      `run store schema ${version} is newer than supported schema ${latestVersion}`,
    );
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    if (migration.version === 3) {
      db.transaction(() => {
        backfillNormalizedRecords(db);
        db.exec(`PRAGMA user_version = ${migration.version}`);
      })();
    } else if (migration.version === 5) {
      db.transaction(() => {
        db.exec(migration.sql);
        backfillStateHashes(db);
        db.exec(`PRAGMA user_version = ${migration.version}`);
      })();
    } else if (migration.version === 8) {
      db.transaction(() => {
        db.exec(migration.sql);
        backfillOpeningStates(db);
        db.exec(`PRAGMA user_version = ${migration.version}`);
      })();
    } else {
      db.transaction(() => {
        db.exec(migration.sql);
        db.exec(`PRAGMA user_version = ${migration.version}`);
      })();
    }
  }
}

/** Checks the current schema invariant and throws if the state is inconsistent. */
function assertCurrentSchema(db: Database): void {
  const version = readSchemaVersion(db);
  const latestVersion = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
  if (version > latestVersion) {
    throw new RangeError(
      `run store schema ${version} is newer than supported schema ${latestVersion}`,
    );
  }
  if (version < latestVersion) {
    throw new RangeError(
      `run store schema ${version} must be migrated to ${latestVersion} before read-only access`,
    );
  }
}

/** Loads schema version from the current state or persisted store. */
function readSchemaVersion(db: Database): number {
  const statement = db.prepare('PRAGMA user_version');
  try {
    const row = statement.get() as { user_version: number };
    return row.user_version;
  } finally {
    statement.finalize();
  }
}

/** Drops snapshots older than the configured retention window. */
function pruneSnapshots(db: Database, runId: string, retention: number): void {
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

/** Persists the immutable opening state once per run. */
function writeOpeningImpl(db: Database, runId: string, state: FarmState): void {
  const stateJson = canonicalStringifyCached(state);
  const stateHash = sha256HexUtf8(stateJson);
  const statement = db.prepare(
    'INSERT INTO run_opening (run_id, state_json, state_hash, created_at) VALUES (?, ?, ?, ?)',
  );
  try {
    statement.run(runId, stateJson, stateHash, new Date().toISOString());
  } finally {
    statement.finalize();
  }
}

/** Reads and verifies the immutable opening state, or null when absent. */
function readOpeningStateImpl(db: Database, runId: string): FarmState | null {
  const statement = db.prepare(
    'SELECT state_json, state_hash FROM run_opening WHERE run_id = ?',
  );
  let row: { state_json: string; state_hash: string } | null;
  try {
    row = statement.get(runId) as typeof row;
  } finally {
    statement.finalize();
  }
  if (row == null) return null;
  return parseSnapshotRow(row).state;
}

/** Migration v8: backfills openings only when the earliest snapshot is tick 0.
 *
 * A legacy store whose opening snapshot was already pruned must fail closed
 * when scored; inventing a later opening would silently change NAV/profit.
 */
function backfillOpeningStates(db: Database): void {
  const read = db.prepare(`
    SELECT snapshot.run_id, snapshot.state_json, snapshot.state_hash
    FROM state_snapshot AS snapshot
    JOIN (
      SELECT run_id, MIN(id) AS first_id
      FROM state_snapshot
      GROUP BY run_id
    ) AS first ON first.first_id = snapshot.id
  `);
  let rows: { run_id: string; state_json: string; state_hash: string | null }[];
  try {
    rows = read.all() as typeof rows;
  } finally {
    read.finalize();
  }
  const insert = db.prepare(
    'INSERT OR IGNORE INTO run_opening (run_id, state_json, state_hash, created_at) VALUES (?, ?, ?, ?)',
  );
  try {
    for (const row of rows) {
      const state = parsePersistedState(
        decodeJsonArtifact(row.state_json, 'opening state snapshot'),
      );
      if (state.clock.ticks !== 0) continue;
      const stateJson = canonicalStringifyCached(state);
      const stateHash = sha256HexUtf8(stateJson);
      insert.run(row.run_id, stateJson, stateHash, new Date().toISOString());
    }
  } finally {
    insert.finalize();
  }
}

/** Persists snapshot impl so it can be restored by a later operation. */
function writeSnapshotImpl(
  db: Database,
  runId: string,
  state: FarmState,
  gridSnapshots?: readonly GridSnapshotRecord[],
): void {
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
}

/** Writes ledger and events to durable storage as part of run completion. */
/** Reads the per-run append watermarks (records already persisted). */
function readWatermarks(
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
function writeWatermarks(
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

function persistLedgerAndEvents(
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
function persistTasksAndMemory(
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
function parseSnapshotRow(row: {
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

/** Migration v5: computes the stored state hash for existing snapshots. */
function backfillStateHashes(db: Database): void {
  const read = db.prepare(
    'SELECT id, state_json FROM state_snapshot WHERE state_hash IS NULL',
  );
  let rows: { id: number; state_json: string }[];
  try {
    rows = read.all() as typeof rows;
  } finally {
    read.finalize();
  }
  const update = db.prepare(
    'UPDATE state_snapshot SET state_hash = ? WHERE id = ?',
  );
  try {
    for (const row of rows) {
      const state = parsePersistedState(
        decodeJsonArtifact(row.state_json, 'state snapshot'),
      );
      update.run(sha256HexUtf8(canonicalStringifyCached(state)), row.id);
    }
  } finally {
    update.finalize();
  }
}

/** Populates normalized tables from snapshots created by earlier schema versions. */
function backfillNormalizedRecords(db: Database): void {
  const statement = db.prepare(
    'SELECT id, run_id, state_json FROM state_snapshot ORDER BY id',
  );
  let snapshots: { id: number; run_id: string; state_json: string }[];
  try {
    snapshots = statement.all() as typeof snapshots;
  } finally {
    statement.finalize();
  }
  for (const snapshot of snapshots) {
    const state = JSON.parse(snapshot.state_json) as FarmState;
    persistLedgerAndEvents(db, snapshot.run_id, state);
    persistTasksAndMemory(db, snapshot.run_id, snapshot.id, state);
  }
}

/** Inserts transcript entries recorded since the previous phase commit. */
function appendTranscriptEntriesImpl(
  db: Database,
  runId: string,
  entries: readonly PersistedTranscriptEntry[],
): void {
  const statement = db.prepare(
    'INSERT INTO transcript_entry (run_id, tick, phase, round, tool_calls_json, error_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  try {
    for (const entry of entries) {
      statement.run(
        runId,
        entry.tick,
        entry.phase,
        entry.round,
        canonicalStringify(entry.toolCalls),
        entry.errorCode,
        new Date().toISOString(),
      );
    }
  } finally {
    statement.finalize();
  }
}

/** Captures day-log/snapshot/transcript high-water marks for batch rollback. */
function checkpointRunImpl(
  db: Database,
  runId: string,
): {
  readonly dayLogId: number;
  readonly snapshotId: number;
  readonly transcriptId: number;
} {
  const dayLog = db.prepare(
    'SELECT MAX(id) AS max_id FROM day_log WHERE run_id = ?',
  );
  const snapshot = db.prepare(
    'SELECT MAX(id) AS max_id FROM state_snapshot WHERE run_id = ?',
  );
  const transcript = db.prepare(
    'SELECT MAX(id) AS max_id FROM transcript_entry WHERE run_id = ?',
  );
  try {
    const dayRow = dayLog.get(runId) as { max_id: number | null };
    const snapshotRow = snapshot.get(runId) as { max_id: number | null };
    const transcriptRow = transcript.get(runId) as { max_id: number | null };
    return {
      dayLogId: dayRow.max_id ?? 0,
      snapshotId: snapshotRow.max_id ?? 0,
      transcriptId: transcriptRow.max_id ?? 0,
    };
  } finally {
    dayLog.finalize();
    snapshot.finalize();
    transcript.finalize();
  }
}

/** Removes rows committed after a checkpoint; ledger/events are retained by design. */
function truncateRunAfterImpl(
  db: Database,
  runId: string,
  dayLogId: number,
  snapshotId: number,
  transcriptId: number,
): void {
  const deleteDayLogs = db.prepare(
    'DELETE FROM day_log WHERE run_id = ? AND id > ?',
  );
  const deleteMemory = db.prepare(
    'DELETE FROM memory_snapshot WHERE run_id = ? AND snapshot_id > ?',
  );
  const deleteTasks = db.prepare(
    'DELETE FROM tasks WHERE run_id = ? AND snapshot_id > ?',
  );
  const deleteGrid = db.prepare(
    'DELETE FROM grid_snapshot WHERE run_id = ? AND snapshot_id > ?',
  );
  const deleteSnapshots = db.prepare(
    'DELETE FROM state_snapshot WHERE run_id = ? AND id > ?',
  );
  const deleteTranscript = db.prepare(
    'DELETE FROM transcript_entry WHERE run_id = ? AND id > ?',
  );
  const resetWatermarks = db.prepare(
    'UPDATE run_meta SET posting_watermark = 0, event_watermark = 0 WHERE run_id = ?',
  );
  try {
    deleteDayLogs.run(runId, dayLogId);
    deleteMemory.run(runId, snapshotId);
    deleteTasks.run(runId, snapshotId);
    deleteGrid.run(runId, snapshotId);
    deleteSnapshots.run(runId, snapshotId);
    deleteTranscript.run(runId, transcriptId);
    // Rolled-back state may be shorter than the persisted arrays; resetting
    // the watermark forces the next commit to rescan (idempotent inserts).
    resetWatermarks.run(runId);
  } finally {
    deleteDayLogs.finalize();
    deleteMemory.finalize();
    deleteTasks.finalize();
    deleteGrid.finalize();
    deleteSnapshots.finalize();
    deleteTranscript.finalize();
    resetWatermarks.finalize();
  }
}

/** Inserts a serialized phase record into the run's day log. */
function appendDayLogImpl(
  db: Database,
  runId: string,
  day: number,
  phase: string,
  tick: number,
  payload: unknown,
): void {
  const statement = db.prepare(
    'INSERT INTO day_log (run_id, day, phase, tick, payload_json) VALUES (?, ?, ?, ?, ?)',
  );
  try {
    statement.run(runId, day, phase, tick, canonicalStringify(payload));
  } finally {
    statement.finalize();
  }
}

/** Loads latest snapshot impl from the current state or persisted store. */
function readLatestSnapshotImpl(db: Database, runId: string): FarmState | null {
  return readSnapshotImpl(db, runId, 'DESC');
}

/** Loads snapshot impl from the current state or persisted store. */
function readSnapshotImpl(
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
