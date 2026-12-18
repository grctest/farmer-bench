/** Task 07 — durable evidence: tamper detection, WAL completeness, incremental writes.
 *
 * Evidence must be complete, tamper-evident, and cheap to write: stored state
 * hashes make reads detect modified snapshots; archives checkpoint SQLite WAL
 * before hashing; phase commits append only new ledger/event rows; archives
 * fail closed on size limits; locks reclaim provably dead same-host owners and
 * never leak their handle; and replay can page snapshots instead of loading all.
 */
import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  ArchiveLimitError,
  buildRunArchive,
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../../../src/farmbench/persistence/archive.ts';
import { PersistedDataError } from '../../../src/farmbench/persistence/persisted-json.ts';
import {
  acquireRunLock,
  forceReleaseRunLock,
} from '../../../src/farmbench/persistence/run-directory.ts';
import { writeRunManifest } from '../../../src/farmbench/persistence/run-manifest.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { openReplayCursor } from '../../../src/farmbench/runner/replay-cursor.ts';

const catalog = await loadCatalogBundle();

function tempDir(label: string): string {
  return mkdtempSync(join(tmpdir(), `farmbench-${label}-`));
}

function withPosting(state: FarmState, memo: string): FarmState {
  return {
    ...state,
    ledger: postLedgerEntry(state.ledger, state.clock, memo, [
      { accountId: 'cash', direction: 'debit', amountCents: 1 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 1 },
    ]),
  };
}

function count(db: Database, sql: string, runId: string): number {
  const statement = db.prepare(sql);
  try {
    return (statement.get(runId) as { count: number }).count;
  } finally {
    statement.finalize();
  }
}

// @lat: [[unit-persistence#Persistence unit tests#stored state hashes detect tampering]]
describe('stored state hashes detect tampering', () => {
  test('a modified state_json fails its stored hash on read', () => {
    const dir = tempDir('tamper');
    const dbPath = join(dir, 'run.sqlite');
    try {
      const store = openRunStore(dbPath);
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-tamper',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      // Store hash, then modify cash only in the JSON (hash stays stale).
      const raw = new Database(dbPath);
      raw.exec(
        `UPDATE state_snapshot SET state_json = json_set(state_json, '$.finance.cashCents', 999999999) WHERE run_id = 'run-tamper'`,
      );
      raw.close();
      expect(() => store.readLatestSnapshot('run-tamper')).toThrow(
        PersistedDataError,
      );
      try {
        store.readLatestSnapshot('run-tamper');
      } catch (error) {
        expect((error as PersistedDataError).code).toBe('STATE_HASH_MISMATCH');
      }
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('shape-valid state with broken invariants is rejected on read', () => {
    const dir = tempDir('invariants');
    const dbPath = join(dir, 'run.sqlite');
    try {
      const store = openRunStore(dbPath);
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-invariants',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      const raw = new Database(dbPath);
      const row = raw
        .prepare('SELECT state_json FROM state_snapshot WHERE run_id = ?')
        .get('run-invariants') as { state_json: string };
      const parsed = JSON.parse(row.state_json) as FarmState;
      const firstField = parsed.fields[0];
      if (firstField === undefined) {
        throw new Error('fixture unexpectedly has no fields');
      }
      const tampered = {
        ...parsed,
        finance: { ...parsed.finance, cashCents: -1 },
        fields: [...parsed.fields, structuredClone(firstField)],
      };
      const update = raw.prepare(
        'UPDATE state_snapshot SET state_json = ?, state_hash = NULL WHERE run_id = ?',
      );
      update.run(JSON.stringify(tampered), 'run-invariants');
      update.finalize();
      raw.close();
      expect(() => store.readLatestSnapshot('run-invariants')).toThrow(
        PersistedDataError,
      );
      try {
        store.readLatestSnapshot('run-invariants');
      } catch (error) {
        expect((error as PersistedDataError).code).toBe(
          'INVALID_PERSISTED_DATA',
        );
        expect((error as Error).message).toMatch(
          /duplicate field IDs|negative or unsafe quantity/,
        );
      }
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('malformed persisted state fails structure validation', () => {
    const dir = tempDir('malformed');
    const dbPath = join(dir, 'run.sqlite');
    try {
      const store = openRunStore(dbPath);
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-bad',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      const raw = new Database(dbPath);
      raw.exec(
        `UPDATE state_snapshot SET state_json = '{"clock":{}}', state_hash = NULL WHERE run_id = 'run-bad'`,
      );
      raw.close();
      expect(() => store.readLatestSnapshot('run-bad')).toThrow(
        PersistedDataError,
      );
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#incremental phase commits]]
describe('incremental phase commits', () => {
  test('commits append only new ledger/event rows and track watermarks', () => {
    const dir = tempDir('watermark');
    const dbPath = join(dir, 'run.sqlite');
    try {
      const store = openRunStore(dbPath);
      let state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-inc',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      state = withPosting(withPosting(state, 'first-a'), 'first-b');
      store.commitPhase('run-inc', state.clock.day, 'morning', 0, {}, state);
      const afterFirst = count(
        store.db,
        'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
        'run-inc',
      );
      expect(afterFirst).toBe(state.ledger.postings.length);
      // Re-committing the identical state appends nothing.
      store.commitPhase('run-inc', state.clock.day, 'afternoon', 1, {}, state);
      expect(
        count(
          store.db,
          'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
          'run-inc',
        ),
      ).toBe(afterFirst);
      state = withPosting(state, 'second-a');
      store.commitPhase('run-inc', state.clock.day, 'evening', 2, {}, state);
      expect(
        count(
          store.db,
          'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
          'run-inc',
        ),
      ).toBe(afterFirst + 1);
      const watermarks = store.db
        .prepare(
          'SELECT posting_watermark, event_watermark FROM run_meta WHERE run_id = ?',
        )
        .get('run-inc') as {
        posting_watermark: number;
        event_watermark: number;
      };
      expect(watermarks.posting_watermark).toBe(state.ledger.postings.length);
      expect(watermarks.event_watermark).toBe(state.events.length);
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#archives are complete and bounded]]
describe('archives are complete and bounded', () => {
  test('archiving a warm store checkpoints WAL so no committed rows are lost', async () => {
    const dir = tempDir('wal');
    try {
      const store = openRunStore(join(dir, 'run.sqlite'));
      let state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-wal',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      state = withPosting(state, 'wal-posting');
      store.commitPhase('run-wal', state.clock.day, 'morning', 0, {}, state);
      // Archive while the writer is still open: WAL must be folded in first.
      const warm = await buildRunArchive(dir, 'run-wal');
      await writeRunArchiveManifest(dir, 'run-wal');
      expect(await verifyRunArchiveManifest(dir, 'run-wal')).toBe(true);
      store.close();
      const cold = await buildRunArchive(dir, 'run-wal');
      expect(cold.entries).toEqual(warm.entries);
      const inspect = new Database(join(dir, 'run.sqlite'), { readonly: true });
      try {
        expect(
          count(
            inspect,
            'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
            'run-wal',
          ),
        ).toBe(state.ledger.postings.length);
      } finally {
        inspect.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('archive limits fail closed with an explicit error', async () => {
    const dir = tempDir('limits');
    try {
      for (let index = 0; index < 3; index += 1) {
        writeFileSync(join(dir, `f${index}.txt`), 'x'.repeat(64));
      }
      await expect(
        buildRunArchive(dir, 'run-limit', {
          maxEntries: 2,
          maxEntryBytes: 1024,
          maxTotalBytes: 1024,
        }),
      ).rejects.toBeInstanceOf(ArchiveLimitError);
      await expect(
        buildRunArchive(dir, 'run-limit', {
          maxEntries: 10,
          maxEntryBytes: 10,
          maxTotalBytes: 1024,
        }),
      ).rejects.toMatchObject({ code: 'ARCHIVE_TOO_LARGE' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#locks reclaim only provably stale owners]]
describe('locks reclaim only provably stale owners', () => {
  test('dead same-host owner is reclaimed; live owner refuses', async () => {
    const dir = tempDir('lock');
    try {
      const lockPath = join(dir, 'run.lock');
      const dead = Bun.spawnSync(['sh', '-c', 'true']);
      writeFileSync(
        lockPath,
        JSON.stringify({
          pid: dead.pid,
          acquiredAt: '2026-01-01T00:00:00.000Z',
          token: 'dead-token',
          hostname: hostname(),
        }),
      );
      const lock = await acquireRunLock(dir);
      await lock.release();
      writeFileSync(
        lockPath,
        JSON.stringify({
          pid: process.pid,
          acquiredAt: '2026-01-01T00:00:00.000Z',
          token: 'live-token',
          hostname: hostname(),
        }),
      );
      await expect(acquireRunLock(dir)).rejects.toThrow(/already locked/);
      await forceReleaseRunLock(dir);
      const forced = await acquireRunLock(dir);
      await forced.release();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @lat: [[unit-persistence#Persistence unit tests#atomic manifests and paged replay]]
describe('atomic manifests and paged replay', () => {
  test('manifest writes leave no temp files behind', async () => {
    const dir = tempDir('manifest');
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-manifest', state, catalog.hash);
      expect(readdirSync(dir).filter((name) => name.endsWith('.tmp'))).toEqual(
        [],
      );
      expect(readdirSync(dir)).toContain('manifest.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('replay cursor pages snapshots and seeks by tick', () => {
    const dir = tempDir('replay');
    try {
      const store = openRunStore(join(dir, 'run.sqlite'));
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-replay',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      for (let index = 1; index <= 3; index += 1) {
        store.commitPhase(
          'run-replay',
          index,
          'morning',
          index,
          {},
          {
            ...state,
            clock: clockAtTick(index),
          },
        );
      }
      const page = openReplayCursor(store, 'run-replay', {
        offset: 1,
        limit: 2,
      });
      expect(page.frames).toHaveLength(2);
      // Snapshots: initial (tick 0), then 1, 2, 3. Offset 1 starts at tick 1.
      expect(page.frames[0]?.index).toBe(1);
      expect(page.frames[0]?.tick).toBe(1);
      expect(page.frames[1]?.tick).toBe(2);
      const full = openReplayCursor(store, 'run-replay');
      expect(full.frames).toHaveLength(4);
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ArchiveLimitError).not.toBeAny();
expectTypeOf(PersistedDataError).not.toBeAny();
expectTypeOf(acquireRunLock).not.toBeAny();
expectTypeOf(buildRunArchive).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(forceReleaseRunLock).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openReplayCursor).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(verifyRunArchiveManifest).not.toBeAny();
expectTypeOf(writeRunArchiveManifest).not.toBeAny();
expectTypeOf(writeRunManifest).not.toBeAny();
