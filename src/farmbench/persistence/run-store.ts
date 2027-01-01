/** Persists farm state and run history in SQLite, including forward schema migrations. */
import { Database } from 'bun:sqlite';
import { TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
import { canonicalStringify, sha256HexUtf8 } from '../core/canonical.ts';
import { errorMessage } from '../core/errors.ts';
import { PHASES } from '../engine/clock.ts';
import {
  type FarmOutcome,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { GridSnapshotRecord } from '../engine/spatial/grid-tick.ts';
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type { EventState, FarmState } from '../engine/state/types.ts';
import { readLatestGridSnapshots } from './grid-snapshots.ts';
import {
  assertMigrationSequence,
  latestSchemaVersion,
  MIGRATIONS,
} from './migrations.ts';
import {
  decodeJsonArtifact,
  PersistedDataError,
  parsePersistedScore,
  parsePersistedState,
  parsePersistedToolCalls,
  parsePersistedTranscriptDeltas,
} from './persisted-json.ts';
import {
  assertSnapshotMatchesNormalizedRows,
  parseSnapshotRow,
  persistLedgerAndEvents,
  persistTasksAndMemory,
  pruneSnapshots,
  readEventRows,
  readLatestSnapshotImpl,
  readLedgerRows,
  readNormalizedRowIndex,
  readSchemaVersion,
  readSnapshotImpl,
  readWatermarksOrNull,
  verifySnapshotMatchesLedger,
  writeSnapshotImpl,
} from './snapshot-storage.ts';
import { closeStatementCache, statementsFor } from './statement-cache.ts';

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
export interface EventEvidenceWithSeq {
  readonly seq: number;
  readonly event: EventState;
}

/** Validates a persisted run status against the closed protocol set. */
function parseRunStatus(value: unknown): RunMeta['status'] {
  if (value === 'running' || value === 'completed' || value === 'failed') {
    return value;
  }
  throw new PersistedDataError(
    'INVALID_PERSISTED_DATA',
    `unsupported run status: ${String(value)}`,
  );
}

/** Validates a persisted clock phase against the canonical phase list. */
function parsePersistedPhase(value: unknown): FarmState['clock']['phase'] {
  const phase = PHASES.find((candidate) => candidate === value);
  if (phase === undefined) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `unsupported clock phase: ${String(value)}`,
    );
  }
  return phase;
}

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
export interface PersistedTranscriptDelta {
  readonly key: string;
  readonly label: string;
  readonly before?: number;
  readonly after?: number;
  readonly delta?: number;
  readonly unit?: string;
}

export interface PersistedTranscriptEntry {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  /** Bounded state-delta readings for the call, when any scalar moved. */
  readonly deltas?: readonly PersistedTranscriptDelta[];
  /** Digest of a bounded read payload, when the call was truncated. */
  readonly resultDigest?: string;
  /** Serialized byte size of the payload the bound replaced. */
  readonly resultBytes?: number;
  /** Published cap that produced the bound. */
  readonly resultLimit?: number;
}

/** Stored bound evidence for one transcript row. */
interface PersistedTranscriptResult {
  readonly digest: string;
  readonly bytes?: number;
  readonly limit?: number;
}

// @lat: [[design-decisions#Design decisions#Resource discipline]]
/** Durable watermarks identifying the newest committed rows for a run. */
export interface RunCheckpoint {
  readonly dayLogId: number;
  readonly snapshotId: number;
  readonly transcriptId: number;
  /** False when that row family has no rows yet; the id is then a 0 placeholder. */
  readonly dayLogAvailable?: boolean;
  readonly snapshotAvailable?: boolean;
  readonly transcriptAvailable?: boolean;
  /** Append cursor at checkpoint time, when the run has a metadata row. */
  readonly postingWatermark?: number;
  readonly eventWatermark?: number;
}

/** IDs created by one commitPhase call; null means that row type was skipped. */
export interface CommitPhaseResult {
  readonly dayLogId: number | null;
  readonly snapshotId: number | null;
  readonly transcriptId: number | null;
}

/** State of one write-ahead phase journal row. */
export type PhaseJournalState = 'started' | 'committed';

/** One write-ahead record of a phase pass about to mutate state. */
export interface PhaseJournalEntry {
  readonly id: number;
  readonly tick: number;
  readonly phase: string;
  readonly state: PhaseJournalState;
  readonly payload: unknown;
  readonly createdAt: string;
}

/** Maximum provider-turn rows retained per run (oldest are dropped first). */
export const PROVIDER_TURN_RETENTION = 5_000;

// @lat: [[persistence#Persistence#Run store]]
// @lat: [[provenance-integrity#Provenance and integrity#Snapshot integrity]]
/** Structured run store exchanged between run store callers. */
export interface RunStore {
  readonly db: Database;
  createRun(
    meta: RunMeta,
    state: FarmState,
    catalog?: unknown,
    gridSnapshots?: readonly GridSnapshotRecord[],
  ): void;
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
    catalog?: unknown,
  ): CommitPhaseResult | undefined;
  /** Appends transcript entries outside a phase commit (recovery paths only). */
  appendTranscriptEntries(
    runId: string,
    entries: readonly PersistedTranscriptEntry[],
  ): void;
  /** Records that a phase pass is about to mutate state; settled by commitPhase. */
  beginPhaseJournal(
    runId: string,
    tick: number,
    phase: string,
    payload: unknown,
  ): void;
  /** Removes a journal row recorded for a pass that never mutated state. */
  discardPhaseJournal(runId: string, tick: number, phase: string): void;
  /** Lists every phase journal row for a run in write order. */
  listPhaseJournal(runId: string): PhaseJournalEntry[];
  /** Lists `started` journal rows: passes interrupted before their commit. */
  listPendingPhaseJournal(runId: string): PhaseJournalEntry[];
  /** Lists persisted transcript entries in commit order with their row order. */
  listTranscriptEntries(runId: string): {
    readonly seq: number;
    readonly tick: number;
    readonly phase: string;
    readonly round: number;
    readonly toolCalls: readonly string[];
    readonly errorCode: string | null;
  }[];
  /** Captures day-log/snapshot/transcript/append watermarks for a later truncateRunAfter. */
  checkpointRun(runId: string): RunCheckpoint;
  /** Append watermarks (already persisted), or null when the run has no meta row. */
  readAppendWatermarks(runId: string): {
    readonly postingCount: number;
    readonly eventCount: number;
  } | null;
  /** Removes day-logs/snapshots/ledger/event rows past a checkpoint.
   *
   * Truncation restores the checkpoint cursor and prunes normalized rows that
   * do not belong to the checkpoint state, so the append table always matches
   * the cursor again.
   */
  truncateRunAfter(runId: string, checkpoint: RunCheckpoint): void;
  writeSnapshot(
    runId: string,
    state: FarmState,
    gridSnapshots?: readonly GridSnapshotRecord[],
    catalog?: unknown,
  ): void;
  readLatestSnapshot(runId: string): FarmState | null;
  /** Reads normalized ledger/evidence rows, verifying each row hash. */
  readLedgerEvidence(runId: string): readonly unknown[];
  /** Reads normalized events, verifying each row hash. */
  readEventEvidence(runId: string): readonly unknown[];
  listEventEvidenceWithSeq?(runId: string): readonly EventEvidenceWithSeq[];
  /** Grid records stored with the newest state snapshot. */
  readLatestGridSnapshots(runId: string): readonly GridSnapshotRecord[];
  readSnapshotStates(
    runId: string,
    options?: { readonly offset?: number; readonly limit?: number },
  ): {
    id: number;
    tick: number;
    clock: FarmState['clock'];
    stateHash: string;
    state: FarmState;
  }[];
  listSnapshots(
    runId: string,
    options?: { readonly offset?: number; readonly limit?: number },
  ): {
    id: number;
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
  /** On-disk schema version of this run store (PRAGMA user_version). */
  readSchemaVersion(): number;
  /** Schema version this build writes, i.e. the newest migration. */
  expectedSchemaVersion(): number;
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
  | 'listEventEvidenceWithSeq'
  | 'readLatestSnapshot'
  | 'readLatestGridSnapshots'
  | 'readSnapshotStates'
  | 'listSnapshots'
  | 'listIncompleteInferenceRequests'
  | 'listInferenceRequests'
  | 'listProviderTurns'
  | 'listDayLogs'
  | 'listTranscriptEntries'
  | 'listPhaseJournal'
  | 'listPendingPhaseJournal'
  | 'checkpointRun'
  | 'readAppendWatermarks'
  | 'readSchemaVersion'
  | 'expectedSchemaVersion'
  | 'close'
>;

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

// @lat: [[architecture#Architecture#Run lifecycle#Run persistence and archival]]
// @lat: [[architecture#Architecture#Run lifecycle]]
export function openRunStore(path: string): RunStore;
// @lat: [[persistence-formats#Persistence formats#Migrations module]]
/** Opens run store and prepares it for the requested access mode. */
export function openRunStore(
  path: string,
  options: {
    readonly: true;
    readonly snapshotMode?: SnapshotMode;
    readonly snapshotRetention?: number;
  },
): RunStoreReader;
// @lat: [[public-api#Public API and runtime#Versioning]]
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
      // Reject an unsupported future schema before any pragma mutates the file
      // (journal_mode rewrites the header and creates -wal/-shm side files).
      assertSupportedSchemaVersion(db);
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA synchronous = FULL;');
      migrate(db);
    }
  } catch (error) {
    try {
      closeStatementCache(db);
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
    createRun(meta, state, catalog, gridSnapshots) {
      db.transaction(() => {
        const existing = db.prepare(
          'SELECT run_id FROM run_meta WHERE run_id = ?',
        );
        let existingRow: { run_id: string } | null;
        try {
          existingRow = existing.get(meta.runId) as typeof existingRow;
        } finally {
          existing.finalize();
        }
        if (existingRow !== null) {
          // A season attempt id is deterministic, so re-declaring the same
          // attempt reuses this directory. Refuse loudly instead of failing on
          // the primary key: reruns must use a fresh run id or data directory.
          throw new Error(
            `RUN_ALREADY_EXISTS: run ${meta.runId} already exists in this store; use a fresh run id or a fresh data directory for a new attempt`,
          );
        }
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
        writeSnapshotImpl(db, meta.runId, state, gridSnapshots, catalog);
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
          status: parseRunStatus(row.status),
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
          throw new PersistedDataError(
            'INVALID_PERSISTED_DATA',
            `run ${runId} already has a persisted score`,
          );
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
          throw new PersistedDataError(
            'INVALID_PERSISTED_DATA',
            `run ${runId} has no committed snapshots to score`,
          );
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
    writeSnapshot(runId, state, gridSnapshots, catalog) {
      db.transaction(() => {
        writeSnapshotImpl(db, runId, state, gridSnapshots, catalog);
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
      catalog,
    ) {
      return commitPhaseImpl(
        db,
        snapshotMode,
        snapshotRetention,
        runId,
        day,
        phase,
        tick,
        payload,
        state,
        transcriptSlice,
        gridSnapshots,
        catalog,
      );
    },
    /** Appends transcript entries outside a phase commit (recovery paths only). */
    appendTranscriptEntries(runId, entries) {
      if (entries.length === 0) return;
      db.transaction(() => {
        appendTranscriptEntriesImpl(db, runId, entries);
      })();
    },
    /** Records a phase pass before its engine mutation so a crash is visible. */
    beginPhaseJournal(runId, tick, phase, payload) {
      beginPhaseJournalImpl(db, runId, tick, phase, payload);
    },
    /** Clears a journal row for a pass that returned without mutating state. */
    discardPhaseJournal(runId, tick, phase) {
      discardPhaseJournalImpl(db, runId, tick, phase);
    },
    /** Lists every phase journal row for a run in write order. */
    listPhaseJournal(runId) {
      return listPhaseJournalImpl(db, runId);
    },
    /** Lists interrupted passes recorded by the write-ahead journal. */
    listPendingPhaseJournal(runId) {
      return listPhaseJournalImpl(db, runId, 'started');
    },
    /** Lists persisted transcript entries in commit order with their row order. */
    listTranscriptEntries(runId) {
      const statement = db.prepare(
        'SELECT id, tick, phase, round, tool_calls_json, error_code, deltas_json, result_json FROM transcript_entry WHERE run_id = ? ORDER BY id',
      );
      let rows: {
        id: number;
        tick: number;
        phase: string;
        round: number;
        tool_calls_json: string;
        error_code: string | null;
        deltas_json: string | null;
        result_json: string | null;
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
        toolCalls: parsePersistedToolCalls(
          decodeJsonArtifact(row.tool_calls_json, `transcript ${row.id}`),
        ),
        errorCode: row.error_code,
        ...(row.deltas_json === null
          ? {}
          : {
              deltas: parsePersistedTranscriptDeltas(
                decodeJsonArtifact(row.deltas_json, `transcript ${row.id}`),
              ),
            }),
        ...persistedResultFields(row.result_json, row.id),
      }));
    },
    /** Captures day-log/snapshot watermarks for a later truncateRunAfter. */
    checkpointRun(runId) {
      return checkpointRunImpl(db, runId);
    },
    /** Append watermarks, or null when the run has no metadata row yet. */
    readAppendWatermarks(runId) {
      return readWatermarksOrNull(db, runId);
    },
    /** Removes rows past a checkpoint and restores the append cursor. */
    truncateRunAfter(runId, checkpoint) {
      db.transaction(() => {
        truncateRunAfterImpl(db, runId, checkpoint);
      })();
    },
    /** Returns the latest persisted state snapshot for a run. */
    readLatestSnapshot(runId) {
      return readLatestSnapshotImpl(db, runId);
    },
    readLedgerEvidence(runId) {
      return readLedgerRows(db, runId);
    },
    readEventEvidence(runId) {
      return readEventRows(db, runId);
    },
    listEventEvidenceWithSeq(runId) {
      return readEventEvidenceWithSeqImpl(db, runId);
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
        'SELECT id, tick, state_json, state_hash FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?',
      );
      let rows: {
        id: number;
        tick: number;
        state_json: string;
        state_hash: string | null;
      }[];
      try {
        rows = statement.all(runId, limit, offset) as typeof rows;
      } finally {
        statement.finalize();
      }
      const rowIndex = readNormalizedRowIndex(db, runId);
      return rows.map((row) => {
        const parsed = parseSnapshotRow(row);
        // Every replay frame must agree with the normalized ledger/events
        // rows: the two views of one commit are cross-checked on read, not
        // only during the v10 migration backfill.
        assertSnapshotMatchesNormalizedRows(rowIndex, parsed.state);
        return {
          id: row.id,
          tick: row.tick,
          clock: parsed.state.clock,
          stateHash: parsed.stateHash,
          state: parsed.state,
        };
      });
    },
    /** Lists saved snapshot clocks and hashes in commit order (paged). */
    listSnapshots(runId, options) {
      return listSnapshotsImpl(db, runId, options);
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
      const insert = db.prepare(
        'INSERT INTO provider_turn (run_id, request_id, payload_json, created_at) VALUES (?, ?, ?, ?)',
      );
      const prune = db.prepare(
        `DELETE FROM provider_turn WHERE run_id = ? AND id <= (
           SELECT id FROM provider_turn WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?
         )`,
      );
      try {
        db.transaction(() => {
          const record = turn as { readonly requestId?: unknown } | null;
          const requestId =
            record !== null &&
            typeof record === 'object' &&
            (typeof record.requestId === 'string' ||
              (typeof record.requestId === 'number' &&
                Number.isFinite(record.requestId)))
              ? String(record.requestId)
              : '';
          insert.run(
            runId,
            requestId,
            canonicalStringify(turn),
            new Date().toISOString(),
          );
          prune.run(runId, runId, PROVIDER_TURN_RETENTION - 1);
        })();
      } finally {
        insert.finalize();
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
    /** Current schema version recorded in the store. */
    readSchemaVersion() {
      return readSchemaVersion(db);
    },
    /** Schema version this build writes: the newest migration's version. */
    expectedSchemaVersion() {
      return latestSchemaVersion();
    },
    /** Closes the SQLite connection owned by this store. */
    close() {
      closeStatementCache(db);
      db.close();
    },
  };
}

/** Applies each missing schema migration and updates the database version transactionally. */
function migrate(db: Database): void {
  assertMigrationSequence();
  const version = readSchemaVersion(db);
  assertSupportedSchemaVersion(db);

  for (const [index, migration] of MIGRATIONS.entries()) {
    if (migration.version <= version) continue;
    if (migration.version === 3) {
      db.transaction(() => {
        backfillNormalizedRecords(db);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    } else if (migration.version === 5) {
      db.transaction(() => {
        db.exec(migration.sql);
        backfillStateHashes(db);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    } else if (migration.version === 8) {
      db.transaction(() => {
        db.exec(migration.sql);
        backfillOpeningStates(db);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    } else if (migration.version === 10) {
      db.transaction(() => {
        db.exec(migration.sql);
        backfillRowHashes(db);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    } else if (migration.version === 12) {
      db.transaction(() => {
        // Clear duplicates before the snapshot dedupe index turns unique so
        // the upgrade cannot fail on a legacy store that raced the old
        // SELECT-then-INSERT path.
        dedupeSnapshotRows(db);
        db.exec(migration.sql);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    } else {
      db.transaction(() => {
        db.exec(migration.sql);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      })();
    }
  }
}

/** Rejects a store written by a newer build before any write-side pragma runs. */
function assertSupportedSchemaVersion(db: Database): void {
  const version = readSchemaVersion(db);
  const latestVersion = latestSchemaVersion();
  if (version > latestVersion) {
    throw new RangeError(
      `run store schema ${version} is newer than supported schema ${latestVersion}`,
    );
  }
}

/** Checks the current schema invariant and throws if the state is inconsistent. */
function assertCurrentSchema(db: Database): void {
  const version = readSchemaVersion(db);
  const latestVersion = latestSchemaVersion();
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

function readEventEvidenceWithSeqImpl(
  db: Database,
  runId: string,
): readonly EventEvidenceWithSeq[] {
  // events is keyed by (run_id, event_id); rowid supplies the commit order.
  const rows = statementsFor(db)
    .get(
      'SELECT rowid AS id, payload_json, row_hash FROM events WHERE run_id = ? ORDER BY rowid',
    )
    .all(runId) as {
    id: number;
    payload_json: string;
    row_hash: string | null;
  }[];
  return rows.map((row) => {
    const decoded = decodeJsonArtifact(row.payload_json, `event ${row.id}`);
    const stored = row.row_hash ?? null;
    if (stored === null) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `event ${row.id} has no stored digest`,
      );
    }
    const recomputed = sha256HexUtf8(canonicalStringify(decoded));
    if (stored !== recomputed) {
      throw new PersistedDataError(
        'ROW_HASH_MISMATCH',
        `event ${row.id} payload does not match its stored digest`,
      );
    }
    return { seq: row.id, event: decoded as EventState };
  });
}

/** Persists the immutable opening state once per run. */
function writeOpeningImpl(db: Database, runId: string, state: FarmState): void {
  const stateJson = canonicalStringify(state);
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
  const parsed = parseSnapshotRow(row);
  verifySnapshotMatchesLedger(db, runId, parsed.state);
  return parsed.state;
}

/** Migration v8: backfills openings only when the earliest snapshot is tick 0.
 *
 * A legacy store whose opening snapshot was already pruned must fail closed
 * when scored; inventing a later opening would silently change NAV/profit.
 * Each candidate is invariant-checked before it is blessed as the opening, so
 * a shape-accepted but invalid legacy snapshot aborts the migration.
 */
function backfillOpeningStates(db: Database): void {
  const read = db.prepare(`
    SELECT snapshot.run_id, snapshot.id, snapshot.state_json, snapshot.state_hash
    FROM state_snapshot AS snapshot
    JOIN (
      SELECT run_id, MIN(id) AS first_id
      FROM state_snapshot
      GROUP BY run_id
    ) AS first ON first.first_id = snapshot.id
  `);
  let rows: {
    run_id: string;
    id: number;
    state_json: string;
    state_hash: string | null;
  }[];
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
        decodeJsonArtifact(row.state_json, `snapshot ${row.id}`),
      );
      if (state.clock.ticks !== 0) continue;
      assertLegacyInvariants(state, row.id);
      const stateJson = canonicalStringify(state);
      const stateHash = sha256HexUtf8(stateJson);
      insert.run(row.run_id, stateJson, stateHash, new Date().toISOString());
    }
  } finally {
    insert.finalize();
  }
}

/** Migration v5: computes the stored state hash for existing snapshots.
 *
 * Every row is invariant-checked first: hashing a shape-accepted but invalid
 * state would make the tampered legacy row indistinguishable from real data.
 */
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
        decodeJsonArtifact(row.state_json, `snapshot ${row.id}`),
      );
      assertLegacyInvariants(state, row.id);
      update.run(sha256HexUtf8(canonicalStringify(state)), row.id);
    }
  } finally {
    update.finalize();
  }
}

/**
 * Invariant sets pinned to the state schema version a legacy snapshot was
 * written under. A future hub change must not retroactively reject (or bless)
 * an old store; unknown versions fail closed instead of using "current".
 */
const LEGACY_INVARIANT_SETS: Readonly<
  Record<number, (state: FarmState) => void>
> = {
  1: assertStateInvariants,
};

/** Blesses a legacy snapshot only with the invariant set pinned to its schema version. */
function assertLegacyInvariants(state: FarmState, snapshotId: number): void {
  const pinned = LEGACY_INVARIANT_SETS[state.schemaVersion];
  if (pinned === undefined) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `snapshot ${snapshotId} has unsupported state schema version ${state.schemaVersion}`,
    );
  }
  try {
    pinned(state);
  } catch (error) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `snapshot ${snapshotId} fails state invariants: ${errorMessage(error)}`,
    );
  }
}

/** Digests of ledger/event payloads implied by the persisted snapshots. */
function snapshotRowHashes(
  db: Database,
  table: 'ledger' | 'events',
): Set<string> {
  const read = db.prepare('SELECT state_json FROM state_snapshot');
  let rows: { state_json: string }[];
  try {
    rows = read.all() as typeof rows;
  } finally {
    read.finalize();
  }
  const hashes = new Set<string>();
  for (const row of rows) {
    const state = parsePersistedState(
      decodeJsonArtifact(row.state_json, 'snapshot row hash cross-check'),
    );
    const values = table === 'ledger' ? state.ledger.postings : state.events;
    for (const value of values) {
      hashes.add(sha256HexUtf8(canonicalStringify(value)));
    }
  }
  return hashes;
}

/** Migration v10: digests ledger/event rows written before row hashes existed.
 *
 * Runs in the same transaction as the v10 column additions, so after it every
 * historical row carries a digest and a NULL row_hash means tampering. The
 * backfill is cross-checked against snapshot content: every posting/event in
 * the retained snapshots must have a row carrying the same digest, so altered
 * rows cannot be laundered by a fresh digest.
 */
function backfillRowHashes(db: Database): void {
  for (const table of ['ledger', 'events'] as const) {
    const expected = snapshotRowHashes(db, table);
    const read = db.prepare(
      `SELECT rowid AS row_id, payload_json FROM ${table} WHERE row_hash IS NULL`,
    );
    let rows: { row_id: number; payload_json: string }[];
    try {
      rows = read.all() as typeof rows;
    } finally {
      read.finalize();
    }
    const update = db.prepare(
      `UPDATE ${table} SET row_hash = ? WHERE rowid = ?`,
    );
    try {
      for (const row of rows) {
        const decoded = decodeJsonArtifact(row.payload_json, `${table} row`);
        update.run(sha256HexUtf8(canonicalStringify(decoded)), row.row_id);
      }
    } finally {
      update.finalize();
    }
    const readHashes = db.prepare(`SELECT row_hash FROM ${table}`);
    let stored: { row_hash: string | null }[];
    try {
      stored = readHashes.all() as typeof stored;
    } finally {
      readHashes.finalize();
    }
    const actual = new Set(
      stored
        .map((row) => row.row_hash)
        .filter((hash): hash is string => hash !== null),
    );
    for (const hash of expected) {
      if (!actual.has(hash)) {
        throw new PersistedDataError(
          'INVALID_PERSISTED_DATA',
          `${table} row hashes do not match snapshot content`,
        );
      }
    }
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
    const state = parsePersistedState(
      decodeJsonArtifact(snapshot.state_json, `snapshot ${snapshot.id}`),
    );
    persistLedgerAndEvents(db, snapshot.run_id, state);
    persistTasksAndMemory(db, snapshot.run_id, snapshot.id, state);
  }
}

/** Inserts transcript entries recorded since the previous phase commit. */
function appendTranscriptEntriesImpl(
  db: Database,
  runId: string,
  entries: readonly PersistedTranscriptEntry[],
): number | null {
  const statement = statementsFor(db).get(
    'INSERT INTO transcript_entry (run_id, tick, phase, round, tool_calls_json, error_code, deltas_json, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  let lastId: number | null = null;
  for (const entry of entries) {
    const boundResult = persistedResultJson(entry);
    const result = statement.run(
      runId,
      entry.tick,
      entry.phase,
      entry.round,
      canonicalStringify(entry.toolCalls),
      entry.errorCode,
      entry.deltas === undefined ? null : canonicalStringify(entry.deltas),
      boundResult === undefined ? null : canonicalStringify(boundResult),
      new Date().toISOString(),
    );
    lastId = Number(result.lastInsertRowid);
  }
  return lastId;
}

/** Serializes the bound-read evidence carried by a transcript entry, if any. */
function persistedResultJson(
  entry: PersistedTranscriptEntry,
): PersistedTranscriptResult | undefined {
  if (entry.resultDigest === undefined) return undefined;
  return {
    digest: entry.resultDigest,
    ...(entry.resultBytes === undefined ? {} : { bytes: entry.resultBytes }),
    ...(entry.resultLimit === undefined ? {} : { limit: entry.resultLimit }),
  };
}

/** Reads the bound-read evidence back out of a transcript row. */
function persistedResultFields(
  resultJson: string | null,
  transcriptId: number,
): Partial<
  Pick<PersistedTranscriptEntry, 'resultDigest' | 'resultBytes' | 'resultLimit'>
> {
  if (resultJson === null) return {};
  const stored = decodeJsonArtifact(
    resultJson,
    `transcript ${transcriptId}`,
  ) as Partial<PersistedTranscriptResult>;
  if (typeof stored.digest !== 'string') return {};
  return {
    resultDigest: stored.digest,
    ...(typeof stored.bytes === 'number' ? { resultBytes: stored.bytes } : {}),
    ...(typeof stored.limit === 'number' ? { resultLimit: stored.limit } : {}),
  };
}

/** Captures day-log/snapshot/transcript high-water marks for batch rollback. */
function checkpointRunImpl(db: Database, runId: string): RunCheckpoint {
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
    const watermarks = readWatermarksOrNull(db, runId);
    return {
      dayLogId: dayRow.max_id ?? 0,
      snapshotId: snapshotRow.max_id ?? 0,
      transcriptId: transcriptRow.max_id ?? 0,
      // A NULL MAX(id) means "nothing committed yet", not row id zero; the
      // availability flags keep that distinction visible to projections.
      dayLogAvailable: dayRow.max_id !== null,
      snapshotAvailable: snapshotRow.max_id !== null,
      transcriptAvailable: transcriptRow.max_id !== null,
      ...(watermarks === null
        ? {}
        : {
            postingWatermark: watermarks.postingCount,
            eventWatermark: watermarks.eventCount,
          }),
    };
  } finally {
    dayLog.finalize();
    snapshot.finalize();
    transcript.finalize();
  }
}

/** Removes rows committed after a checkpoint and prunes the append tables. */
function truncateRunAfterImpl(
  db: Database,
  runId: string,
  checkpoint: RunCheckpoint,
): void {
  const { dayLogId, snapshotId, transcriptId } = checkpoint;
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
  const setWatermarks = db.prepare(
    'UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?',
  );
  const deleteJournal = db.prepare(
    `DELETE FROM phase_journal
      WHERE run_id = ?
        AND tick > COALESCE(
          (SELECT tick FROM state_snapshot WHERE run_id = ? AND id = ?), 0
        )`,
  );
  // The rollback target is the checkpoint snapshot, so its ledger/event ids
  // define the retained append prefix. Rows appended on the discarded branch
  // must be removed so the normalized table matches the restored cursor again.
  const checkpointState = readSnapshotState(db, runId, snapshotId);
  const watermarks =
    checkpoint.postingWatermark !== undefined &&
    checkpoint.eventWatermark !== undefined
      ? {
          postingCount: checkpoint.postingWatermark,
          eventCount: checkpoint.eventWatermark,
        }
      : {
          postingCount: checkpointState?.ledger.postings.length ?? 0,
          eventCount: checkpointState?.events.length ?? 0,
        };
  try {
    deleteDayLogs.run(runId, dayLogId);
    deleteMemory.run(runId, snapshotId);
    deleteTasks.run(runId, snapshotId);
    deleteGrid.run(runId, snapshotId);
    deleteSnapshots.run(runId, snapshotId);
    deleteTranscript.run(runId, transcriptId);
    pruneAppendTables(db, runId, checkpointState);
    setWatermarks.run(watermarks.postingCount, watermarks.eventCount, runId);
    deleteJournal.run(runId, runId, snapshotId);
  } finally {
    deleteDayLogs.finalize();
    deleteMemory.finalize();
    deleteTasks.finalize();
    deleteGrid.finalize();
    deleteSnapshots.finalize();
    deleteTranscript.finalize();
    setWatermarks.finalize();
    deleteJournal.finalize();
  }
}

/** Loads and hash-verifies one checkpoint snapshot state, or null when absent. */
function readSnapshotState(
  db: Database,
  runId: string,
  snapshotId: number,
): FarmState | null {
  if (snapshotId <= 0) return null;
  const row = db
    .prepare(
      'SELECT state_json, state_hash FROM state_snapshot WHERE run_id = ? AND id = ?',
    )
    .get(runId, snapshotId) as {
    state_json: string;
    state_hash: string | null;
  } | null;
  if (row === null) return null;
  return parseSnapshotRow(row).state;
}

/** Deletes normalized ledger/event rows that are not part of the checkpoint state. */
function pruneAppendTables(
  db: Database,
  runId: string,
  checkpointState: FarmState | null,
): void {
  const postingIds = new Set(
    checkpointState?.ledger.postings.map((posting) => posting.id) ?? [],
  );
  const eventIds = new Set(
    checkpointState?.events.map((event) => event.id) ?? [],
  );
  const storedPostings = db
    .prepare('SELECT posting_id FROM ledger WHERE run_id = ?')
    .all(runId) as { posting_id: string }[];
  const deletePosting = db.prepare(
    'DELETE FROM ledger WHERE run_id = ? AND posting_id = ?',
  );
  try {
    for (const row of storedPostings) {
      if (!postingIds.has(row.posting_id)) {
        deletePosting.run(runId, row.posting_id);
      }
    }
  } finally {
    deletePosting.finalize();
  }
  const storedEvents = db
    .prepare('SELECT event_id FROM events WHERE run_id = ?')
    .all(runId) as { event_id: string }[];
  const deleteEvent = db.prepare(
    'DELETE FROM events WHERE run_id = ? AND event_id = ?',
  );
  try {
    for (const row of storedEvents) {
      if (!eventIds.has(row.event_id)) {
        deleteEvent.run(runId, row.event_id);
      }
    }
  } finally {
    deleteEvent.finalize();
  }
}

/** Paged snapshot metadata reader; kept outside openRunStore for size. */
function listSnapshotsImpl(
  db: Database,
  runId: string,
  options?: { readonly offset?: number; readonly limit?: number },
): {
  id: number;
  tick: number;
  clock: FarmState['clock'];
  stateHash: string;
}[] {
  const offset = options?.offset ?? 0;
  const limit = options?.limit ?? -1;
  const statement = db.prepare(
    `SELECT id, tick, state_hash, year_index, day, phase
         FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?`,
  );
  let rows: {
    id: number;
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
      id: row.id,
      tick: row.tick,
      clock: {
        yearIndex: row.year_index,
        day: row.day,
        phase: parsePersistedPhase(row.phase),
        ticks: row.tick,
      },
      stateHash: row.state_hash,
    };
  });
}

/** One transactional phase commit; kept outside openRunStore for readability. */
function commitPhaseImpl(
  db: Database,
  snapshotMode: SnapshotMode,
  snapshotRetention: number,
  runId: string,
  day: number,
  phase: string,
  tick: number,
  payload: unknown,
  state: FarmState,
  transcriptSlice: readonly PersistedTranscriptEntry[] | undefined,
  gridSnapshots: (() => readonly GridSnapshotRecord[]) | undefined,
  catalog?: unknown,
): CommitPhaseResult {
  assertCurrentSchema(db);
  return db.transaction(() => {
    const dayLogId = appendDayLogImpl(db, runId, day, phase, tick, payload);
    // Nightly mode keeps one full checkpoint per crop day (plus tick 0)
    // and relies on day logs/transcripts for intra-day replay.
    const takeSnapshot =
      snapshotMode === 'phase' ||
      tick === 0 ||
      phase === 'night' ||
      tick === TICKS_PER_CROP_YEAR;
    const snapshotId = takeSnapshot
      ? writeSnapshotImpl(db, runId, state, gridSnapshots?.(), catalog)
      : null;
    // Nightly mode still advances the append cursor on every commit; only the
    // snapshot cadence is nightly, not the ledger/event append.
    if (snapshotId === null) {
      persistLedgerAndEvents(db, runId, state);
    }
    const transcriptId =
      transcriptSlice !== undefined && transcriptSlice.length > 0
        ? appendTranscriptEntriesImpl(db, runId, transcriptSlice)
        : null;
    // The write-ahead row recorded before this pass now has its committed
    // frame; settle it inside the same transaction so the crash window is
    // exactly the mutation-to-commit interval.
    settlePhaseJournalImpl(db, runId, state.clock.ticks);
    pruneSnapshots(db, runId, snapshotRetention);
    return { dayLogId, snapshotId, transcriptId };
  })() as CommitPhaseResult;
}

/** Inserts a serialized phase record into the run's day log. */
function appendDayLogImpl(
  db: Database,
  runId: string,
  day: number,
  phase: string,
  tick: number,
  payload: unknown,
): number {
  const statements = statementsFor(db);
  const payloadJson = canonicalStringify(payload);
  // Retrying a reflection resolution must not mint a second timeline id.
  const existing = statements
    .get(
      'SELECT id FROM day_log WHERE run_id = ? AND day = ? AND phase = ? AND tick = ? AND payload_json = ? ORDER BY id LIMIT 1',
    )
    .get(runId, day, phase, tick, payloadJson) as { id: number } | null;
  if (existing !== null) return existing.id;
  const result = statements
    .get(
      'INSERT INTO day_log (run_id, day, phase, tick, payload_json) VALUES (?, ?, ?, ?, ?)',
    )
    .run(runId, day, phase, tick, payloadJson);
  return Number(result.lastInsertRowid);
}

/** Records a phase pass before its engine mutation (write-ahead marker). */
function beginPhaseJournalImpl(
  db: Database,
  runId: string,
  tick: number,
  phase: string,
  payload: unknown,
): void {
  statementsFor(db)
    .get(
      `INSERT INTO phase_journal (run_id, tick, phase, state, payload_json, created_at)
       VALUES (?, ?, ?, 'started', ?, ?)
       ON CONFLICT (run_id, tick, phase) DO UPDATE SET
         state = 'started',
         payload_json = excluded.payload_json,
         created_at = excluded.created_at`,
    )
    .run(
      runId,
      tick,
      phase,
      canonicalStringify(payload),
      new Date().toISOString(),
    );
}

/** Clears a journal row for a pass that returned without mutating state. */
function discardPhaseJournalImpl(
  db: Database,
  runId: string,
  tick: number,
  phase: string,
): void {
  statementsFor(db)
    .get(
      'DELETE FROM phase_journal WHERE run_id = ? AND tick = ? AND phase = ?',
    )
    .run(runId, tick, phase);
}

/** Marks the journal row of the committed frame as settled. */
function settlePhaseJournalImpl(
  db: Database,
  runId: string,
  tick: number,
): void {
  statementsFor(db)
    .get(
      "UPDATE phase_journal SET state = 'committed' WHERE run_id = ? AND tick = ? AND state = 'started'",
    )
    .run(runId, tick);
}

/** Lists journal rows for a run, optionally filtered by state. */
function listPhaseJournalImpl(
  db: Database,
  runId: string,
  state?: PhaseJournalState,
): PhaseJournalEntry[] {
  const rows = statementsFor(db)
    .get(
      `SELECT id, tick, phase, state, payload_json, created_at
         FROM phase_journal
        WHERE run_id = ? AND (? IS NULL OR state = ?)
        ORDER BY id`,
    )
    .all(runId, state ?? null, state ?? null) as {
    id: number;
    tick: number;
    phase: string;
    state: string;
    payload_json: string;
    created_at: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    tick: row.tick,
    phase: row.phase,
    state: row.state === 'committed' ? 'committed' : 'started',
    payload: decodeJsonArtifact(row.payload_json, `phase journal ${row.id}`),
    createdAt: row.created_at,
  }));
}

/** Removes duplicate snapshots so the unique dedupe index can be created. */
function dedupeSnapshotRows(db: Database): void {
  const duplicates =
    'state_snapshot WHERE id NOT IN (SELECT MIN(id) FROM state_snapshot GROUP BY run_id, tick, state_hash)';
  db.exec(
    `DELETE FROM tasks WHERE snapshot_id IN (SELECT id FROM ${duplicates})`,
  );
  db.exec(
    `DELETE FROM memory_snapshot WHERE snapshot_id IN (SELECT id FROM ${duplicates})`,
  );
  db.exec(
    `DELETE FROM grid_snapshot WHERE snapshot_id IN (SELECT id FROM ${duplicates})`,
  );
  db.exec(`DELETE FROM ${duplicates}`);
}
