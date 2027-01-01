/** get_season_manifest tool reads and validates a persisted season bundle. */
import { afterEach, describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { MIN_RANKED_ATTEMPTS } from '../../../src/farmbench/runner/rankability.ts';
import {
  attemptContentHash,
  type SeasonManifestBundle,
  sealManifestContentHashes,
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

    // A populated bundle publishes counts only, with seeds redacted.
    writeFileSync(
      path,
      JSON.stringify({
        ...bundle,
        attempts: [
          {
            runId: 'run-a',
            seasonId: 'manifest-tool',
            provider: 'p',
            modelKey: 'm',
            seed: 'secret-seed-a',
            outcome: 'completed',
            navCents: 100,
          },
          {
            runId: 'run-b',
            seasonId: 'manifest-tool',
            provider: 'p',
            modelKey: 'm',
            seed: 'secret-seed-b',
            outcome: 'provider_failure',
            navCents: 0,
          },
        ],
      }),
    );
    const ranked = tool.invoke(run.state, { seasonId: 'manifest-tool' });
    expect(ranked.code).toBe('OK');
    expect((ranked.data as { rankability?: unknown }).rankability).toEqual({
      rankable: 1,
      excluded: 1,
      minRankedAttempts: MIN_RANKED_ATTEMPTS,
      rankableOutcomes: ['completed', 'bankrupt'],
    });
    expect(JSON.stringify(ranked.data)).not.toContain('secret-seed');

    writeFileSync(path, JSON.stringify({ schemaVersion: 1 }));
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'VALIDATION_ERROR',
    );
  });

  test('rejects a tampered attempt hash or archive seal', async () => {
    const dir = withTempDataDir();
    const run = await createRun({ seed: 'manifest-tool' });
    const tool = findTool('get_season_manifest');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const path = seasonManifestPath(dir, 'manifest-tool');
    const attempt = {
      runId: 'run-a',
      seasonId: 'manifest-tool',
      provider: 'p',
      modelKey: 'm',
      seed: 'secret-seed-a',
      outcome: 'completed',
      navCents: 100,
    };
    const sealedAttempt = {
      ...attempt,
      contentHash: attemptContentHash(attempt),
    };
    const sealed = {
      ...bundle,
      attempts: [sealedAttempt],
      archiveSeal: sealManifestContentHashes([sealedAttempt]),
    };
    mkdirSync(join(path, '..'), { recursive: true });

    writeFileSync(path, JSON.stringify(sealed));
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'OK',
    );

    writeFileSync(
      path,
      JSON.stringify({
        ...sealed,
        attempts: [{ ...sealedAttempt, navCents: 999 }],
      }),
    );
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'VALIDATION_ERROR',
    );

    writeFileSync(
      path,
      JSON.stringify({ ...sealed, archiveSeal: '0'.repeat(64) }),
    );
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'VALIDATION_ERROR',
    );

    // A sealed bundle whose archive file is gone is an integrity failure on
    // an existing season, not a NOT_FOUND season.
    writeFileSync(
      path,
      JSON.stringify({
        ...sealed,
        attempts: [
          {
            ...sealedAttempt,
            archivePath: join(dir, 'missing-archive.json'),
          },
        ],
        archiveContentSeal: '0'.repeat(64),
      }),
    );
    expect(tool.invoke(run.state, { seasonId: 'manifest-tool' }).code).toBe(
      'VALIDATION_ERROR',
    );
  });
});

// Compile-time type contracts.
expectTypeOf(findTool).not.toBeAny();
