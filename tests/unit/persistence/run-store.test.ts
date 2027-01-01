/** Run store persistence. */
import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalStringify } from '../../../src/farmbench/core/canonical.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  computeNav,
  forcedLiquidationNav,
} from '../../../src/farmbench/engine/scoring.ts';
import { navSnapshot } from '../../../src/farmbench/engine/state/nav.ts';
import { latestSchemaVersion } from '../../../src/farmbench/persistence/migrations.ts';
import { PersistedDataError } from '../../../src/farmbench/persistence/persisted-json.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
  snapshotSessionGrid,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-persistence#Persistence unit tests#run store persistence]]
describe('run store persistence', () => {
  test('migrates an unversioned store and backfills normalized snapshot rows', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-migrate-'));
    const dbPath = join(dir, 'run.sqlite');
    const state = buildStartingState(catalog);
    const legacy = new Database(dbPath, { create: true });
    try {
      legacy.exec(`
        CREATE TABLE run_meta (
          run_id TEXT PRIMARY KEY,
          seed TEXT NOT NULL,
          catalog_hash TEXT NOT NULL,
          created_at TEXT NOT NULL,
          status TEXT NOT NULL
        );
        CREATE TABLE state_snapshot (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          run_id TEXT NOT NULL,
          tick INTEGER NOT NULL,
          state_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
      const metaInsert = legacy.prepare(
        'INSERT INTO run_meta VALUES (?, ?, ?, ?, ?)',
      );
      try {
        metaInsert.run(
          'legacy-run',
          'legacy-seed',
          catalog.hash,
          '2026-01-01T00:00:00.000Z',
          'running',
        );
      } finally {
        metaInsert.finalize();
      }
      const snapshotInsert = legacy.prepare(
        'INSERT INTO state_snapshot (run_id, tick, state_json, created_at) VALUES (?, ?, ?, ?)',
      );
      try {
        snapshotInsert.run(
          'legacy-run',
          state.clock.ticks,
          JSON.stringify(state),
          '2026-01-01T00:00:00.000Z',
        );
      } finally {
        snapshotInsert.finalize();
      }
    } finally {
      legacy.close();
    }

    const store = openRunStore(dbPath);
    try {
      expect(store.readRun('legacy-run')?.meta.seed).toBe('legacy-seed');
      expect(
        stateHash(store.readLatestSnapshot('legacy-run') as typeof state),
      ).toBe(stateHash(state));
      expect(
        readOne<{ user_version: number }>(store.db, 'PRAGMA user_version')
          .user_version,
      ).toBe(latestSchemaVersion());
      expect(
        readOne<{ count: number }>(
          store.db,
          'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
          'legacy-run',
        ).count,
      ).toBe(state.ledger.postings.length);
      expect(
        readOne<{ count: number }>(
          store.db,
          'SELECT COUNT(*) AS count FROM memory_snapshot WHERE run_id = ?',
          'legacy-run',
        ).count,
      ).toBe(1);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  for (const version of [1, 2, 4] as const) {
    test(`migrates schema version ${version} and backfills its snapshot`, () => {
      const dir = mkdtempSync(join(tmpdir(), `farmbench-migrate-v${version}-`));
      const dbPath = join(dir, 'run.sqlite');
      const state = buildStartingState(catalog);
      const legacy = new Database(dbPath, { create: true });
      legacy.exec(`
        CREATE TABLE run_meta (
          run_id TEXT PRIMARY KEY,
          seed TEXT NOT NULL,
          catalog_hash TEXT NOT NULL,
          created_at TEXT NOT NULL,
          status TEXT NOT NULL
        );
        CREATE TABLE state_snapshot (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          run_id TEXT NOT NULL,
          tick INTEGER NOT NULL,
          state_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE ledger (
          run_id TEXT NOT NULL,
          posting_id TEXT NOT NULL,
          tick INTEGER NOT NULL,
          payload_json TEXT NOT NULL,
          PRIMARY KEY (run_id, posting_id)
        );
        CREATE TABLE events (
          run_id TEXT NOT NULL,
          event_id TEXT NOT NULL,
          start_tick INTEGER NOT NULL,
          payload_json TEXT NOT NULL,
          PRIMARY KEY (run_id, event_id)
        );
        CREATE TABLE tasks (
          snapshot_id INTEGER NOT NULL,
          run_id TEXT NOT NULL,
          task_id TEXT NOT NULL,
          status TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          PRIMARY KEY (snapshot_id, task_id)
        );
        CREATE TABLE memory_snapshot (
          snapshot_id INTEGER PRIMARY KEY,
          run_id TEXT NOT NULL,
          memory_json TEXT NOT NULL
        );
        CREATE TABLE day_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          run_id TEXT NOT NULL,
          day INTEGER NOT NULL,
          phase TEXT NOT NULL,
          tick INTEGER NOT NULL,
          payload_json TEXT NOT NULL
        );
        CREATE TABLE inference_request (
          request_id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          started_at TEXT NOT NULL,
          completed_at TEXT,
          status TEXT NOT NULL
        );
        ${
          version === 2
            ? `CREATE TABLE run_score (
              run_id TEXT PRIMARY KEY,
              outcome TEXT NOT NULL,
              score_json TEXT NOT NULL,
              created_at TEXT NOT NULL
            );`
            : ''
        }
        ${
          version === 4
            ? `CREATE TABLE transcript_entry (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              run_id TEXT NOT NULL,
              tick INTEGER NOT NULL,
              phase TEXT NOT NULL,
              round INTEGER NOT NULL,
              tool_calls_json TEXT NOT NULL,
              error_code TEXT,
              created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_transcript_entry_run_id
              ON transcript_entry (run_id, id);`
            : ''
        }
        PRAGMA user_version = ${version};
      `);
      try {
        const metaInsert = legacy.prepare(
          'INSERT INTO run_meta VALUES (?, ?, ?, ?, ?)',
        );
        try {
          metaInsert.run(
            'historical-run',
            'historical-seed',
            catalog.hash,
            '2026-01-01T00:00:00.000Z',
            'running',
          );
        } finally {
          metaInsert.finalize();
        }
        const snapshotInsert = legacy.prepare(
          'INSERT INTO state_snapshot (run_id, tick, state_json, created_at) VALUES (?, ?, ?, ?)',
        );
        let snapshotId = 0;
        try {
          const result = snapshotInsert.run(
            'historical-run',
            state.clock.ticks,
            JSON.stringify(state),
            '2026-01-01T00:00:00.000Z',
          );
          snapshotId = Number(result.lastInsertRowid);
        } finally {
          snapshotInsert.finalize();
        }
        if (version >= 3) {
          const taskInsert = legacy.prepare(
            'INSERT INTO tasks (snapshot_id, run_id, task_id, status, payload_json) VALUES (?, ?, ?, ?, ?)',
          );
          try {
            for (const task of state.workOrders) {
              taskInsert.run(
                snapshotId,
                'historical-run',
                task.id,
                task.status,
                JSON.stringify(task),
              );
            }
          } finally {
            taskInsert.finalize();
          }
          const memoryInsert = legacy.prepare(
            'INSERT INTO memory_snapshot (snapshot_id, run_id, memory_json) VALUES (?, ?, ?)',
          );
          try {
            memoryInsert.run(
              snapshotId,
              'historical-run',
              JSON.stringify(state.memory ?? { sections: {}, scratchpad: '' }),
            );
          } finally {
            memoryInsert.finalize();
          }
          // A real store at or past v3 carries its normalized ledger/event
          // rows; the v10 backfill cross-checks snapshot digests against them.
          const postingInsert = legacy.prepare(
            'INSERT INTO ledger (run_id, posting_id, tick, payload_json) VALUES (?, ?, ?, ?)',
          );
          try {
            for (const posting of state.ledger.postings) {
              postingInsert.run(
                'historical-run',
                posting.id,
                posting.tick,
                canonicalStringify(posting),
              );
            }
          } finally {
            postingInsert.finalize();
          }
          const eventInsert = legacy.prepare(
            'INSERT INTO events (run_id, event_id, start_tick, payload_json) VALUES (?, ?, ?, ?)',
          );
          try {
            for (const event of state.events) {
              eventInsert.run(
                'historical-run',
                event.id,
                event.startTick,
                canonicalStringify(event),
              );
            }
          } finally {
            eventInsert.finalize();
          }
        }
      } finally {
        legacy.close();
      }

      const store = openRunStore(dbPath);
      try {
        expect(store.readRun('historical-run')?.meta.seed).toBe(
          'historical-seed',
        );
        expect(
          readOne<{ user_version: number }>(store.db, 'PRAGMA user_version')
            .user_version,
        ).toBe(latestSchemaVersion());
        expect(
          readOne<{ count: number }>(
            store.db,
            'SELECT COUNT(*) AS count FROM tasks WHERE run_id = ?',
            'historical-run',
          ).count,
        ).toBe(state.workOrders.length);
        expect(
          readOne<{ count: number }>(
            store.db,
            'SELECT COUNT(*) AS count FROM memory_snapshot WHERE run_id = ?',
            'historical-run',
          ).count,
        ).toBe(1);
      } finally {
        store.close();
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  test('rejects databases created by a newer schema version', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-future-schema-'));
    const dbPath = join(dir, 'run.sqlite');
    const future = new Database(dbPath, { create: true });
    future.exec('PRAGMA user_version = 999');
    future.close();
    try {
      expect(() => openRunStore(dbPath)).toThrow(/newer than supported schema/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('does not migrate older stores during read-only access', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-readonly-schema-'));
    const dbPath = join(dir, 'run.sqlite');
    const legacy = new Database(dbPath, { create: true });
    legacy.exec('PRAGMA user_version = 1');
    legacy.close();
    try {
      expect(() => openRunStore(dbPath, { readonly: true })).toThrow(
        /must be migrated/,
      );
      const inspected = new Database(dbPath, { readonly: true });
      try {
        expect(
          readOne<{ user_version: number }>(inspected, 'PRAGMA user_version')
            .user_version,
        ).toBe(1);
      } finally {
        inspected.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('round-trips run meta, snapshots, and day logs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-run-'));
    const dbPath = join(dir, 'run.sqlite');
    const store = openRunStore(dbPath);
    try {
      const state = buildStartingState(catalog);
      const runId = 'run-001';
      store.createRun(
        {
          runId,
          seed: 'seed-1',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );

      const loaded = store.readRun(runId);
      expect(loaded).not.toBeNull();
      expect(loaded?.meta.seed).toBe('seed-1');
      expect(loaded?.meta.catalogHash).toBe(catalog.hash);
      expect(
        stateHash(loaded?.state as NonNullable<typeof loaded>['state']),
      ).toBe(stateHash(state));

      const next = { ...state, clock: advancePhase(state.clock) };
      store.writeSnapshot(runId, next);
      const latest = store.readLatestSnapshot(runId);
      expect(latest).not.toBeNull();
      expect(latest?.clock.ticks).toBe(1);
      expect(stateHash(latest as NonNullable<typeof latest>)).toBe(
        stateHash(next),
      );

      store.appendDayLog(runId, 1, 'morning', 0, { note: 'planted' });
      const logs = store.listDayLogs(runId);
      expect(logs).toHaveLength(1);
      expect(logs[0]?.day).toBe(1);
      expect(JSON.parse(logs[0]?.payload ?? '{}')).toEqual({ note: 'planted' });

      const missing = store.readRun('nope');
      expect(missing).toBeNull();
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('scores from the immutable opening after snapshot retention prunes it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-opening-'));
    const dbPath = join(dir, 'run.sqlite');
    const store = openRunStore(dbPath, { snapshotRetention: 2 });
    try {
      const opening = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-retained',
          seed: 'seed-retained',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        opening,
      );

      let current = opening;
      for (let index = 0; index < 8; index += 1) {
        current = { ...current, clock: advancePhase(current.clock) };
        store.writeSnapshot('run-retained', current);
      }

      expect(
        readOne<{ count: number }>(
          store.db,
          'SELECT COUNT(*) AS count FROM state_snapshot WHERE run_id = ?',
          'run-retained',
        ).count,
      ).toBe(2);
      expect(store.readOpeningState('run-retained')).not.toBeNull();
      expect(
        computeNav(store.readOpeningState('run-retained') as typeof opening)
          .total,
      ).toBe(computeNav(opening).total);

      const score = store.scoreRunAtStop('run-retained');
      expect(score.opening.total).toBe(navSnapshot(opening).holdingCents);
      expect(score.terminal.total).toBe(
        navSnapshot(current, opening).holdingCents,
      );
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('persists and restores grid snapshots with realism state', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-grid-store-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'grid-store' });
      store.createRun(
        {
          runId: 'grid-store-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'grid-store-run',
        store,
      });
      await invokeTool(session, 'end_phase');
      const records = snapshotSessionGrid(session);
      expect(records.length).toBeGreaterThan(0);
      store.writeSnapshot('grid-store-run', session.run.state, records);

      const loaded = store.readLatestGridSnapshots('grid-store-run');
      expect(loaded).toHaveLength(records.length);
      expect(loaded[0]?.record.checksum).toBe(records[0]?.record.checksum);

      const restored = createSession(run, undefined, undefined, {
        gridSnapshots: loaded,
      });
      expect(restored.gridWorld.store.size).toBe(loaded.length);

      const tamper = store.db.prepare(
        'UPDATE grid_snapshot SET record_hash = ? WHERE run_id = ?',
      );
      try {
        tamper.run('0'.repeat(64), 'grid-store-run');
      } finally {
        tamper.finalize();
      }
      let caught: unknown;
      try {
        store.readLatestGridSnapshots('grid-store-run');
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(PersistedDataError);
      expect((caught as PersistedDataError).code).toBe(
        'INVALID_PERSISTED_DATA',
      );
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('commits phase records together and rolls back a failed event write', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-phase-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-phase',
          seed: 'seed-phase',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      const field = state.fields[0];
      if (field === undefined) throw new Error('starting field missing');
      const event = {
        id: 'event-1',
        eventId: 'drought',
        name: 'Drought',
        day: 1,
        yearIndex: 0,
        phase: state.clock.phase,
        startTick: 0,
        expiresAtTick: 4,
        severity: 'medium' as const,
        affectedSystems: ['agronomy'],
      };
      const nextState = {
        ...state,
        clock: advancePhase(state.clock),
        finance: { ...state.finance, cashCents: state.finance.cashCents + 100 },
        ledger: postLedgerEntry(state.ledger, state.clock, 'Test income', [
          { accountId: 'cash', direction: 'debit', amountCents: 100 },
          {
            accountId: 'other_income',
            direction: 'credit',
            amountCents: 100,
          },
        ]),
        events: [event],
        workOrders: [
          createWorkOrder({
            id: 'task-1',
            operation: 'till',
            fieldId: field.id,
            acres: 1,
            plan: {
              passes: 1,
              distanceKm: 1,
              fieldEfficiency: 1,
              areaRateHaH: 1,
              areaRateAcH: 1,
              timeHours: 1,
            },
            createdTick: 0,
          }),
        ],
        memory: {
          sections: { plans: 'rotate crops' },
          entries: {
            plans: {
              spring: { text: 'plant corn after frost risk' },
            },
          },
          scratchpad: 'phase note',
          archive: [
            {
              section: 'plans' as const,
              value: 'prior rotation',
              archivedAt: { yearIndex: 0, day: 1 },
              reason: 'overwritten' as const,
            },
          ],
        },
      };

      store.commitPhase(
        'run-phase',
        1,
        'morning',
        0,
        { action: 'end_phase' },
        nextState,
      );

      const lastPosting = nextState.ledger.postings.at(-1);
      if (lastPosting === undefined) throw new Error('test posting missing');
      const posting = readOne<{ payload_json: string }>(
        store.db,
        'SELECT payload_json FROM ledger WHERE posting_id = ?',
        lastPosting.id,
      );
      expect(JSON.parse(posting.payload_json)).toEqual(lastPosting);
      const storedEvent = readOne<{ payload_json: string }>(
        store.db,
        'SELECT payload_json FROM events WHERE event_id = ?',
        'event-1',
      );
      expect(JSON.parse(storedEvent.payload_json)).toEqual(event);
      const task = readOne<{ status: string; payload_json: string }>(
        store.db,
        'SELECT status, payload_json FROM tasks WHERE task_id = ?',
        'task-1',
      );
      expect(task.status).toBe('proposed');
      expect(JSON.parse(task.payload_json)).toEqual(nextState.workOrders[0]);
      const memory = readOne<{ memory_json: string }>(
        store.db,
        'SELECT memory_json FROM memory_snapshot WHERE snapshot_id = (SELECT MAX(id) FROM state_snapshot WHERE run_id = ?)',
        'run-phase',
      );
      expect(JSON.parse(memory.memory_json)).toEqual(nextState.memory);
      expect(store.listDayLogs('run-phase')).toHaveLength(1);

      store.db.exec(`
        CREATE TRIGGER reject_event_insert
        BEFORE INSERT ON events
        BEGIN SELECT RAISE(ABORT, 'test event failure'); END;
      `);
      const failedState = {
        ...nextState,
        ledger: postLedgerEntry(
          nextState.ledger,
          nextState.clock,
          'Second test income',
          [
            { accountId: 'cash', direction: 'debit', amountCents: 200 },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: 200,
            },
          ],
        ),
        events: [
          ...nextState.events,
          { ...event, id: 'event-2', startTick: 1 },
        ],
      };
      expect(() =>
        store.commitPhase('run-phase', 1, 'afternoon', 1, {}, failedState),
      ).toThrow(/test event failure/);
      expect(store.listDayLogs('run-phase')).toHaveLength(1);
      expect(
        readOne<{ count: number }>(
          store.db,
          'SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?',
          'run-phase',
        ),
      ).toEqual({ count: state.ledger.postings.length + 1 });
      expect(
        readOne<{ count: number }>(
          store.db,
          'SELECT COUNT(*) AS count FROM state_snapshot WHERE run_id = ?',
          'run-phase',
        ),
      ).toEqual({ count: 2 });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  function readOne<T>(
    db: ReturnType<typeof openRunStore>['db'],
    sql: string,
    ...values: string[]
  ): T {
    const statement = db.prepare(sql);
    try {
      return statement.get(...values) as T;
    } finally {
      statement.finalize();
    }
  }

  test('recovers the last snapshot and identifies an incomplete request', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-run-'));
    const dbPath = join(dir, 'run.sqlite');
    let store = openRunStore(dbPath);
    try {
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'run-crash',
          seed: 'seed-crash',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      const checkpoint = { ...state, clock: advancePhase(state.clock) };
      store.writeSnapshot('run-crash', checkpoint);
      store.beginInferenceRequest(
        'run-crash',
        'request-interrupted',
        '2026-01-01T00:01:00.000Z',
      );
      store.beginInferenceRequest(
        'run-crash',
        'request-completed',
        '2026-01-01T00:02:00.000Z',
      );
      store.finishInferenceRequest(
        'run-crash',
        'request-completed',
        '2026-01-01T00:02:01.000Z',
        'completed',
      );

      store.close();
      store = openRunStore(dbPath);

      const loaded = store.readRun('run-crash');
      expect(loaded).not.toBeNull();
      expect(
        stateHash(loaded?.state as NonNullable<typeof loaded>['state']),
      ).toBe(stateHash(checkpoint));
      expect(store.listIncompleteInferenceRequests('run-crash')).toEqual([
        {
          runId: 'run-crash',
          requestId: 'request-interrupted',
          startedAt: '2026-01-01T00:01:00.000Z',
          completedAt: null,
          status: 'started',
        },
      ]);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('recovers committed state after a process kill and scores the stop point', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-kill-'));
    const dbPath = join(dir, 'run.sqlite');
    const initial = buildStartingState(catalog);
    const store = openRunStore(dbPath);
    store.createRun(
      {
        runId: 'run-killed',
        seed: 'seed-killed',
        catalogHash: catalog.hash,
        createdAt: '2026-01-01T00:00:00.000Z',
        status: 'running',
      },
      initial,
    );
    store.close();

    const runStoreUrl = pathToFileURL(
      join(process.cwd(), 'src', 'farmbench', 'persistence', 'run-store.ts'),
    ).href;
    const clockUrl = pathToFileURL(
      join(process.cwd(), 'src', 'farmbench', 'engine', 'clock.ts'),
    ).href;
    const ledgerUrl = pathToFileURL(
      join(process.cwd(), 'src', 'farmbench', 'engine', 'ledger.ts'),
    ).href;
    const childScript = `
      import { openRunStore } from ${JSON.stringify(runStoreUrl)};
      import { advancePhase } from ${JSON.stringify(clockUrl)};
      import { postLedgerEntry } from ${JSON.stringify(ledgerUrl)};
      const store = openRunStore(${JSON.stringify(dbPath)});
      const state = store.readLatestSnapshot('run-killed');
      if (state === null) throw new Error('initial snapshot missing');
      store.writeSnapshot('run-killed', {
        ...state,
        clock: advancePhase(state.clock),
        ledger: postLedgerEntry(state.ledger, state.clock, 'killed checkpoint', [
          { accountId: 'cash', direction: 'debit', amountCents: 12_345 },
          { accountId: 'crop_sales', direction: 'credit', amountCents: 12_345 },
        ]),
        finance: {
          ...state.finance,
          cashCents: state.finance.cashCents + 12_345,
        },
      });
      store.beginInferenceRequest('run-killed', 'request-killed', '2026-01-01T00:01:00.000Z');
      console.log('committed');
      setInterval(() => {}, 1000);
    `;
    const child = Bun.spawn([process.execPath, '-e', childScript], {
      stdout: 'pipe',
      stderr: 'pipe',
    });

    try {
      const reader = child.stdout.getReader();
      let output = '';
      const decoder = new TextDecoder();
      while (!output.includes('committed')) {
        const chunk = await reader.read();
        if (chunk.done) break;
        output += decoder.decode(chunk.value, { stream: true });
      }
      reader.releaseLock();
      expect(output).toContain('committed');
      child.kill('SIGKILL');
      await child.exited;
    } finally {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
        await child.exited;
      }
    }

    const recovered = openRunStore(dbPath);
    try {
      const checkpoint = recovered.readLatestSnapshot('run-killed');
      expect(checkpoint?.clock.ticks).toBe(1);
      expect(
        recovered.listIncompleteInferenceRequests('run-killed'),
      ).toHaveLength(1);

      const score = recovered.scoreRunAtStop('run-killed', 'interrupted');
      expect(score.opening.total).toBe(navSnapshot(initial).holdingCents);
      expect(score.terminal.total).toBe(
        navSnapshot(
          checkpoint as NonNullable<typeof checkpoint>,
          initial,
          'interrupted',
        ).forcedCents,
      );
      expect(score.terminal.total).not.toBe(forcedLiquidationNav(initial));
      expect(recovered.readRunScore('run-killed')).toEqual(score);
      expect(recovered.readRun('run-killed')?.meta.status).toBe('failed');
      expect(() =>
        recovered.scoreRunAtStop('run-killed', 'interrupted'),
      ).toThrow(/already has a persisted score/);
    } finally {
      recovered.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('WAL mode is enabled', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-run-'));
    const dbPath = join(dir, 'run.sqlite');
    const store = openRunStore(dbPath);
    try {
      const statement = store.db.prepare('PRAGMA journal_mode');
      const row = statement.get() as {
        journal_mode: string;
      };
      expect(row.journal_mode).toBe('wal');
      statement.finalize();
      const synchronous = store.db.prepare('PRAGMA synchronous');
      try {
        const syncRow = synchronous.get() as { synchronous: number };
        expect(syncRow.synchronous).toBe(2);
      } finally {
        synchronous.finalize();
      }
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advancePhase).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(forcedLiquidationNav).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(snapshotSessionGrid).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
