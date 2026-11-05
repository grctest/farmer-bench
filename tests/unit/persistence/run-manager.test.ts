import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createManagedRun,
  finishRun,
  inspectRun,
  markRunFailed,
} from '../../../src/farmbench/persistence/run-manager.ts';

const catalog = await loadCatalogBundle();

describe('run manager', () => {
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

      finishRun(opened.store, 'run-1');
      expect(opened.store.readRun('run-1')?.meta.status).toBe('completed');
      expect(opened.store.readRunScore('run-1')?.outcome).toBe('completed');
      expect(finishRun(opened.store, 'run-1').outcome).toBe('completed');

      await opened.lock.release();
      opened.store.close();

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
      markRunFailed(opened2.store, 'run-2');
      expect(opened2.store.readRun('run-2')?.meta.status).toBe('failed');
      expect(opened2.store.readRunScore('run-2')?.outcome).toBe(
        'agent_failure',
      );
      await opened2.lock.release();
      opened2.store.close();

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
