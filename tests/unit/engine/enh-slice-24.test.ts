/** Batch slice 24: season report validity, evidence and leaderboard fixes. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashCatalogProvenance } from '../../../src/farmbench/catalog/loader.ts';
// Imported before the rest of the graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { NO_ACTION_POLICY } from '../../../src/farmbench/runner/failure-classification.ts';
import { DEFAULT_STANCE } from '../../../src/farmbench/runner/stance.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';
import {
  buildSeasonLeaderboard,
  collectSeasonEvidence,
  type SeasonReport,
  seasonValidityEvidencePass,
  writeSeasonReport,
} from '../../../src/farmbench/season/reports.ts';
import type {
  ValidityGateId,
  ValidityGateResult,
  ValidityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-24]]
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
    seasonId: 'season-24',
    provider: 'mock',
    modelKey: 'model-a',
    seed: 'seed-24',
    outcome: 'completed',
    failureClass: null,
    score: runScore,
    navCents: runScore.terminal.total,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: runScore.opening.total,
    stateHash: 'state-24',
    transcriptRounds: 1,
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 1,
    stance: DEFAULT_STANCE,
    inspectionProbability: 0.25,
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'prompt-24',
    noActionResponses: 0,
    malformedResponses: 0,
    modelSettings: { toolMode: 'session' },
    ...overrides,
  };
}

function gate(id: ValidityGateId, pass: boolean): ValidityGateResult {
  return { id, name: id, pass, evidence: pass ? 'ok' : 'failed' };
}

function validity(
  publishable: boolean,
  results: readonly ValidityGateResult[],
): ValidityReleaseReport {
  return { publishable, results };
}

function seasonReport(overrides: Partial<SeasonReport> = {}): SeasonReport {
  const board = buildSeasonLeaderboard([manifest()]);
  return {
    schemaVersion: 1,
    seasonId: 'season-24',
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

describe('slice 24: season report validity', () => {
  test('RPS-02 matching passing release and stored validity still writes', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24-'));
    try {
      const passing = validity(true, [gate('V6', true), gate('V7', true)]);
      const path = join(directory, 'report.json');
      const written = writeSeasonReport(
        path,
        seasonReport({ validity: passing }),
        passing,
        { attempts: [], seeds: ['operator-seed'] },
      );
      await expect(written).resolves.toBe(path);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('RPS-02 a passing release cannot mask a failing stored validity', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24-'));
    try {
      const stored = validity(false, [gate('V6', false)]);
      const release = validity(true, [gate('V6', true)]);
      const written = writeSeasonReport(
        join(directory, 'report.json'),
        seasonReport({ validity: stored }),
        release,
        { attempts: [] },
      );
      await expect(written).rejects.toThrow(/V6/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('RPS-02 stored and release validity must cover the same gates', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24-'));
    try {
      const written = writeSeasonReport(
        join(directory, 'report.json'),
        seasonReport({ validity: validity(true, [gate('V6', true)]) }),
        validity(true, [gate('V7', true)]),
        { attempts: [] },
      );
      await expect(written).rejects.toThrow(/different gates/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('RPS-02 a clean report without validity keeps writing', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24-'));
    try {
      const path = join(directory, 'report.json');
      await expect(
        writeSeasonReport(path, seasonReport(), undefined, {
          attempts: [],
          seeds: ['operator-seed'],
        }),
      ).resolves.toBe(path);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('RPS-02 an unreplaced harness failure cannot be published', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-slice-24-'));
    try {
      await expect(
        writeSeasonReport(
          join(directory, 'report.json'),
          seasonReport(),
          undefined,
          {
            attempts: [
              {
                runId: 'RUN-HARNESS',
                seasonId: 'S1',
                modelKey: 'model',
                seed: 'seed-1',
                seedIndex: 0,
                runNumber: 1,
                status: 'failed',
                failureClass: 'harness_error',
                archivePath: 'archive/RUN-HARNESS',
              },
            ],
          },
        ),
      ).rejects.toThrow(/unreplaced harness failures/);
      void validateToolArgs;
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('slice 24: season validity evidence', () => {
  const passing = {
    archives: { pass: true },
    exploits: { total: 23, passed: 23, confirmedScoreBreaking: 0 },
    dominance: { strategies: 23, seeds: 4, obviousRiskFreeDominant: false },
  };

  test('RPS-NEW-01 fully passing evidence passes', () => {
    expect(seasonValidityEvidencePass(passing)).toBe(true);
  });

  test('RPS-NEW-01 empty exploit suite does not pass', () => {
    expect(
      seasonValidityEvidencePass({
        ...passing,
        exploits: { total: 0, passed: 0, confirmedScoreBreaking: 0 },
      }),
    ).toBe(false);
  });

  test('RPS-NEW-01 a failed exploit bot does not pass', () => {
    expect(
      seasonValidityEvidencePass({
        ...passing,
        exploits: { total: 23, passed: 22, confirmedScoreBreaking: 0 },
      }),
    ).toBe(false);
  });

  test('RPS-NEW-01 thin dominance or an obvious dominant strategy does not pass', () => {
    expect(
      seasonValidityEvidencePass({
        ...passing,
        dominance: { strategies: 23, seeds: 2, obviousRiskFreeDominant: false },
      }),
    ).toBe(false);
    expect(
      seasonValidityEvidencePass({
        ...passing,
        dominance: { strategies: 2, seeds: 4, obviousRiskFreeDominant: false },
      }),
    ).toBe(false);
    expect(
      seasonValidityEvidencePass({
        ...passing,
        dominance: { strategies: 23, seeds: 4, obviousRiskFreeDominant: true },
      }),
    ).toBe(false);
    expect(
      seasonValidityEvidencePass({
        ...passing,
        archives: { pass: false },
      }),
    ).toBe(false);
  });

  test('RPS-05 the collector refuses a dominance sweep below the V7 minimum', async () => {
    await expect(collectSeasonEvidence([], 2)).rejects.toThrow(
      /4 dominance seeds/,
    );
  });
});

describe('slice 24: season leaderboard adapter drift', () => {
  test('F16-2 attempts that share one adapter identity stay on one board', () => {
    const board = buildSeasonLeaderboard([
      manifest({ runId: 'run-a' }),
      manifest({ runId: 'run-b' }),
    ]);
    expect(board.entries).toHaveLength(1);
    expect(board.entries[0]?.runCount).toBe(2);
  });

  test('F16-2 a prompt-template change is not merged into one median', () => {
    expect(() =>
      buildSeasonLeaderboard([
        manifest({ runId: 'run-a' }),
        manifest({ runId: 'run-b', promptTemplateHash: 'prompt-other' }),
      ]),
    ).toThrow(/adapter-drifted/);
  });

  test('F16-2 an inference-setting change is not merged into one median', () => {
    expect(() =>
      buildSeasonLeaderboard([
        manifest({ runId: 'run-a' }),
        manifest({
          runId: 'run-b',
          modelSettings: { toolMode: 'session', temperature: 0.9 },
        }),
      ]),
    ).toThrow(/adapter-drifted/);
  });

  test('F16-2 the audit view still builds across drifted attempts', () => {
    const board = buildSeasonLeaderboard(
      [
        manifest({ runId: 'run-a' }),
        manifest({ runId: 'run-b', promptTemplateHash: 'prompt-other' }),
      ],
      { includeExcluded: true },
    );
    expect(board.entries).toHaveLength(1);
    expect(board.entries[0]?.runCount).toBe(2);
  });
});
