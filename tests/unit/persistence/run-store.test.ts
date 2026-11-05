import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';

const catalog = await loadCatalogBundle();

describe('run store persistence', () => {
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
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
