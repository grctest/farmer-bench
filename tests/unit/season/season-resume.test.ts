/** Season resume: terminal progress records are reusable without re-running. */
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
import { orchestrateSeason } from '../../../src/farmbench/season/orchestration.ts';
import { readSeasonProgress } from '../../../src/farmbench/season/progress.ts';

// @lat: [[unit-season#Season unit tests#season resume]]
describe('season resume', () => {
  test('reuses completed attempts from the progress journal', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-'));
    try {
      const commitment = commitSeasonSeedSet({
        seasonId: 'resume-season',
        seeds: ['resume-seed'],
        committedAtIso: '2026-01-01T00:00:00.000Z',
      });
      const attempts = planSeasonAttempts({
        seasonId: commitment.seasonId,
        seeds: commitment.seeds,
        modelKeys: ['model'],
        runCount: 1,
      });
      const firstProvider = new ScriptedProvider(() => ({ calls: [] }));
      const first = await orchestrateSeason(attempts, () => firstProvider, {
        dataDir,
        daysPerAttempt: 1,
        maxRoundsPerPhase: 1,
        preflight: false,
        manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(first.manifests).toHaveLength(1);
      expect(
        (await readSeasonProgress(dataDir, 'resume-season')).some(
          (event) => event.status === 'completed',
        ),
      ).toBe(true);

      const secondProvider = new ScriptedProvider(() => ({ calls: [] }));
      const second = await orchestrateSeason(attempts, () => secondProvider, {
        dataDir,
        daysPerAttempt: 1,
        maxRoundsPerPhase: 1,
        preflight: false,
        resume: true,
        manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(secondProvider.invocations).toBe(0);
      expect(second.manifests).toHaveLength(1);
      expect(second.manifests[0]?.runId).toBe(first.manifests[0]?.runId);
      expect(second.progressErrors ?? []).toEqual([]);

      await expect(
        orchestrateSeason(
          attempts,
          () => new ScriptedProvider(() => ({ calls: [] })),
          {
            dataDir,
            daysPerAttempt: 1,
            maxRoundsPerPhase: 1,
            preflight: false,
            resume: true,
            sessionSpanDays: 30,
            manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
          },
        ),
      ).rejects.toThrow(/session span/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(readSeasonProgress).not.toBeAny();
