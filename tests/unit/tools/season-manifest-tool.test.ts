/** get_season_manifest tool reads and validates a persisted season bundle. */
import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  type SeasonManifestBundle,
  seasonManifestPath,
} from '../../../src/farmbench/season/manifests.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const originalDataDir = process.env['FARMBENCH_DATA_DIR'];
const dirs: string[] = [];

function withTempDataDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'farmbench-manifest-tool-'));
  dirs.push(dir);
  process.env['FARMBENCH_DATA_DIR'] = dir;
  return dir;
}

afterEach(() => {
  if (originalDataDir === undefined) delete process.env['FARMBENCH_DATA_DIR'];
  else process.env['FARMBENCH_DATA_DIR'] = originalDataDir;
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

const bundle: SeasonManifestBundle = {
  schemaVersion: 1,
  seasonId: 'manifest-tool',
  generatedAt: '2026-01-01T00:00:00.000Z',
  attempts: [],
};

// @lat: [[unit-tools#Tool unit tests#get_season_manifest reads a persisted bundle]]
describe('get_season_manifest reads a persisted bundle', () => {
  test('returns OK for a valid bundle, NOT_FOUND when absent, and rejects a malformed one', async () => {
    const dir = withTempDataDir();
    const run = await createRun({ seed: 'manifest-tool' });
    const tool = findTool('get_season_manifest');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const path = seasonManifestPath(dir, 'manifest-tool');

    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'NOT_FOUND',
    );

    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, JSON.stringify(bundle));
    const ok = tool.invoke(run.state, { seasonId: 'manifest-tool' });
    expect(ok.code).toBe('OK');
    expect(
      (ok.data as { manifest: SeasonManifestBundle }).manifest.seasonId,
    ).toBe('manifest-tool');

    writeFileSync(path, JSON.stringify({ schemaVersion: 1 }));
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'VALIDATION_ERROR',
    );
  });
});

// Compile-time type contracts.
expectTypeOf(findTool).not.toBeAny();
