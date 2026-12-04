/** Run manager. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runResultFilePath } from '../../../src/farmbench/persistence/run-directory.ts';
import {
  createManagedRun,
  failManagedRun,
  finishManagedRun,
  inspectRun,
  reconcileManagedRunResult,
} from '../../../src/farmbench/persistence/run-manager.ts';
import { loadRunResultRecords } from '../../../src/farmbench/runner/results.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-persistence#Persistence unit tests#run manager]]
describe('run manager', () => {
  test('managed-run close is repeatable and releases the writer lock', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-close-'));
    try {
      const state = buildStartingState(catalog);
      const opened = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-close',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      await opened.close();
      await opened.close();
      const reopened = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-close-reopened',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      await reopened.close();
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('creates, inspects, finishes, and marks failed runs', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-data-'));
    try {
      const state = buildStartingState(catalog);
      const opened = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-1',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      expect(opened.directory).toContain('run-1');
      const loaded = opened.store.readRun('run-1');
      expect(loaded?.meta.status).toBe('running');

      const inspected = inspectRun(
        { dataDir },
        { provider: 'test', modelKey: 'model', runId: 'run-1' },
      );
      expect(inspected.store.readRun('run-1')?.meta.runId).toBe('run-1');
      expect(() =>
        inspected.store.db.exec(
          "UPDATE run_meta SET status = 'failed' WHERE run_id = 'run-1'",
        ),
      ).toThrow(/readonly|read-only/i);
      expect(opened.store.readRun('run-1')?.meta.status).toBe('running');
      inspected.store.close();

      const completedResult = await finishManagedRun(
        { dataDir },
        opened,
        'season-1',
      );
      expect(completedResult).toMatchObject({
        seasonId: 'season-1',
        runId: 'run-1',
        provider: 'test',
        modelKey: 'model',
        score: { outcome: 'completed' },
      });
      expect(opened.store.readRun('run-1')?.meta.status).toBe('completed');
      expect(opened.store.readRunScore('run-1')?.outcome).toBe('completed');
      expect(await finishManagedRun({ dataDir }, opened, 'season-1')).toEqual(
        completedResult,
      );
      expect(await loadRunResultRecords(dataDir, 'season-1')).toEqual([
        completedResult,
      ]);

      await opened.lock.release();
      opened.store.close();
      const scoreCardPath = runResultFilePath(dataDir, opened.identity);
      await unlink(scoreCardPath);
      expect(
        await reconcileManagedRunResult(
          { dataDir },
          { ...opened.identity, seasonId: 'season-1' },
        ),
      ).toEqual(completedResult);
      expect(await loadRunResultRecords(dataDir, 'season-1')).toEqual([
        completedResult,
      ]);

      // failed run
      const opened2 = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-2',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      opened2.store.beginInferenceRequest(
        'run-2',
        'unfinished-request',
        '2026-01-01T00:00:00.000Z',
      );
      const failedResult = await failManagedRun(
        { dataDir },
        opened2,
        'season-1',
      );
      expect(opened2.store.readRun('run-2')?.meta.status).toBe('failed');
      expect(opened2.store.readRunScore('run-2')?.outcome).toBe(
        'agent_failure',
      );
      expect(failedResult.score.outcome).toBe('agent_failure');
      await opened2.lock.release();
      opened2.store.close();
      expect(await loadRunResultRecords(dataDir, 'season-1')).toHaveLength(2);

      const failedInspection = inspectRun(
        { dataDir },
        { provider: 'test', modelKey: 'model', runId: 'run-2' },
      );
      expect(failedInspection.store.readRun('run-2')?.meta.status).toBe(
        'failed',
      );
      expect(
        failedInspection.store.listIncompleteInferenceRequests('run-2'),
      ).toHaveLength(1);
      expect(() =>
        failedInspection.store.db.exec(
          "UPDATE inference_request SET status = 'completed' WHERE request_id = 'unfinished-request'",
        ),
      ).toThrow(/readonly|read-only/i);
      failedInspection.store.close();
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('finishManagedRun carries usage evidence onto the result card', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-data-'));
    try {
      const state = buildStartingState(catalog);
      const opened = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-evidence',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      const result = await finishManagedRun(
        { dataDir },
        opened,
        'season-evidence',
        undefined,
        {
          usage: {
            promptTokens: 10,
            completionTokens: 5,
            totalTokens: 15,
          },
        },
      );
      expect(result.usage).toEqual({
        promptTokens: 10,
        completionTokens: 5,
        totalTokens: 15,
      });
      await opened.lock.release();
      opened.store.close();
      expect(await loadRunResultRecords(dataDir, 'season-evidence')).toEqual([
        result,
      ]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('concurrent writer is refused', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-data-'));
    try {
      const state = buildStartingState(catalog);
      const opened = await createManagedRun(
        { dataDir },
        {
          provider: 'test',
          modelKey: 'model',
          runId: 'run-3',
          seed: 'seed',
          catalogHash: catalog.hash,
          state,
        },
      );
      await expect(
        createManagedRun(
          { dataDir },
          {
            provider: 'test',
            modelKey: 'model',
            runId: 'run-3',
            seed: 'seed',
            catalogHash: catalog.hash,
            state,
          },
        ),
      ).rejects.toThrow(/locked/);
      await opened.lock.release();
      opened.store.close();
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createManagedRun).not.toBeAny();
expectTypeOf(failManagedRun).not.toBeAny();
expectTypeOf(finishManagedRun).not.toBeAny();
expectTypeOf(inspectRun).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(loadRunResultRecords).not.toBeAny();
expectTypeOf(reconcileManagedRunResult).not.toBeAny();
expectTypeOf(runResultFilePath).not.toBeAny();
