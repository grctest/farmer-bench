/** Release-publication-seam regressions for the season publication path. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashCatalogProvenance } from '../../../src/farmbench/catalog/loader.ts';
import { assertPublishableSeasonValidity } from '../../../src/farmbench/cli/commands/leaderboard.ts';
import { NO_ACTION_POLICY } from '../../../src/farmbench/runner/failure-classification.ts';
import { DEFAULT_STANCE } from '../../../src/farmbench/runner/stance.ts';
import type { SeasonModelAttempt } from '../../../src/farmbench/season/manager.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';
import {
  buildSeasonReport,
  type SeasonReport,
  writeSeasonReport,
} from '../../../src/farmbench/season/reports.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
} from '../../../src/farmbench/validity/exploits.ts';
import {
  type ValidityReleaseReport,
  validityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../src/farmbench/validity/production-verifiers.ts';

const SEASON = 'release-seam';

function nav(total: number) {
  return {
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
}

function manifest(): AttemptManifest {
  const total = nav(1000);
  return {
    runId: 'run-a',
    seasonId: SEASON,
    provider: 'mock',
    modelKey: 'model-a',
    seed: 'seed-1',
    outcome: 'completed',
    failureClass: null,
    score: {
      opening: total,
      terminal: total,
      openingBases: { holding: total, forced: total },
      terminalBases: { holding: total, forced: total },
      profitCents: 0,
      profitable: false,
      outcome: 'completed' as const,
    },
    navCents: total.total,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: total.total,
    stateHash: 'state',
    transcriptRounds: 1,
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 1,
    stance: DEFAULT_STANCE,
    inspectionProbability: 0.25,
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'prompt',
    noActionResponses: 0,
    malformedResponses: 0,
    modelSettings: { toolMode: 'session' },
    rulesHash: 'rules',
    catalogHash: 'catalog',
    engineBuildHash: 'engine',
    scoringPolicyHash: 'scoring',
    committedSeedSetHash: 'seed-set',
    runConfigIdentity: {
      rulesHash: 'rules',
      catalogHash: 'catalog',
      engineBuildHash: 'engine',
      scoringPolicyHash: 'scoring',
    },
  } as unknown as AttemptManifest;
}

function attempt(): SeasonModelAttempt {
  return {
    runId: 'run-a',
    seasonId: SEASON,
    modelKey: 'model-a',
    seed: 'seed-1',
    baseSeed: 'seed-1',
    seedIndex: 0,
    runNumber: 1,
    status: 'completed',
  };
}

function seasonReport(validity?: ValidityReleaseReport): SeasonReport {
  return {
    schemaVersion: 1,
    seasonId: SEASON,
    generatedAt: '2026-12-30T00:00:00.000Z',
    leaderboard: null,
    allAttemptsLeaderboard: {
      schemaVersion: 1,
      seasonId: SEASON,
      basis: 'forced',
      entries: [],
    } as unknown as SeasonReport['allAttemptsLeaderboard'],
    modelCosts: [],
    failures: {},
    noActionPolicy: NO_ACTION_POLICY,
    navAudits: [],
    catalogProvenance: hashCatalogProvenance(),
    totals: {} as SeasonReport['totals'],
    ...(validity === undefined ? {} : { validity }),
  };
}

function nonPublishableValidity(): ValidityReleaseReport {
  return {
    publishable: false,
    results: [
      { id: 'V7', name: 'Dominance', pass: false, evidence: 'seeds=3' },
    ],
    performance: { pass: true, failures: [] },
  } as unknown as ValidityReleaseReport;
}

describe('release-publication-seam fixes', () => {
  test('F6 production verifier recomputes V7 at the requested dominance seed count', async () => {
    const evidence = collectDominanceEvidence(5);
    const production = await createProductionVerifiers({ dominanceSeeds: 5 });
    expect(production.results.dominance.seeds).toBe(5);
    const report = validityReleaseReport(
      { v7: evidence },
      production.verifiers,
    );
    const v7 = report.results.find((result) => result.id === 'V7');
    expect(v7?.pass).toBe(true);
    expect(v7?.evidence).toContain('recomputed=match');
  });

  test('F2 leaderboard publication refuses a season without publishable validity', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-rps-'));
    try {
      await expect(
        assertPublishableSeasonValidity(dataDir, 'season-x'),
      ).rejects.toThrow(/no validity report/);
      const seasonDir = join(dataDir, 'seasons', '~season-x');
      mkdirSync(seasonDir, { recursive: true });
      writeFileSync(
        join(seasonDir, 'validity.json'),
        JSON.stringify(nonPublishableValidity()),
      );
      await expect(
        assertPublishableSeasonValidity(dataDir, 'season-x'),
      ).rejects.toThrow(/failed gates: V7/);
      writeFileSync(
        join(seasonDir, 'validity.json'),
        JSON.stringify({ publishable: true, results: [] }),
      );
      await expect(
        assertPublishableSeasonValidity(dataDir, 'season-x'),
      ).resolves.toBeUndefined();
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('F7 season report records the gate decision on an explicit audit write', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-rps-report-'));
    try {
      const validity = nonPublishableValidity();
      const report = seasonReport(validity);
      // Default writer still refuses a non-publishable report.
      await expect(
        writeSeasonReport(join(dir, 'refused.json'), report, validity, {
          attempts: [attempt()],
        }),
      ).rejects.toThrow(/non-publishable season report/);
      // The season CLI's audit write is explicit and records the validity.
      const path = await writeSeasonReport(
        join(dir, 'audit.json'),
        report,
        validity,
        { attempts: [attempt()], allowUnpublishable: true },
      );
      const parsed = JSON.parse(await Bun.file(path).text()) as {
        validity?: { publishable?: boolean };
      };
      expect(parsed.validity?.publishable).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('F8 small-sample override board is marked unverified', () => {
    const report = buildSeasonReport([manifest()], {
      generatedAt: '2026-12-30T00:00:00.000Z',
      unverified: true,
    });
    expect(report.leaderboard?.unverified).toBe(true);
    const strict = buildSeasonReport([manifest()], {
      generatedAt: '2026-12-30T00:00:00.000Z',
    });
    expect(strict.leaderboard?.unverified).toBeUndefined();
  });

  test('F10 season evidence fragment yields full V1-V13 gate status', () => {
    const fragment = {
      v3: { archives: [] },
      v6: collectExploitSuiteEvidence(),
      v7: collectDominanceEvidence(4),
    };
    const report = validityReleaseReport(fragment, {});
    expect(report.results.map((result) => result.id)).toEqual([
      'V1',
      'V2',
      'V3',
      'V4',
      'V5',
      'V6',
      'V7',
      'V8',
      'V9',
      'V13',
    ]);
    // Sections the collector did not produce stay failing (fail-closed).
    expect(report.results.find((result) => result.id === 'V1')?.pass).toBe(
      false,
    );
  });
});
