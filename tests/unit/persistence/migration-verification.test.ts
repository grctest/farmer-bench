/** Migration verification: contiguity, legacy backfills, row hashes, pragma order.
 *
 * The migration table is the schema contract: its index is the recorded
 * `user_version`, legacy backfills must validate what they bless, pre-v10 rows
 * must gain row digests, and a future schema must be rejected before any pragma
 * mutates the file.
 */
import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  canonicalStringify,
  sha256HexUtf8,
} from '../../../src/farmbench/core/canonical.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  assertMigrationSequence,
  latestSchemaVersion,
  MIGRATIONS,
} from '../../../src/farmbench/persistence/migrations.ts';
import { PersistedDataError } from '../../../src/farmbench/persistence/persisted-json.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  readLatestSnapshotImpl,
  writeSnapshotImpl,
} from '../../../src/farmbench/persistence/snapshot-storage.ts';

const catalog = await loadCatalogBundle();
const baseState = buildStartingState(catalog);
const fixtureEvent: FarmState['events'][number] = {
  id: 'event-1',
  eventId: 'drought',
  name: 'Drought',
  day: 1,
  yearIndex: 0,
  phase: baseState.clock.phase,
  startTick: 0,
  expiresAtTick: 4,
  severity: 'medium',
  affectedSystems: ['agronomy'],
};
const fixtureState: FarmState = { ...baseState, events: [fixtureEvent] };
const RUN_ID = 'historical-run';
const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
const CREATED_AT = '2026-01-01T00:00:00.000Z';

function tempDir(label: string): string {
  return mkdtempSync(join(tmpdir(), `farmbench-${label}-`));
}

function runSql(
  db: Database,
  sql: string,
  ...values: (string | number | null)[]
): number {
  const statement = db.prepare(sql);
  try {
    return Number(statement.run(...values).lastInsertRowid);
  } finally {
    statement.finalize();
  }
}

function readUserVersion(dbPath: string): number {
  const db = new Database(dbPath);
  try {
    const statement = db.prepare('PRAGMA user_version');
    try {
      return (statement.get() as { user_version: number }).user_version;
    } finally {
      statement.finalize();
    }
  } finally {
    db.close();
  }
}

function readJournalMode(db: Database): string {
  const statement = db.prepare('PRAGMA journal_mode');
  try {
    return (statement.get() as { journal_mode: string }).journal_mode;
  } finally {
    statement.finalize();
  }
}

function storedRowHashes(db: Database, table: 'ledger' | 'events'): unknown[] {
  const statement = db.prepare(`SELECT row_hash FROM ${table}`);
  try {
    return statement
      .all()
      .map((row) => (row as { row_hash: unknown }).row_hash);
  } finally {
    statement.finalize();
  }
}

function rowCount(db: Database, table: string): number {
  const statement = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`);
  try {
    return (statement.get() as { count: number }).count;
  } finally {
    statement.finalize();
  }
}

/** Builds a store at `version` by replaying only the SQL of migrations 1..version.
 *
 * Using the real migration SQL keeps the fixture honest: each version sees the
 * exact table shape its readers expected, including the JS-only backfills
 * (v3/v5/v8) that deliberately leave their columns unset.
 */
function createLegacyStore(
  dbPath: string,
  version: number,
  state: FarmState,
): void {
  const legacy = new Database(dbPath, { create: true });
  try {
    for (const migration of MIGRATIONS) {
      if (migration.version > version) break;
      if (migration.sql.length > 0) legacy.exec(migration.sql);
    }
    legacy.exec(`PRAGMA user_version = ${version}`);
    runSql(
      legacy,
      'INSERT INTO run_meta (run_id, seed, catalog_hash, created_at, status) VALUES (?, ?, ?, ?, ?)',
      RUN_ID,
      'historical-seed',
      catalog.hash,
      CREATED_AT,
      'running',
    );
    const stateJson = canonicalStringify(state);
    const stateHash = sha256HexUtf8(stateJson);
    const snapshotId =
      version >= 7
        ? runSql(
            legacy,
            'INSERT INTO state_snapshot (run_id, tick, state_json, created_at, state_hash, year_index, day, phase) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            RUN_ID,
            state.clock.ticks,
            stateJson,
            CREATED_AT,
            stateHash,
            state.clock.yearIndex,
            state.clock.day,
            state.clock.phase,
          )
        : version >= 5
          ? runSql(
              legacy,
              'INSERT INTO state_snapshot (run_id, tick, state_json, created_at, state_hash) VALUES (?, ?, ?, ?, ?)',
              RUN_ID,
              state.clock.ticks,
              stateJson,
              CREATED_AT,
              stateHash,
            )
          : runSql(
              legacy,
              'INSERT INTO state_snapshot (run_id, tick, state_json, created_at) VALUES (?, ?, ?, ?)',
              RUN_ID,
              state.clock.ticks,
              stateJson,
              CREATED_AT,
            );
    if (version >= 3) {
      // The v3 backfill fills these itself for older stores, so only fixtures at
      // or past v3 pre-populate the normalized read model.
      for (const task of state.workOrders) {
        runSql(
          legacy,
          'INSERT INTO tasks (snapshot_id, run_id, task_id, status, payload_json) VALUES (?, ?, ?, ?, ?)',
          snapshotId,
          RUN_ID,
          task.id,
          task.status,
          canonicalStringify(task),
        );
      }
      runSql(
        legacy,
        'INSERT INTO memory_snapshot (snapshot_id, run_id, memory_json) VALUES (?, ?, ?)',
        snapshotId,
        RUN_ID,
        canonicalStringify(state.memory ?? { sections: {}, scratchpad: '' }),
      );
      for (const posting of state.ledger.postings) {
        runSql(
          legacy,
          'INSERT INTO ledger (run_id, posting_id, tick, payload_json) VALUES (?, ?, ?, ?)',
          RUN_ID,
          posting.id,
          posting.tick,
          canonicalStringify(posting),
        );
      }
      for (const event of state.events) {
        runSql(
          legacy,
          'INSERT INTO events (run_id, event_id, start_tick, payload_json) VALUES (?, ?, ?, ?)',
          RUN_ID,
          event.id,
          event.startTick,
          canonicalStringify(event),
        );
      }
    }
    if (version >= 5) {
      runSql(
        legacy,
        'UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?',
        state.ledger.postings.length,
        state.events.length,
        RUN_ID,
      );
    }
    if (version >= 8) {
      runSql(
        legacy,
        'INSERT INTO run_opening (run_id, state_json, state_hash, created_at) VALUES (?, ?, ?, ?)',
        RUN_ID,
        stateJson,
        stateHash,
        CREATED_AT,
      );
    }
  } finally {
    legacy.close();
  }
}

// @lat: [[unit-persistence#Persistence unit tests#migration verification]]
describe('migration table integrity', () => {
  test('the shipped migration list is contiguous 1..N', () => {
    expect(() => assertMigrationSequence()).not.toThrow();
    const versions: number[] = MIGRATIONS.map((migration) => migration.version);
    expect(versions).toEqual(
      Array.from({ length: MIGRATIONS.length }, (_, index) => index + 1),
    );
  });

  test('a duplicated or skipped version is rejected', () => {
    expect(() =>
      assertMigrationSequence([{ version: 1 }, { version: 2 }]),
    ).not.toThrow();
    expect(() =>
      assertMigrationSequence([{ version: 1 }, { version: 1 }, { version: 3 }]),
    ).toThrow(RangeError);
    expect(() => assertMigrationSequence([{ version: 2 }])).toThrow(RangeError);
  });
});

// @lat: [[unit-persistence#Persistence unit tests#migration verification]]
describe('legacy stores migrate from every schema version', () => {
  for (const version of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
    test(`v${version} migrates to v${LATEST_VERSION} and verifies its rows`, () => {
      const dir = tempDir(`migrate-v${version}`);
      const dbPath = join(dir, 'run.sqlite');
      try {
        createLegacyStore(dbPath, version, fixtureState);
        const store = openRunStore(dbPath);
        try {
          expect(store.readSchemaVersion()).toBe(LATEST_VERSION);
          expect(store.expectedSchemaVersion()).toBe(LATEST_VERSION);
          const loaded = store.readRun(RUN_ID);
          expect(loaded?.meta.seed).toBe('historical-seed');
          expect(loaded?.state.clock.ticks).toBe(fixtureState.clock.ticks);
          // v3 backfills the normalized read model below v3; later fixtures
          // carry it themselves. Either way it must be complete after v3.
          expect(rowCount(store.db, 'memory_snapshot')).toBe(1);
          expect(rowCount(store.db, 'tasks')).toBe(
            fixtureState.workOrders.length,
          );
          // Every ledger row is readable and carries a digest after migration.
          expect(store.readLedgerEvidence(RUN_ID)).toHaveLength(
            fixtureState.ledger.postings.length,
          );
          expect(storedRowHashes(store.db, 'ledger')).toEqual(
            expect.arrayContaining([expect.any(String)]),
          );
          for (const hash of storedRowHashes(store.db, 'ledger')) {
            expect(hash).not.toBeNull();
          }
        } finally {
          store.close();
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  test('a v9 store migrates and every ledger/event row verifies on read', () => {
    const dir = tempDir('migrate-v9-evidence');
    const dbPath = join(dir, 'run.sqlite');
    try {
      createLegacyStore(dbPath, 9, fixtureState);
      const store = openRunStore(dbPath);
      try {
        expect(store.readSchemaVersion()).toBe(LATEST_VERSION);
        expect(store.readLedgerEvidence(RUN_ID)).toHaveLength(
          fixtureState.ledger.postings.length,
        );
        expect(store.readEventEvidence(RUN_ID)).toHaveLength(
          fixtureState.events.length,
        );
        const eventsWithSeq = store.listEventEvidenceWithSeq?.(RUN_ID) ?? [];
        expect(eventsWithSeq).toHaveLength(fixtureState.events.length);
        expect(eventsWithSeq[0]?.event.id).toBe(fixtureEvent.id);
        expect(eventsWithSeq[0]?.seq).toBeGreaterThan(0);
        for (const table of ['ledger', 'events'] as const) {
          for (const hash of storedRowHashes(store.db, table)) {
            expect(hash).not.toBeNull();
          }
        }
      } finally {
        store.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a tampered v4 store fails migration and keeps user_version at 4', () => {
    const dir = tempDir('tampered-v4');
    const dbPath = join(dir, 'run.sqlite');
    try {
      createLegacyStore(dbPath, 4, {
        ...fixtureState,
        finance: { ...fixtureState.finance, cashCents: -1 },
      });
      let failure: unknown;
      try {
        openRunStore(dbPath);
      } catch (error) {
        failure = error;
      }
      expect(failure).toBeInstanceOf(PersistedDataError);
      expect((failure as PersistedDataError).code).toBe(
        'INVALID_PERSISTED_DATA',
      );
      expect((failure as Error).message).toMatch(/snapshot 1/);
      expect(readUserVersion(dbPath)).toBe(4);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#migration verification]]
describe('row hashes after migration', () => {
  test('a NULL row hash is a mismatch, not unverified legacy data', () => {
    const dir = tempDir('null-row-hash');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      store.createRun(
        {
          runId: 'run-null',
          seed: 'seed-null',
          catalogHash: catalog.hash,
          createdAt: CREATED_AT,
          status: 'running',
        },
        fixtureState,
      );
      expect(store.readLedgerEvidence('run-null')).toHaveLength(
        fixtureState.ledger.postings.length,
      );
      expect(store.listEventEvidenceWithSeq?.('run-null')).toHaveLength(
        fixtureState.events.length,
      );
      store.db.exec('UPDATE ledger SET row_hash = NULL');
      store.db.exec('UPDATE events SET row_hash = NULL');
      for (const read of [
        () => store.readLedgerEvidence('run-null'),
        () => store.readEventEvidence('run-null'),
        () => store.listEventEvidenceWithSeq?.('run-null'),
      ]) {
        expect(read).toThrow(PersistedDataError);
        try {
          read();
        } catch (error) {
          expect((error as PersistedDataError).code).toBe('ROW_HASH_MISMATCH');
        }
      }
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#migration verification]]
describe('schema version gate ordering', () => {
  test('snapshot row helpers re-check the schema version per call', () => {
    const dir = tempDir('per-call-gate');
    const dbPath = join(dir, 'run.sqlite');
    try {
      createLegacyStore(dbPath, 4, fixtureState);
      const legacy = new Database(dbPath);
      try {
        expect(() => readLatestSnapshotImpl(legacy, RUN_ID)).toThrow(
          /must be migrated to \d+ before reading a snapshot/,
        );
        expect(() => writeSnapshotImpl(legacy, RUN_ID, fixtureState)).toThrow(
          /must be migrated to \d+ before writing a snapshot/,
        );
      } finally {
        legacy.close();
      }
      const futurePath = join(dir, 'future.sqlite');
      const future = new Database(futurePath, { create: true });
      try {
        future.exec('PRAGMA user_version = 999');
        expect(() => readLatestSnapshotImpl(future, RUN_ID)).toThrow(
          /newer than supported schema/,
        );
        expect(() => writeSnapshotImpl(future, RUN_ID, fixtureState)).toThrow(
          /newer than supported schema/,
        );
      } finally {
        future.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('latestSchemaVersion matches the last migration entry', () => {
    expect(latestSchemaVersion()).toBe(MIGRATIONS.at(-1)?.version ?? 0);
  });

  test('a future-version store is rejected before any pragma mutates it', () => {
    const dir = tempDir('future-pragma');
    const dbPath = join(dir, 'run.sqlite');
    try {
      const future = new Database(dbPath, { create: true });
      future.exec('PRAGMA user_version = 999');
      future.close();
      const before = readFileSync(dbPath);
      expect(() => openRunStore(dbPath)).toThrow(/newer than supported schema/);
      // journal_mode would rewrite the header and add -wal/-shm files.
      expect(readdirSync(dir)).toEqual(['run.sqlite']);
      expect(readFileSync(dbPath).equals(before)).toBe(true);
      const inspected = new Database(dbPath);
      try {
        expect(readJournalMode(inspected)).toBe('delete');
      } finally {
        inspected.close();
      }
      // The precheck must not disturb the happy path.
      const store = openRunStore(join(dir, 'normal.sqlite'));
      try {
        expect(readJournalMode(store.db)).toBe('wal');
      } finally {
        store.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
