/** Season manifest auto-write. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import {
  readPublicationSeasonManifest,
  readSeasonManifest,
} from '../../../src/farmbench/season/manifests.ts';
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

  test('records a non-default session span and omits the default', async () => {
    const spanned = await orchestrateSeason(
      plan(['model-a']),
      () => new ScriptedProvider(() => ({ calls: [] })),
      { maxRoundsPerPhase: 1, sessionSpanDays: 7 },
    );
    expect(spanned.manifests[0]?.modelSettings?.sessionSpanDays).toBe(7);
    const defaulted = await orchestrateSeason(
      plan(['model-a']),
      () => new ScriptedProvider(() => ({ calls: [] })),
      { maxRoundsPerPhase: 1 },
    );
    expect(
      defaulted.manifests[0]?.modelSettings?.sessionSpanDays,
    ).toBeUndefined();
  }, 120_000);

  test('orchestration records invariant hub evidence on the attempt manifest', async () => {
    const result = await orchestrateSeason(
      plan(['model-a']),
      () => new ScriptedProvider(() => ({ calls: [] })),
      { maxRoundsPerPhase: 1 },
    );
    const invariant = result.manifests[0]?.invariant;
    expect(invariant).toBeDefined();
    expect(invariant?.checks).toBeGreaterThan(0);
    expect(invariant?.failures).toBe(0);
    expect(invariant?.finalVerdictsOk).toBe(true);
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

  test('orchestration rejects a non-positive or non-integer max parallel runs', async () => {
    for (const maxParallelRuns of [0, -1, 1.5, Number.POSITIVE_INFINITY]) {
      await expect(
        orchestrateSeason(plan(['model-a']), () => new ScriptedProvider([]), {
          maxParallelRuns,
        }),
      ).rejects.toThrow(/max parallel runs must be a positive safe integer/);
    }
  });

  test('orchestration rejects a non-positive or non-integer days per attempt', async () => {
    for (const daysPerAttempt of [0, -1, 1.5, Number.POSITIVE_INFINITY]) {
      await expect(
        orchestrateSeason(plan(['model-a']), () => new ScriptedProvider([]), {
          daysPerAttempt,
        }),
      ).rejects.toThrow(/days per attempt must be a positive safe integer/);
    }
  });

  test('close binds archive bytes when an archive content reader is supplied', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-content-reader-'));
    try {
      await orchestrateSeason(
        plan(['model-a']),
        () => new ScriptedProvider(() => ({ calls: [] })),
        {
          dataDir,
          maxRoundsPerPhase: 1,
          daysPerAttempt: 1,
          manifestGeneratedAt: '2026-02-01T00:00:00.000Z',
          archiveContentReader: (path) => readFile(path),
        },
      );
      const stored = await readSeasonManifest(dataDir, 'auto-season');
      expect(typeof stored.archiveContentSeal).toBe('string');
      const publication = await readPublicationSeasonManifest(
        dataDir,
        'auto-season',
      );
      expect(publication.archiveContentSeal).toBe(stored.archiveContentSeal);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a harness failure archives its run directory when a data directory is supplied', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-harness-archive-'));
    try {
      const result = await orchestrateSeason(
        plan(['model-crash']),
        () => {
          throw new Error('adapter boom');
        },
        {
          dataDir,
          maxRoundsPerPhase: 1,
          daysPerAttempt: 1,
          preflight: false,
          manifestGeneratedAt: '2026-02-01T00:00:00.000Z',
        },
      );
      expect(
        result.manifests.every(
          (manifest) => typeof manifest.archivePath === 'string',
        ),
      ).toBe(true);
      const stored = await readSeasonManifest(dataDir, 'auto-season');
      expect(
        stored.attempts.every(
          (attempt) => typeof attempt.archivePath === 'string',
        ),
      ).toBe(true);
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
expectTypeOf(readSeasonManifest).not.toBeAny();
