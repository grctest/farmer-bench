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
      inspected.store.close();

      finishRun(opened.store, 'run-1');
      expect(opened.store.readRun('run-1')?.meta.status).toBe('completed');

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
      markRunFailed(opened2.store, 'run-2');
      expect(opened2.store.readRun('run-2')?.meta.status).toBe('failed');
      await opened2.lock.release();
      opened2.store.close();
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
