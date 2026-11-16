/** Batch rollback: a failed batch leaves memory and the store in agreement. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#invoke batch rollback]]
describe('invoke batch rollback', () => {
  test('a failed batch restores state, transcript, day-logs, and snapshots', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-batch-rollback-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'batch-rollback' });
      store.createRun(
        {
          runId: 'batch-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'batch-run',
        store,
      });
      session.systems = [];
      session.expectedSystems = [];

      await invokeTool(session, 'end_phase');
      const ticksBefore = session.run.state.clock.ticks;
      const transcriptBefore = session.transcript.length;
      const dayLogsBefore = store.listDayLogs('batch-run').length;
      const snapshotsBefore = store.listSnapshots('batch-run').length;
      expect(dayLogsBefore).toBeGreaterThan(0);

      const results = await invokeBatch(session, [
        { name: 'get_observation' },
        { name: 'no_such_tool_xyz' },
      ]);
      expect(results.map((result) => result.ok)).toEqual([true, false]);
      expect(session.run.state.clock.ticks).toBe(ticksBefore);
      expect(session.transcript.length).toBe(transcriptBefore);
      expect(store.listDayLogs('batch-run')).toHaveLength(dayLogsBefore);
      expect(store.listSnapshots('batch-run')).toHaveLength(snapshotsBefore);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('rollback preserves a usable grid world for realism sessions', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-grid-rollback-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({
        seed: 'grid-rollback',
        rulesetId: 'realism_v1',
      });
      store.createRun(
        {
          runId: 'grid-rollback-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'grid-rollback-run',
        store,
      });
      await invokeTool(session, 'end_phase');
      const entry = [...session.gridWorld.store.values()][0];
      expect(entry).toBeDefined();
      expect(entry?.dirty.dirtyCount).toBeGreaterThanOrEqual(0);

      const results = await invokeBatch(session, [
        { name: 'get_observation' },
        { name: 'no_such_tool_xyz' },
      ]);
      expect(results.map((result) => result.ok)).toEqual([true, false]);

      const restored = [...session.gridWorld.store.values()][0];
      expect(restored?.dirty.dirtyCount).toBeGreaterThanOrEqual(0);
      // A failed batch with a raw structuredClone would leave a plain object
      // here and this next grid tick would throw.
      await expect(invokeTool(session, 'end_phase')).resolves.toMatchObject({
        code: 'OK',
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a successful batch keeps its transcript entries', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-batch-ok-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'batch-ok' });
      store.createRun(
        {
          runId: 'batch-ok-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'batch-ok-run',
        store,
      });
      session.systems = [];
      session.expectedSystems = [];
      const before = session.transcript.length;
      const results = await invokeBatch(session, [{ name: 'get_observation' }]);
      expect(results.map((result) => result.ok)).toEqual([true]);
      expect(session.transcript.length).toBe(before + 1);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
