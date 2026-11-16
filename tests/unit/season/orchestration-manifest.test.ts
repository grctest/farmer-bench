/** Season manifest auto-write. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import { readSeasonManifest } from '../../../src/farmbench/season/manifests.ts';
import { orchestrateSeason } from '../../../src/farmbench/season/orchestration.ts';

/** Plan. */
function plan(modelKeys: readonly string[]) {
  const commitment = commitSeasonSeedSet({
    seasonId: 'auto-season',
    seeds: ['auto-seed'],
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  return planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys,
    runCount: 1,
  });
}

// @lat: [[unit-season#Season unit tests#season manifest auto-write]]
describe('season manifest auto-write', () => {
  test('orchestration persists the manifest when a data directory is provided', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-auto-manifest-'));
    try {
      const result = await orchestrateSeason(
        plan(['model-a']),
        () => {
          return new ScriptedProvider(() => ({ calls: [] }));
        },
        {
          dataDir,
          maxRoundsPerPhase: 1,
          manifestGeneratedAt: '2026-02-01T00:00:00.000Z',
        },
      );
      expect(result.manifestPath).toContain('manifest.json');
      const stored = await readSeasonManifest(dataDir, 'auto-season');
      expect(stored.generatedAt).toBe('2026-02-01T00:00:00.000Z');
      expect(stored.attempts.map((attempt) => attempt.runId)).toEqual([
        'auto-season:model-a:auto-seed:1',
      ]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('orchestration leaves the manifest alone without a data directory', async () => {
    const result = await orchestrateSeason(
      plan(['model-a']),
      () => {
        return new ScriptedProvider(() => ({ calls: [] }));
      },
      { maxRoundsPerPhase: 1 },
    );
    expect(result.manifestPath).toBeNull();
  }, 120_000);

  test('orchestration rejects automatic manifests for an empty matrix', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-auto-empty-'));
    try {
      await expect(
        orchestrateSeason([], () => new ScriptedProvider([]), { dataDir }),
      ).rejects.toThrow(/no attempts were declared/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(readSeasonManifest).not.toBeAny();
