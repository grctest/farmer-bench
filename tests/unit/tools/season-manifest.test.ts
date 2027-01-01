/** Season manifest observation tool. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-tools#Tool unit tests#season manifest tool]]
describe('season manifest tool', () => {
  test('reads a committed manifest and reports NOT_FOUND for an unknown season', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-manifest-tool-'));
    const seasonDir = join(dataDir, 'seasons', '~test-season');
    mkdirSync(seasonDir, { recursive: true });
    writeFileSync(
      join(seasonDir, 'manifest.json'),
      JSON.stringify({
        schemaVersion: 1,
        seasonId: 'test-season',
        generatedAt: '2026-01-01T00:00:00.000Z',
        attempts: [],
      }),
    );
    const previous = process.env['FARMBENCH_DATA_DIR'];
    process.env['FARMBENCH_DATA_DIR'] = dataDir;
    try {
      const tool = findTool('get_season_manifest');
      expect(tool).toBeDefined();
      if (tool === undefined) throw new Error('tool missing');
      const state = buildStartingState(catalog);
      const found = tool.invoke(state, { seasonId: 'test-season' });
      expect(found.code).toBe('OK');
      expect(found.data).toMatchObject({
        seasonId: 'test-season',
        manifest: { seasonId: 'test-season', attempts: [] },
      });
      const missing = tool.invoke(state, { seasonId: 'no-such-season' });
      expect(missing.code).toBe('NOT_FOUND');

      // A hand-edited attempt with a stale content hash must fail closed.
      writeFileSync(
        join(seasonDir, 'manifest.json'),
        JSON.stringify({
          schemaVersion: 1,
          seasonId: 'test-season',
          generatedAt: '2026-01-01T00:00:00.000Z',
          attempts: [
            {
              runId: 'test-season:model:seed:1',
              seasonId: 'test-season',
              provider: 'scripted',
              modelKey: 'model',
              seed: 'seed',
              outcome: 'completed',
              navCents: 123,
              contentHash: 'deadbeef',
            },
          ],
        }),
      );
      const tampered = tool.invoke(state, { seasonId: 'test-season' });
      expect(tampered.code).toBe('VALIDATION_ERROR');
    } finally {
      if (previous === undefined) delete process.env['FARMBENCH_DATA_DIR'];
      else process.env['FARMBENCH_DATA_DIR'] = previous;
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

expectTypeOf(findTool).not.toBeAny();
