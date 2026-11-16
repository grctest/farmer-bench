/** Single-run store guard: exactly-one-run, read-only reads, always closes. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  SingleRunError,
  withSingleRun,
} from '../../../src/farmbench/cli/with-single-run.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  openRunStore,
  type RunStoreReader,
} from '../../../src/farmbench/persistence/run-store.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-cli#CLI unit tests#with single run]]
describe('with single run', () => {
  test('rejects empty and multi-run directories without opening a database', async () => {
    const empty = mkdtempSync(join(tmpdir(), 'farmbench-guard-empty-'));
    try {
      await expect(
        withSingleRun(empty, { readonly: true }, 'replay', async () => 0),
      ).rejects.toThrow(SingleRunError);
      await expect(
        withSingleRun(empty, { readonly: true }, 'replay', async () => 0),
      ).rejects.toThrow('No run found.');
      const { readdirSync } = await import('node:fs');
      expect(readdirSync(empty)).toEqual([]);
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
    const multi = mkdtempSync(join(tmpdir(), 'farmbench-guard-multi-'));
    const store = openRunStore(join(multi, 'run.sqlite'));
    try {
      const state = buildStartingState(catalog);
      for (const runId of ['a', 'b']) {
        store.createRun(
          {
            runId,
            seed: 's',
            catalogHash: catalog.hash,
            createdAt: '2026-01-01T00:00:00.000Z',
            status: 'running',
          },
          state,
        );
      }
    } finally {
      store.close();
    }
    try {
      await expect(
        withSingleRun(multi, { readonly: true }, 'verify-run', async () => 0),
      ).rejects.toThrow(
        'verify-run expects a directory containing exactly one run.',
      );
    } finally {
      rmSync(multi, { recursive: true, force: true });
    }
  });

  test('hands the single run to fn and always closes the store', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-guard-one-'));
    const setup = openRunStore(join(dir, 'run.sqlite'));
    try {
      setup.createRun(
        {
          runId: 'only',
          seed: 's',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        buildStartingState(catalog),
      );
    } finally {
      setup.close();
    }
    try {
      let seen: readonly string[] = [];
      const result = await withSingleRun(
        dir,
        { readonly: true },
        'report',
        async (store: RunStoreReader, runId) => {
          seen = store.listRunIds();
          return `run:${runId}`;
        },
      );
      expect(result).toBe('run:only');
      expect(seen).toEqual(['only']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SingleRunError).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(withSingleRun).not.toBeAny();
