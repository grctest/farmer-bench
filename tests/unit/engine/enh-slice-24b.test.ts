/** Batch slice 24b: season evidence, errata and publication-path fixes. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashCatalogProvenance } from '../../../src/farmbench/catalog/loader.ts';
import { NO_ACTION_POLICY } from '../../../src/farmbench/runner/failure-classification.ts';
import { createRunResultRecord } from '../../../src/farmbench/runner/results.ts';
import { DEFAULT_STANCE } from '../../../src/farmbench/runner/stance.ts';
import type { SeasonModelAttempt } from '../../../src/farmbench/season/manager.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';
import {
  buildSeasonLeaderboard,
  buildSeasonReport,
  type SeasonReport,
  seasonArchiveEvidenceInputs,
  seasonErrataAnnotations,
  writeSeasonReport,
} from '../../../src/farmbench/season/reports.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-24b]]
const SEASON = 'season-24b';

function score(total: number) {
  const nav = {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
  return {
    opening: nav,
    terminal: nav,
    openingBases: { holding: nav, forced: nav },
    terminalBases: { holding: nav, forced: nav },
    profitCents: 0,
    profitable: false,
    outcome: 'completed' as const,
  };
}

function manifest(overrides: Partial<AttemptManifest> = {}): AttemptManifest {
  const runScore = score(1000);
  return {
    runId: 'run-a',
    seasonId: SEASON,
    provider: 'mock',
    modelKey: 'model-a',
    seed: 'seed-24b',
    outcome: 'completed',
    failureClass: null,
    score: runScore,
    navCents: runScore.terminal.total,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: runScore.opening.total,
    stateHash: 'state-24b',
    transcriptRounds: 1,
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 1,
    stance: DEFAULT_STANCE,
    inspectionProbability: 0.25,
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'prompt-24b',
    noActionResponses: 0,
    malformedResponses: 0,
    modelSettings: { toolMode: 'session' },
    ...overrides,
  };
}

function attempt(
  overrides: Partial<SeasonModelAttempt> = {},
): SeasonModelAttempt {
  return {
    runId: 'run-a',
    seasonId: SEASON,
    modelKey: 'model-a',
    seed: 'seed-24b',
    seedIndex: 0,
    runNumber: 1,
    status: 'completed',
    ...overrides,
  };
}

function seasonReport(overrides: Partial<SeasonReport> = {}): SeasonReport {
  const board = buildSeasonLeaderboard([manifest()]);
  return {
    schemaVersion: 1,
    seasonId: SEASON,
    generatedAt: '2026-01-01T00:00:00.000Z',
    leaderboard: board,
    allAttemptsLeaderboard: board,
    modelCosts: [],
    failures: {},
    noActionPolicy: NO_ACTION_POLICY,
    totals: {
      runCount: 1,
      completed: 1,
      failed: 0,
      excludedFromRanking: 0,
      promptTokens: 10,
      completionTokens: 5,
      totalTokens: 15,
      latencyMs: 1,
      transcriptRounds: 1,
      estimatedCostCents: null,
      noActionResponses: 0,
      malformedResponses: 0,
      providerRetries: 0,
      requestCount: 0,
    },
    navAudits: [],
    catalogProvenance: hashCatalogProvenance(),
    ...overrides,
  };
}

describe('slice 24b: season publication minimum', () => {
  test('RANK-01 the primary board refuses a small ranked sample when publishing', () => {
    expect(() =>
      buildSeasonLeaderboard([manifest()], { publication: true }),
    ).toThrow(/fewer than 5 ranked attempts/);
  });

  test('RANK-01 a five-run board still publishes and the audit view stays annotated', () => {
    // Five replicates of one committed seed are five independent samples.
    const five = Array.from({ length: 5 }, (_, index) =>
      manifest({ runId: `run-${index}`, runNumber: index + 1 }),
    );
    const board = buildSeasonLeaderboard(five, { publication: true });
    expect(board.entries).toHaveLength(1);
    expect(board.entries[0]?.runCount).toBe(5);
    expect(board.entries[0]?.smallSample).toBeUndefined();
    expect(board.entries[0]?.rankedSampleCount).toBe(5);
    const audit = buildSeasonLeaderboard([manifest()], {
      includeExcluded: true,
    });
    expect(audit.entries[0]?.smallSample).toBe(true);
  });

  test('RANK-01 the season report enforces publication only when asked', () => {
    expect(() =>
      buildSeasonReport([manifest()], { publication: true }),
    ).toThrow(/fewer than 5 ranked attempts/);
    expect(buildSeasonReport([manifest()]).leaderboard).not.toBeNull();
  });
});

describe('slice 24b: season errata annotations', () => {
  test('F16-3 replaced, replacement and unreplaced harness rows are annotated', () => {
    const rows = seasonErrataAnnotations([
      attempt({
        runId: 'failed',
        status: 'failed',
        failureClass: 'harness_error',
        replacedByRunId: 'replacement',
      }),
      attempt({ runId: 'replacement', replacementOfRunId: 'failed' }),
      attempt({
        runId: 'orphan',
        status: 'failed',
        failureClass: 'harness_error',
      }),
      attempt({ runId: 'clean' }),
    ]);
    expect(rows).toEqual([
      { runId: 'failed', status: 'replaced', relatedRunId: 'replacement' },
      {
        runId: 'replacement',
        status: 'replacement',
        relatedRunId: 'failed',
      },
      { runId: 'orphan', status: 'unreplaced-harness-error' },
    ]);
  });

  test('F16-3 the report carries the annotations supplied by the caller', () => {
    const errata = seasonErrataAnnotations([
      attempt({
        runId: 'failed',
        status: 'failed',
        failureClass: 'harness_error',
      }),
    ]);
    const report = buildSeasonReport([manifest()], { errata });
    expect(report.errata).toEqual([
      { runId: 'failed', status: 'unreplaced-harness-error' },
    ]);
  });
});

describe('slice 24b: season archive evidence inputs', () => {
  test('RPS-03 archive directories and saved-score agreement are derived', () => {
    const manifests = [
      manifest({ runId: 'run-a', archivePath: '/data/run-a/archive.json' }),
      manifest({ runId: 'run-b', archivePath: '/data/run-b/archive.json' }),
      manifest({ runId: 'run-c' }),
    ];
    const saved = [
      createRunResultRecord(
        {
          seasonId: SEASON,
          runId: 'run-a',
          provider: 'mock',
          modelKey: 'model-a',
        },
        score(1000),
      ),
      createRunResultRecord(
        {
          seasonId: SEASON,
          runId: 'run-b',
          provider: 'mock',
          modelKey: 'model-a',
        },
        score(2000),
      ),
    ];
    expect(seasonArchiveEvidenceInputs(manifests, saved)).toEqual([
      {
        runId: 'run-a',
        directory: '/data/run-a',
        reportMatchesSavedScore: true,
      },
      {
        runId: 'run-b',
        directory: '/data/run-b',
        reportMatchesSavedScore: false,
      },
    ]);
  });

  test('RPS-03 a missing saved record fails closed', () => {
    const inputs = seasonArchiveEvidenceInputs(
      [manifest({ runId: 'run-a', archivePath: '/data/run-a/archive.json' })],
      [],
    );
    expect(inputs).toEqual([
      {
        runId: 'run-a',
        directory: '/data/run-a',
        reportMatchesSavedScore: false,
      },
    ]);
  });
});

describe('slice 24b: season report replacement evidence', () => {
  test('F16-1 an archived same-seed harness replacement writes', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24b-'));
    try {
      const path = join(directory, 'report.json');
      const written = writeSeasonReport(path, seasonReport(), undefined, {
        attempts: [
          attempt({
            runId: 'failed',
            status: 'failed',
            failureClass: 'harness_error',
            archivePath: join(directory, 'failed', 'archive.json'),
            replacedByRunId: 'replacement',
          }),
          attempt({
            runId: 'replacement',
            archivePath: join(directory, 'replacement', 'archive.json'),
            replacementOfRunId: 'failed',
          }),
        ],
      });
      await expect(written).resolves.toBe(path);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('F16-1 a non-harness replacement is refused', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24b-'));
    try {
      await expect(
        writeSeasonReport(
          join(directory, 'report.json'),
          seasonReport(),
          undefined,
          {
            attempts: [
              attempt({
                runId: 'failed',
                status: 'failed',
                failureClass: 'provider_failure',
                archivePath: join(directory, 'failed', 'archive.json'),
              }),
              attempt({
                runId: 'replacement',
                archivePath: join(directory, 'replacement', 'archive.json'),
                replacementOfRunId: 'failed',
              }),
            ],
          },
        ),
      ).rejects.toThrow(/only a harness_error attempt can be replaced/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('F16-1 a replacement on another seed is refused', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24b-'));
    try {
      await expect(
        writeSeasonReport(
          join(directory, 'report.json'),
          seasonReport(),
          undefined,
          {
            attempts: [
              attempt({
                runId: 'failed',
                status: 'failed',
                failureClass: 'harness_error',
                archivePath: join(directory, 'failed', 'archive.json'),
              }),
              attempt({
                runId: 'replacement',
                seed: 'another-seed',
                archivePath: join(directory, 'replacement', 'archive.json'),
                replacementOfRunId: 'failed',
              }),
            ],
          },
        ),
      ).rejects.toThrow(/reuse the original seed/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('F16-1 an unarchived declared replacement is refused', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24b-'));
    try {
      await expect(
        writeSeasonReport(
          join(directory, 'report.json'),
          seasonReport(),
          undefined,
          {
            attempts: [
              attempt({
                runId: 'failed',
                status: 'failed',
                failureClass: 'harness_error',
                archivePath: join(directory, 'failed', 'archive.json'),
              }),
              attempt({ runId: 'replacement', replacementOfRunId: 'failed' }),
            ],
          },
        ),
      ).rejects.toThrow(/no retained archive or transcript/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
