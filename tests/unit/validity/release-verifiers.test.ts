/** Release reports require real verifiers and block small ranked samples. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCli } from '../../../src/farmbench/cli.ts';
import type { FairnessModelEvidence } from '../../../src/farmbench/validity/gates.ts';
import { validityReleaseReport } from '../../../src/farmbench/validity/gates.ts';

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

/** Full valid evidence for the happy-path release decision. */
function fullEvidence(rankedAttemptCount: number) {
  return {
    v1: { committedSeedSetHash: 'seeds', models: [model('a'), model('b')] },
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
    v5: { ticks: 1460, navCents: 21_840_453, viable: true },
    v6: { total: 4, passed: 4, confirmedScoreBreaking: 0 },
    v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false },
    v8: { metrics: [{ id: 'band', withinBand: true }] },
    v9: {
      declaredToolsOnly: true,
      forbiddenCapabilities: [],
      exposedSecrets: [],
    },
    v10: { rankedAttemptCount },
  };
}

/** Matching verifiers for the full evidence fixture. */
const verifiers = {
  recomputeCommittedSeedSetHash: () => 'seeds',
  verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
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
    ).toEqual(['V1', 'V3']);

    const verified = validityReleaseReport(fullEvidence(5), verifiers);
    expect(verified.publishable).toBe(true);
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
      expect(code).toBe(2);
      expect(errors.join('\n')).toContain('publish refused');
      const decision = JSON.parse(output[0] ?? '{}') as {
        readonly rankedAttemptCount?: number;
        readonly report: { readonly publishable: boolean };
      };
      expect(decision.rankedAttemptCount).toBe(1);
      expect(decision.report.publishable).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
