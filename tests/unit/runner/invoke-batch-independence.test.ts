/** Batch independence: one rejected call never discards the others' effects. */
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

// @lat: [[unit-runner#Runner unit tests#invoke batch independence]]
describe('invoke batch independence', () => {
  test('a rejected call does not discard the batch successes', async () => {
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
      // The rejected call fails alone: no rollback of the successful call.
      expect(session.run.state.clock.ticks).toBe(ticksBefore);
      expect(session.transcript.length).toBe(transcriptBefore + 2);
      expect(store.listDayLogs('batch-run')).toHaveLength(dayLogsBefore);
      expect(store.listSnapshots('batch-run')).toHaveLength(snapshotsBefore);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a mixed batch leaves the grid world usable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-grid-rollback-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'grid-rollback' });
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
      // The mixed batch leaves the grid world in a state the next tick can use.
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

  test('an isolated failed certification exam commits its fee and cooldown', async () => {
    const run = await createRun({ seed: 'batch-certification-failure' });
    const examWorker = {
      id: 'W-BATCH-CERT',
      role: 'field' as const,
      skill: 0,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        labour: {
          workers: [...(run.state.labour?.workers ?? []), examWorker],
          wagesPayableCents: run.state.labour?.wagesPayableCents ?? 0,
        },
      },
    });
    const cashBefore = session.run.state.finance.cashCents;
    const examCall = {
      name: 'manage_workforce',
      args: {
        action: 'certify',
        workerId: examWorker.id,
        certification: 'sprayer_applicator',
      },
    };
    const mixed = await invokeBatch(session, [
      examCall,
      { name: 'get_observation' },
    ]);
    expect(mixed[0]?.data).toMatchObject({ isolatedCallRequired: true });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    const result = await invokeBatch(session, [examCall]);
    expect(result[0]?.code).toBe('CERT_EXAM_FAILED');
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      session.run.state.workerSeams?.find(
        (seam) => seam.workerId === examWorker.id,
      )?.certAttempts,
    ).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
