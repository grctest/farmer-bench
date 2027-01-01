/** Season orchestration and reporting. */
import { describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { writeRunArchiveManifest } from '../../../src/farmbench/persistence/archive.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import type { ProviderAdapter } from '../../../src/farmbench/providers/types.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import {
  readSeasonManifest,
  writeSeasonManifest,
} from '../../../src/farmbench/season/manifests.ts';
import {
  buildModelCostReports,
  medianNavByModel,
  orchestrateSeason,
} from '../../../src/farmbench/season/orchestration.ts';
import {
  buildSeasonLeaderboard,
  buildSeasonReport,
  checkSeasonAttemptArchives,
  collectSeasonEvidence,
  writeSeasonReport,
} from '../../../src/farmbench/season/reports.ts';

/** Attempts. */
function attempts(modelKeys: readonly string[]) {
  const commitment = commitSeasonSeedSet({
    seasonId: 'season-h',
    seeds: ['season-seed'],
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  return planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys,
    runCount: 1,
  });
}

/** Quiet adapter. */
function quietAdapter(): ScriptedProvider {
  return new ScriptedProvider(() => ({ calls: [] }));
}

// @lat: [[unit-season#Season unit tests#season orchestration and reporting]]
describe('season orchestration and reporting', () => {
  test('executes the declared matrix and persists manifests, leaderboard and costs', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-season-'));
    try {
      const planned = attempts(['model-a', 'model-b']);
      const adapters = new Map<string, ProviderAdapter>([
        ['model-a', quietAdapter()],
        ['model-b', quietAdapter()],
      ]);
      const result = await orchestrateSeason(
        planned,
        (modelKey) => {
          const adapter = adapters.get(modelKey);
          if (adapter === undefined) throw new Error('missing adapter');
          return adapter;
        },
        { maxRoundsPerPhase: 1, maxParallelRuns: 2 },
      );
      expect(result.manifests).toHaveLength(2);
      expect(
        result.attempts.every((attempt) => attempt.status === 'completed'),
      ).toBe(true);
      expect(result.manifests[0]).toMatchObject({
        provider: 'scripted',
        failureClass: null,
      });
      expect(typeof result.manifests[0]?.promptTemplateHash).toBe('string');
      expect(result.manifests[0]?.score.outcome).toBe('completed');
      expect(result.manifests[0]?.usage.totalTokens).toBeGreaterThan(0);
      // A one-run model is below the ranked-attempt minimum, and the median
      // map says so instead of publishing a bare number.
      expect(
        result.medianNavCentsByModel[JSON.stringify(['scripted', 'model-a'])],
      ).toMatchObject({ runCount: 1, smallSample: true });

      const manifestPath = await writeSeasonManifest(
        dataDir,
        'season-h',
        result.manifests,
      );
      expect(manifestPath).toContain('manifest.json');
      const readBack = await readSeasonManifest(dataDir, 'season-h');
      expect(readBack.attempts).toHaveLength(2);

      const leaderboard = buildSeasonLeaderboard(result.manifests);
      expect(leaderboard.entries).toHaveLength(2);
      expect(leaderboard.entries[0]?.rank).toBe(1);

      const report = buildSeasonReport(result.manifests, {
        priceCentsPerToken: 0.01,
        generatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(report.totals.runCount).toBe(2);
      expect(report.totals.failed).toBe(0);
      expect(report.modelCosts).toHaveLength(2);
      expect(report.totals.estimatedCostCents).not.toBeNull();
      const reportPath = join(dataDir, 'season-report.json');
      await writeSeasonReport(reportPath, report, undefined, {
        attempts: result.attempts,
      });
      await expect(
        writeSeasonReport(join(dataDir, 'no-attempts.json'), report),
      ).rejects.toThrow(/requires the season attempts/);
      expect(JSON.parse(await Bun.file(reportPath).text())).toMatchObject({
        schemaVersion: 1,
        seasonId: 'season-h',
      });
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('writeSeasonReport refuses a required stale rule-change rerun', async () => {
    const planned = attempts(['model-rerun']);
    const result = await orchestrateSeason(planned, () => quietAdapter(), {
      maxRoundsPerPhase: 1,
    });
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-season-rerun-'));
    try {
      const report = buildSeasonReport(result.manifests, {
        generatedAt: '2026-01-02T00:00:00.000Z',
      });
      const stale = {
        required: true,
        errataRequiresRerun: false,
        fresh: [],
        stale: [{ runId: 'old-run', seed: '1' }],
        pass: false,
      } as const;
      await expect(
        writeSeasonReport(join(dataDir, 'stale.json'), report, undefined, {
          attempts: result.attempts,
          ruleChangeRerun: stale,
        }),
      ).rejects.toThrow(/rule-change rerun/);
      // A caller that builds the report with the failing decision but forgets
      // the write option is still refused.
      const recorded = buildSeasonReport(result.manifests, {
        generatedAt: '2026-01-02T00:00:00.000Z',
        ruleChangeRerun: stale,
      });
      await expect(
        writeSeasonReport(join(dataDir, 'recorded.json'), recorded, undefined, {
          attempts: result.attempts,
        }),
      ).rejects.toThrow(/rule-change rerun/);
      const fresh = {
        required: true,
        errataRequiresRerun: false,
        fresh: [{ runId: 'old-run', seed: '1' }],
        stale: [],
        pass: true,
      } as const;
      await expect(
        writeSeasonReport(join(dataDir, 'fresh.json'), report, undefined, {
          attempts: result.attempts,
          ruleChangeRerun: fresh,
        }),
      ).resolves.toContain('fresh.json');
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('executed manifests carry content hashes that seal the bundle', async () => {
    const planned = attempts(['model-seal']);
    const result = await orchestrateSeason(planned, () => quietAdapter(), {
      maxRoundsPerPhase: 1,
    });
    expect(result.manifests).toHaveLength(1);
    expect(result.manifests[0]?.contentHash).toMatch(/^[0-9a-f]{64}$/);
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-season-seal-'));
    try {
      const path = await writeSeasonManifest(
        dataDir,
        'season-h',
        result.manifests,
      );
      expect(path).toContain('manifest.json');
      const readBack = await readSeasonManifest(dataDir, 'season-h');
      expect(readBack.archiveSeal).toMatch(/^[0-9a-f]{64}$/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('automated archive checks verify every season run without re-executing', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-season-arch-'));
    try {
      const { mkdirSync, writeFileSync } = await import('node:fs');
      const directory = join(root, 'attempt-1');
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, 'run.sqlite'), 'saved');
      await writeRunArchiveManifest(directory, 'attempt-1');
      const checked = await checkSeasonAttemptArchives([
        {
          runId: 'attempt-1',
          directory,
          requiredRecordsPresent: true,
          reportMatchesSavedScore: true,
        },
      ]);
      expect(checked.pass).toBe(true);
      expect(checked.failures).toEqual([]);
      const missing = await checkSeasonAttemptArchives([
        { runId: 'ghost', directory: join(root, 'absent') },
      ]);
      expect(missing.pass).toBe(false);
      expect(missing.failures).toEqual(['ghost']);
      const evidence = await collectSeasonEvidence([
        {
          runId: 'attempt-1',
          directory,
          requiredRecordsPresent: true,
          reportMatchesSavedScore: true,
        },
      ]);
      expect(evidence.exploits.confirmedScoreBreaking).toBe(0);
      expect(evidence.dominance.obviousRiskFreeDominant).toBe(false);
      expect(evidence.pass).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);

  test('report hashing projects non-plain manifest fields to plain JSON', async () => {
    const planned = attempts(['model-plain']);
    const result = await orchestrateSeason(planned, () => quietAdapter(), {
      maxRoundsPerPhase: 1,
    });
    class NonPlainSettings {
      readonly toolMode = 'session' as const;
    }
    const matcherLike = Object.assign(Object.create({ matcher: true }), {});
    const manifests = result.manifests.map((manifest) => ({
      ...manifest,
      promptTemplateHash: matcherLike as unknown as string,
      modelSettings: new NonPlainSettings(),
    }));
    const report = buildSeasonReport(manifests, {
      generatedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(report.totals.runCount).toBe(1);
    expect(report.leaderboard?.entries).toHaveLength(1);
    // The ranked board is official; the all-attempts view is an audit board.
    expect(report.boards?.leaderboard?.board).toBe('official');
    expect(report.boards?.allAttemptsLeaderboard?.board).toBe('audit');
    // A run-config drift inside one model group refuses to merge medians.
    const baseManifest = result.manifests[0];
    if (baseManifest === undefined) throw new TypeError('missing manifest');
    const identity = {
      horizonDays: 365,
      sessionSpanDays: 1,
      difficulty: 'standard',
      observability: 'full',
      perturbation: null,
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
    } as const;
    expect(() =>
      buildSeasonLeaderboard([
        { ...baseManifest, runId: 'drift-a', runConfigIdentity: identity },
        {
          ...baseManifest,
          runId: 'drift-b',
          runConfigIdentity: { ...identity, rulesHash: 'other' },
        },
      ]),
    ).toThrow(/adapter-drifted/);
  }, 120_000);

  test('records provider failure once at stop-point NAV and never retries', async () => {
    const failing = new ScriptedProvider([
      { error: { code: 'RATE_LIMIT', message: 'quota exhausted' } },
    ]);
    const planned = attempts(['model-fail']);
    const result = await orchestrateSeason(planned, () => failing, {
      maxRoundsPerPhase: 1,
    });
    expect(failing.invocations).toBe(1);
    expect(result.manifests[0]).toMatchObject({
      outcome: 'provider_failure',
      failureClass: 'provider_failure',
      navBasis: 'forced',
      excludedFromRanking: true,
    });
    // Failed attempts report the forced terminal NAV, not the opening mark.
    expect(result.manifests[0]?.navCents).toBe(
      result.manifests[0]?.score.terminal.total,
    );
    expect(result.manifests[0]?.score.profitCents).toBe(
      (result.manifests[0]?.score.terminal.total ?? 0) -
        (result.manifests[0]?.score.opening.total ?? 0),
    );
    expect(result.attempts[0]).toMatchObject({
      status: 'failed',
      failureClass: 'provider_failure',
      archivePath: 'season-h:model-fail:season-seed:1',
    });
    // Failed attempts are preserved for audit but never enter the ranked
    // median map. The manifest remains the source of stop-point NAV.
    expect(
      result.medianNavCentsByModel[JSON.stringify(['scripted', 'model-fail'])],
    ).toBeUndefined();
    expect(result.manifests[0]?.navCents).toBe(
      result.manifests[0]?.score.terminal.total,
    );
  }, 120_000);

  test('two providers serving the same model name never merge medians or costs', async () => {
    const planned = attempts(['model-shared']);
    const result = await orchestrateSeason(planned, () => quietAdapter(), {
      maxRoundsPerPhase: 1,
    });
    const base = result.manifests[0];
    if (base === undefined) throw new TypeError('missing manifest');
    const withProvider = (
      provider: string,
      forcedNav: number,
      suffix: string,
    ) => ({
      ...base,
      runId: `${base.runId}-${suffix}`,
      provider,
      modelKey: 'shared-model',
      score: {
        ...base.score,
        terminal: { ...base.score.terminal, total: forcedNav },
        ...(base.score.terminalBases === undefined
          ? {}
          : {
              terminalBases: {
                ...base.score.terminalBases,
                forced: {
                  ...base.score.terminalBases.forced,
                  total: forcedNav,
                },
              },
            }),
      },
    });
    const manifests = [
      withProvider('openrouter', 1200, 'a'),
      withProvider('opencode', 9250, 'b'),
    ];
    const medians = medianNavByModel(manifests);
    expect(
      medians[JSON.stringify(['openrouter', 'shared-model'])],
    ).toMatchObject({ value: 1200, runCount: 1 });
    expect(medians[JSON.stringify(['opencode', 'shared-model'])]).toMatchObject(
      { value: 9250, runCount: 1 },
    );
    const costs = buildModelCostReports(manifests, 2);
    expect(
      costs.map((row) => `${row.provider}/${row.modelKey}`).sort(),
    ).toEqual(['opencode/shared-model', 'openrouter/shared-model']);
    expect(costs.every((row) => row.runCount === 1)).toBe(true);
    expect(costs.every((row) => row.medianNavCents !== undefined)).toBe(true);
    expect(
      buildModelCostReports(manifests).every(
        (row) => row.estimatedCostCents === null,
      ),
    ).toBe(true);
    expect(() => buildModelCostReports(manifests, -1)).toThrow(RangeError);
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(buildSeasonLeaderboard).not.toBeAny();
expectTypeOf(buildSeasonReport).not.toBeAny();
expectTypeOf(checkSeasonAttemptArchives).not.toBeAny();
expectTypeOf(collectSeasonEvidence).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(readSeasonManifest).not.toBeAny();
expectTypeOf(writeRunArchiveManifest).not.toBeAny();
expectTypeOf(writeSeasonManifest).not.toBeAny();
expectTypeOf(writeSeasonReport).not.toBeAny();
