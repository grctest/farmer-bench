/** Season resume: terminal progress records are reusable without re-running. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import { recordHarnessFailure } from '../../../src/farmbench/season/attempt.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import { orchestrateSeason } from '../../../src/farmbench/season/orchestration.ts';
import {
  appendSeasonProgress,
  readSeasonProgress,
  seasonProgressPath,
} from '../../../src/farmbench/season/progress.ts';

function attemptsFor(seasonId: string) {
  const commitment = commitSeasonSeedSet({
    seasonId,
    seeds: ['resume-seed'],
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  return planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys: ['model'],
    runCount: 1,
  });
}

function attemptsWithSeeds(seasonId: string, seeds: readonly string[]) {
  const commitment = commitSeasonSeedSet({
    seasonId,
    seeds,
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  return planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys: ['model'],
    runCount: 1,
  });
}

async function firstSeason(dataDir: string, seasonId: string): Promise<void> {
  await orchestrateSeason(
    attemptsFor(seasonId),
    () => new ScriptedProvider(() => ({ calls: [] })),
    {
      dataDir,
      daysPerAttempt: 1,
      maxRoundsPerPhase: 1,
      preflight: false,
      manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
    },
  );
}

async function resume(
  dataDir: string,
  seasonId: string,
  overrides: Parameters<typeof orchestrateSeason>[2] = {},
) {
  return orchestrateSeason(
    attemptsFor(seasonId),
    () => new ScriptedProvider(() => ({ calls: [] })),
    {
      dataDir,
      daysPerAttempt: 1,
      maxRoundsPerPhase: 1,
      preflight: false,
      resume: true,
      manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
      ...overrides,
    },
  );
}

async function rewriteCompletedManifest(
  dataDir: string,
  seasonId: string,
  update: (event: Record<string, unknown>) => void,
): Promise<void> {
  const path = seasonProgressPath(dataDir, seasonId);
  const events = (await readFile(path, 'utf8'))
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  const completed = events.find(
    (event) =>
      event['status'] === 'completed' && event['manifest'] !== undefined,
  );
  if (completed === undefined) throw new Error('missing completed manifest');
  update(completed);
  await writeFile(
    path,
    `${events.map((event) => JSON.stringify(event)).join('\n')}\n`,
    'utf8',
  );
}

// @lat: [[unit-season#Season unit tests#season resume]]
describe('season resume', () => {
  test('reuses completed attempts from the progress journal', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-'));
    try {
      const attempts = attemptsFor('resume-season');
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
      expect(second.manifests[0]?.runConfigIdentity?.horizonDays).toBe(1);
      expect(second.manifests[0]?.runConfigIdentity?.sessionSpanDays).toBe(1);
      expect(second.progressErrors ?? []).toEqual([]);

      await expect(
        resume(dataDir, 'resume-season', { daysPerAttempt: 2 }),
      ).rejects.toThrow(/horizonDays/);
      await expect(
        resume(dataDir, 'resume-season', { difficulty: 'hard' }),
      ).rejects.toThrow(/difficulty/);
      await expect(
        resume(dataDir, 'resume-season', { observability: 'noisy' }),
      ).rejects.toThrow(/observability/);
      await expect(
        resume(dataDir, 'resume-season', { perturbation: 'reworded' }),
      ).rejects.toThrow(/perturbation/);
      await expect(
        resume(dataDir, 'resume-season', { sessionSpanDays: 30 }),
      ).rejects.toThrow(/sessionSpanDays/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a foreign, unsealed or cross-season journal manifest cannot resume', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-tamper-'));
    try {
      await firstSeason(dataDir, 'tamper-season');
      const path = seasonProgressPath(dataDir, 'tamper-season');
      const original = await readFile(path, 'utf8');
      await rewriteCompletedManifest(dataDir, 'tamper-season', (event) => {
        (event['manifest'] as Record<string, unknown>)['runId'] = 'foreign-run';
      });
      await expect(resume(dataDir, 'tamper-season')).rejects.toThrow(/run id/);
      await writeFile(path, original, 'utf8');

      await rewriteCompletedManifest(dataDir, 'tamper-season', (event) => {
        (event['manifest'] as Record<string, unknown>)['seasonId'] =
          'another-season';
      });
      await expect(resume(dataDir, 'tamper-season')).rejects.toThrow(
        /another season/,
      );
      await writeFile(path, original, 'utf8');

      await rewriteCompletedManifest(dataDir, 'tamper-season', (event) => {
        delete (event['manifest'] as Record<string, unknown>)['contentHash'];
      });
      await expect(resume(dataDir, 'tamper-season')).rejects.toThrow(
        /Missing content hash/,
      );
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a harness-failure manifest without model settings still pins session span', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-harness-'));
    try {
      const catalog = await loadCatalogBundle();
      const attempt = attemptsFor('harness-span-season')[0];
      if (attempt === undefined) throw new TypeError('missing attempt');
      const manifest = await recordHarnessFailure(
        attempt,
        new Error('harness boom'),
        { daysPerAttempt: 1, maxRoundsPerPhase: 1, preflight: false },
        catalog,
      );
      expect(manifest.failureClass).toBe('harness_error');
      expect(manifest.modelSettings).toBeUndefined();
      expect(manifest.runConfigIdentity?.sessionSpanDays).toBe(1);
      await appendSeasonProgress(dataDir, {
        seasonId: attempt.seasonId,
        runId: attempt.runId,
        status: 'failed',
        manifest,
      });
      await expect(
        resume(dataDir, 'harness-span-season', { sessionSpanDays: 30 }),
      ).rejects.toThrow(/sessionSpanDays/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);
  test('resume without a data directory is rejected rather than starting fresh', async () => {
    await expect(
      orchestrateSeason(
        attemptsFor('resume-no-dir'),
        () => new ScriptedProvider(() => ({ calls: [] })),
        { resume: true, maxRoundsPerPhase: 1, preflight: false },
      ),
    ).rejects.toThrow(/requires a data directory/);
  }, 120_000);

  test('resuming with a reordered committed seed set fails closed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-seeds-'));
    try {
      await orchestrateSeason(
        attemptsWithSeeds('resume-seed-order', ['seed-a', 'seed-b']),
        () => new ScriptedProvider(() => ({ calls: [] })),
        {
          dataDir,
          daysPerAttempt: 1,
          maxRoundsPerPhase: 1,
          preflight: false,
          manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
        },
      );
      await expect(
        orchestrateSeason(
          attemptsWithSeeds('resume-seed-order', ['seed-b', 'seed-a']),
          () => new ScriptedProvider(() => ({ calls: [] })),
          {
            dataDir,
            daysPerAttempt: 1,
            maxRoundsPerPhase: 1,
            preflight: false,
            resume: true,
            manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
          },
        ),
      ).rejects.toThrow(/cannot reseed/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('conflicting duplicate terminal progress records fail closed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-dup-'));
    try {
      const catalog = await loadCatalogBundle();
      const attempt = attemptsFor('dup-season')[0];
      if (attempt === undefined) throw new TypeError('missing attempt');
      const options = {
        daysPerAttempt: 1,
        maxRoundsPerPhase: 1,
        preflight: false,
      } as const;
      const first = await recordHarnessFailure(
        attempt,
        new Error('first failure'),
        options,
        catalog,
      );
      const second = await recordHarnessFailure(
        attempt,
        new Error('second failure'),
        options,
        catalog,
      );
      await appendSeasonProgress(dataDir, {
        seasonId: attempt.seasonId,
        runId: attempt.runId,
        status: 'failed',
        manifest: first,
      });
      await appendSeasonProgress(dataDir, {
        seasonId: attempt.seasonId,
        runId: attempt.runId,
        status: 'failed',
        manifest: second,
      });
      await expect(resume(dataDir, 'dup-season')).rejects.toThrow(
        /Conflicting duplicate terminal/,
      );
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a terminal progress write failure fails the season instead of resuming blind', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-resume-journal-'));
    try {
      const seasonId = 'journal-fail-season';
      mkdirSync(seasonProgressPath(dataDir, seasonId), { recursive: true });
      await expect(
        orchestrateSeason(
          attemptsFor(seasonId),
          () => new ScriptedProvider(() => ({ calls: [] })),
          {
            dataDir,
            daysPerAttempt: 1,
            maxRoundsPerPhase: 1,
            preflight: false,
          },
        ),
      ).rejects.toThrow(/Failed to persist season progress/);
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
