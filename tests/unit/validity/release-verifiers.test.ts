/** Release reports require real verifiers and block small ranked samples. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Imported before the CLI graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { runCli } from '../../../src/farmbench/cli.ts';
import { CALIBRATION_BANDS } from '../../../src/farmbench/validity/calibration.ts';
import type { FairnessModelEvidence } from '../../../src/farmbench/validity/gates.ts';
import { validityReleaseReport } from '../../../src/farmbench/validity/gates.ts';
import {
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
} from '../../../src/farmbench/validity/nightly-harness.ts';
import {
  evaluatePublicationGate,
  fairnessAttemptsFromManifest,
} from '../../../src/farmbench/validity/publish-gate.ts';

/** V1 model with every run knob pinned. */
function model(modelKey: string): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: 'seeds',
    startStateHash: 'start',
    promptHash: 'prompt',
    rulesHash: 'rules',
    toolsHash: 'tools',
    settingsHash: 'settings',
    inspectionProbability: 0.1,
    stance: 'neutral',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  };
}

/** One reference-policy read shared by the evidence fixture and its verifier. */
const referencePolicy = {
  ticks: 1460,
  navCents: 21_840_453,
  viable: true,
  openingNavCents: 20_000_000,
  profitCents: 1_840_453,
  profitable: true,
  harvestedCropLots: 12,
  attemptCount: 3,
  attemptsHash: 'attempts',
};

/** Full valid evidence for the happy-path release decision. */
function fullEvidence(rankedAttemptCount: number) {
  return {
    v1: {
      committedSeedSetHash: 'seeds',
      models: [model('a'), model('b')],
      committedRulesHash: 'rules',
      committedScoringHash: 'scoring',
    },
    v2: {
      outcomes: [
        {
          runId: 'run-a',
          status: 'completed' as const,
          excluded: false,
        },
      ],
    },
    v3: {
      archives: [
        {
          runId: 'run-a',
          checksumValid: true,
          requiredRecordsPresent: true,
          reportMatchesSavedScore: true,
          rootHash: 'root-a',
        },
      ],
    },
    v4: {
      openingNav: true,
      terminalNav: true,
      assets: true,
      liabilities: true,
      cropsCrossingDay365: true,
      bankruptcy: true,
    },
    v5: referencePolicy,
    v6: { total: 4, passed: 4, confirmedScoreBreaking: 0 },
    v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false },
    v8: {
      metrics: CALIBRATION_BANDS.map((band) => ({
        id: band.id,
        withinBand: true,
      })),
    },
    v9: {
      declaredToolsOnly: true,
      forbiddenCapabilities: [],
      exposedSecrets: [],
    },
    v10: { rankedAttemptCount },
    stanceSeparability: {
      schemaVersion: 1 as const,
      samples: 4,
      distinctSignatures: 4,
      separabilityPct: 100,
      separable: true,
      featureSpread: {},
      duplicateGroups: [],
    },
  };
}

/** Matching verifiers for the full evidence fixture. */
const verifiers = {
  recomputeCommittedSeedSetHash: () => 'seeds',
  recomputeCommittedRulesHash: () => 'rules',
  recomputeCommittedScoringHash: () => 'scoring',
  verifyFairness: () => ({
    models: [
      {
        modelKey: 'a',
        seedSetHash: 'seeds',
        inspectionProbability: 0.1,
        stance: 'neutral',
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
      },
      {
        modelKey: 'b',
        seedSetHash: 'seeds',
        inspectionProbability: 0.1,
        stance: 'neutral',
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
      },
    ],
  }),
  verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
  verifyReference: () => referencePolicy,
  verifyExploits: () => ({ total: 4, passed: 4, confirmedScoreBreaking: 0 }),
  verifyDominance: () => ({
    strategies: 4,
    seeds: 4,
    obviousRiskFreeDominant: false,
  }),
  verifySecurity: () => ({
    declaredToolsOnly: true,
    forbiddenCapabilities: [],
    exposedSecrets: [],
  }),
  verifyCoverage: () => ({
    exploitBotsComplete: true,
    metamorphicRelationsComplete: true,
  }),
  verifyExecutedCoverage: () => ({
    exploitBotsComplete: true,
    metamorphicRelationsComplete: true,
    engineExploitsComplete: true,
  }),
  verifyRankedAttemptCount: () => 5,
};

// @lat: [[unit-validity#Validity unit tests#release verifiers]]
describe('release verifiers and rankability', () => {
  test('validityReleaseReport requires verifiers to publish', () => {
    const without = validityReleaseReport(fullEvidence(5), {});
    expect(without.publishable).toBe(false);
    expect(
      without.results
        .filter((result) => !result.pass)
        .map((result) => result.id),
    ).toEqual(['V1', 'V3', 'V5', 'V6', 'V7', 'V8', 'V9', 'V13', 'V10']);

    const verified = validityReleaseReport(fullEvidence(5), verifiers);
    // V8 stays red on the three deliberately open acceptance blockers.
    expect(
      verified.results
        .filter((result) => !result.pass)
        .map((result) => result.id),
    ).toEqual(['V8']);
    expect(verified.publishable).toBe(false);
  });

  test('V5 fails a caller-asserted reference record the artifact contradicts', () => {
    const forged = {
      ...fullEvidence(5),
      v5: { ...referencePolicy, navCents: referencePolicy.navCents + 1 },
    };
    const forgedReport = validityReleaseReport(forged, verifiers);
    const forgedV5 = forgedReport.results.find((result) => result.id === 'V5');
    expect(forgedV5?.pass).toBe(false);
    expect(forgedV5?.evidence).toContain('recomputed=mismatch');
    const genuineV5 = validityReleaseReport(
      fullEvidence(5),
      verifiers,
    ).results.find((result) => result.id === 'V5');
    expect(genuineV5?.pass).toBe(true);
    expect(genuineV5?.evidence).toContain('recomputed=match');
    void validateToolArgs;
  });

  test('attempts manifest maps to fairness inputs and rejects tampering', () => {
    const mapped = fairnessAttemptsFromManifest([
      {
        modelKey: 'alpha',
        seed: 'seed-2',
        inspectionProbability: 0.1,
        stance: 'neutral',
      },
      {
        modelKey: 'alpha',
        seed: 'seed-1',
        inspectionProbability: 0.1,
        stance: 'neutral',
      },
    ]);
    expect(mapped).toEqual([
      {
        modelKey: 'alpha',
        seed: 'seed-2',
        inspectionProbability: 0.1,
        stance: 'neutral',
      },
      {
        modelKey: 'alpha',
        seed: 'seed-1',
        inspectionProbability: 0.1,
        stance: 'neutral',
      },
    ]);
    expect(() => fairnessAttemptsFromManifest([{ seed: 'seed-1' }])).toThrow();
    expect(() => fairnessAttemptsFromManifest({ attempts: 'nope' })).toThrow();
    expect(() =>
      fairnessAttemptsFromManifest({
        schemaVersion: 1,
        seasonId: 'season',
        generatedAt: '2026-01-01T00:00:00.000Z',
        attempts: [
          {
            runId: 'run-a',
            seasonId: 'season',
            provider: 'mock',
            modelKey: 'alpha',
            seed: 'seed-1',
            outcome: 'completed',
            navCents: 1,
            contentHash: 'not-the-content-hash',
          },
        ],
      }),
    ).toThrow();
  });

  test('a one-run board blocks publication even with valid evidence', () => {
    const report = validityReleaseReport(fullEvidence(1), verifiers);
    expect(report.publishable).toBe(false);
    expect(report.results.find((gate) => gate.id === 'V10')?.pass).toBe(false);
  });

  test('publish CLI refuses a board with a single ranked attempt', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-publish-'));
    try {
      const evidencePath = join(directory, 'evidence.json');
      const boardPath = join(directory, 'board.json');
      writeFileSync(
        evidencePath,
        JSON.stringify({
          ...fullEvidence(1),
          v10: undefined,
        }),
      );
      writeFileSync(
        boardPath,
        JSON.stringify({ entries: [{ rank: 1, runCount: 1 }] }),
      );
      const output: string[] = [];
      const errors: string[] = [];
      const code = await runCli(
        ['publish', evidencePath, '--board', boardPath],
        (line) => output.push(line),
        (line) => errors.push(line),
      );
      expect(code).toBe(1);
      expect(errors.join('\n')).toContain('publish refused');
      const decision = JSON.parse(output[0] ?? '{}') as {
        readonly rankedAttemptCount?: number;
        readonly report: {
          readonly publishable: boolean;
          readonly results: readonly {
            readonly id: string;
            readonly pass: boolean;
          }[];
        };
        readonly verifierResults: {
          readonly executedCoverage: unknown;
          readonly nightly: unknown;
        };
      };
      expect(decision.rankedAttemptCount).toBe(1);
      expect(decision.report.publishable).toBe(false);
      // The CLI defaults to skipping the long harness, so those gates fail closed.
      expect(decision.verifierResults.executedCoverage).toBeNull();
      expect(decision.verifierResults.nightly).toBeNull();
      const failed = decision.report.results
        .filter((result) => !result.pass)
        .map((result) => result.id);
      expect(failed).toContain('V11');
      expect(failed).toContain('V13');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('publish gate accepts an injected lightweight harness', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-publish-harness-'));
    try {
      const evidencePath = join(directory, 'evidence.json');
      const boardPath = join(directory, 'board.json');
      writeFileSync(
        evidencePath,
        JSON.stringify({ ...fullEvidence(1), v10: undefined }),
      );
      writeFileSync(
        boardPath,
        JSON.stringify({ entries: [{ rank: 1, runCount: 1 }] }),
      );
      const harness = {
        executedCoverage: async () => ({
          exploitBotsComplete: true,
          metamorphicRelationsComplete: true,
          engineExploitsComplete: true,
        }),
        nightly: async () => ({
          blocked: false,
          baselinePass: true,
          examples: NIGHTLY_EXAMPLE_COUNT,
          driverSamples: NIGHTLY_DRIVER_SAMPLES,
        }),
      };
      const oneRun = await evaluatePublicationGate(
        ['--evidence', evidencePath, '--board', boardPath],
        {},
        'default',
        { collectHarnessEvidence: true, harness },
      );
      const oneRunGates = new Map(
        oneRun.report.results.map((result) => [result.id, result] as const),
      );
      expect(oneRun.allowed).toBe(false);
      expect(oneRunGates.get('V10')?.pass).toBe(false);
      expect(oneRunGates.get('V11')?.pass).toBe(true);
      expect(oneRunGates.get('V13')?.pass).toBe(true);
      expect(oneRun.verifierResults.nightly?.baselinePass).toBe(true);
      expect(
        oneRun.verifierResults.executedCoverage?.engineExploitsComplete,
      ).toBe(true);

      writeFileSync(
        boardPath,
        JSON.stringify({ entries: [{ rank: 1, runCount: 5 }] }),
      );
      // V10 compares the submitted evidence count to the independent board
      // count: a board alone cannot raise it.
      writeFileSync(evidencePath, JSON.stringify(fullEvidence(5)));
      const ranked = await evaluatePublicationGate(
        ['--evidence', evidencePath, '--board', boardPath],
        {},
        'default',
        { collectHarnessEvidence: true, harness },
      );
      const rankedGates = new Map(
        ranked.report.results.map((result) => [result.id, result] as const),
      );
      expect(rankedGates.get('V10')?.pass).toBe(true);
      expect(rankedGates.get('V11')?.pass).toBe(true);
      expect(rankedGates.get('V13')?.pass).toBe(true);
      // V8's open calibration blockers still deny publication.
      expect(ranked.allowed).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('a board entry whose runCount exceeds its runs is refused', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-publish-runs-'));
    try {
      const evidencePath = join(directory, 'evidence.json');
      const boardPath = join(directory, 'board.json');
      writeFileSync(evidencePath, JSON.stringify(fullEvidence(5)));
      writeFileSync(
        boardPath,
        JSON.stringify({
          entries: [
            {
              rank: 1,
              runCount: 5,
              runs: [{ runId: 'run-a' }, { runId: 'run-b' }],
            },
          ],
        }),
      );
      await expect(
        evaluatePublicationGate(
          ['--evidence', evidencePath, '--board', boardPath],
          {},
          'default',
          { collectHarnessEvidence: false },
        ),
      ).rejects.toThrow(/runCount disagrees/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
