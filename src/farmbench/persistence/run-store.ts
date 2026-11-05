import { Database } from 'bun:sqlite';
import { canonicalStringify } from '../core/canonical.ts';
import type { FarmState } from '../engine/state/types.ts';

export interface RunMeta {
  readonly runId: string;
  readonly seed: string;
  readonly catalogHash: string;
  readonly createdAt: string;
  readonly status: 'running' | 'completed' | 'failed';
}

export interface InferenceRequest {
  readonly runId: string;
  readonly requestId: string;
  readonly startedAt: string;
  readonly completedAt: string | null;
  readonly status: 'started' | 'completed' | 'failed';
}

export interface RunStore {
  readonly db: Database;
  createRun(meta: RunMeta, state: FarmState): void;
  readRun(runId: string): { meta: RunMeta; state: FarmState } | null;
  writeSnapshot(runId: string, state: FarmState): void;
  readLatestSnapshot(runId: string): FarmState | null;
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
  listIncompleteInferenceRequests(runId: string): InferenceRequest[];
  listDayLogs(runId: string): {
    day: number;
    phase: string;
    tick: number;
    payload: string;
  }[];
  close(): void;
}

const SCHEMA = `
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
`;

/** Opens (or creates) a SQLite run store with WAL mode. */
export function openRunStore(path: string): RunStore {
  const db = new Database(path, { create: true });
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);

  return {
    db,
    createRun(meta, state) {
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
      writeSnapshotImpl(db, meta.runId, state);
    },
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
    writeSnapshot(runId, state) {
      writeSnapshotImpl(db, runId, state);
    },
    readLatestSnapshot(runId) {
      return readLatestSnapshotImpl(db, runId);
    },
    appendDayLog(runId, day, phase, tick, payload) {
      const statement = db.prepare(
        'INSERT INTO day_log (run_id, day, phase, tick, payload_json) VALUES (?, ?, ?, ?, ?)',
      );
      try {
        statement.run(runId, day, phase, tick, canonicalStringify(payload));
      } finally {
        statement.finalize();
      }
    },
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
    listDayLogs(runId) {
      const statement = db.prepare(
        'SELECT day, phase, tick, payload_json FROM day_log WHERE run_id = ? ORDER BY id',
      );
      let rows: {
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
      }));
    },
    close() {
      db.close();
    },
  };
}

function writeSnapshotImpl(
  db: Database,
  runId: string,
  state: FarmState,
): void {
  const statement = db.prepare(
    'INSERT INTO state_snapshot (run_id, tick, state_json, created_at) VALUES (?, ?, ?, ?)',
  );
  try {
    statement.run(
      runId,
      state.clock.ticks,
      canonicalStringify(state),
      new Date().toISOString(),
    );
  } finally {
    statement.finalize();
  }
}

function readLatestSnapshotImpl(db: Database, runId: string): FarmState | null {
  const statement = db.prepare(
    'SELECT state_json FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
  );
  let row: { state_json: string } | null;
  try {
    row = statement.get(runId) as typeof row;
  } finally {
    statement.finalize();
  }
  if (row == null) {
    return null;
  }
  return JSON.parse(row.state_json) as FarmState;
}
