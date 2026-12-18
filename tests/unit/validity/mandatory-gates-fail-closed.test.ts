/** Mandatory validity gates fail closed and bind their production verifiers. */
import { describe, expect, test } from 'bun:test';
import { SCORING_POLICY_HASH } from '../../../src/farmbench/engine/scoring.ts';
import { commitSeasonSeed } from '../../../src/farmbench/engine/season-seed.ts';
import { CALIBRATION_BANDS } from '../../../src/farmbench/validity/calibration.ts';
import {
  evaluateValidityGates,
  type FairnessAttemptInput,
  type FairnessModelEvidence,
  missingMandatoryGateIds,
  type ValidityEvidence,
  type ValidityGateResult,
  type ValidityVerifiers,
  validityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../src/farmbench/validity/production-verifiers.ts';

const SEASON_SEED = 'mandatory-gates-season-seed';
const RULES_HASH = 'committed-rules-hash';
const COMMITTED_SEED_SET = commitSeasonSeed(SEASON_SEED);

function attempt(
  modelKey: string,
  seed: string,
  inspectionProbability = 0.1,
): FairnessAttemptInput {
  return { modelKey, seed, inspectionProbability, stance: 'neutral' };
}

const ATTEMPTS: readonly FairnessAttemptInput[] = [
  attempt('alpha', 'seed-1'),
  attempt('alpha', 'seed-2'),
  attempt('beta', 'seed-1'),
  attempt('beta', 'seed-2'),
];

function fairnessModel(modelKey: string): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: COMMITTED_SEED_SET,
    startStateHash: 'start',
    promptHash: 'prompt',
    rulesHash: RULES_HASH,
    toolsHash: 'tools',
    settingsHash: 'settings',
    inspectionProbability: 0.1,
    stance: 'neutral',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  };
}

const V1_EVIDENCE: ValidityEvidence = {
  v1: {
    committedSeedSetHash: COMMITTED_SEED_SET,
    models: [fairnessModel('alpha'), fairnessModel('beta')],
    committedRulesHash: RULES_HASH,
    committedScoringHash: SCORING_POLICY_HASH,
  },
};

function gate(
  results: readonly ValidityGateResult[],
  id: string,
): ValidityGateResult | undefined {
  return results.find((result) => result.id === id);
}

async function greenProduction(
  attempts: readonly FairnessAttemptInput[] = ATTEMPTS,
) {
  return createProductionVerifiers({
    seasonSeed: SEASON_SEED,
    rulesHash: RULES_HASH,
    attempts,
    collectHarnessEvidence: false,
  });
}

// @lat: [[unit-validity#Validity unit tests#mandatory gates fail closed]]
describe('mandatory gates fail closed', () => {
  test('V1 binds inspection probability to the run manifests', async () => {
    const clean = await greenProduction();
    expect(
      gate(evaluateValidityGates(V1_EVIDENCE, clean.verifiers), 'V1')?.pass,
    ).toBe(true);

    const tampered = ATTEMPTS.map((entry) =>
      entry.modelKey === 'beta'
        ? { ...entry, inspectionProbability: 0.5 }
        : entry,
    );
    const changed = await greenProduction(tampered);
    const failed = gate(
      evaluateValidityGates(V1_EVIDENCE, changed.verifiers),
      'V1',
    );
    expect(failed?.pass).toBe(false);
    expect(failed?.evidence).toContain('fairness=mismatch');

    const withoutAttempts = await createProductionVerifiers({
      seasonSeed: SEASON_SEED,
      rulesHash: RULES_HASH,
      collectHarnessEvidence: false,
    });
    expect(withoutAttempts.results.fairness).toBeNull();
    expect(
      gate(evaluateValidityGates(V1_EVIDENCE, withoutAttempts.verifiers), 'V1')
        ?.pass,
    ).toBe(false);
  });

  test('an unchanged green season fails only the blocked calibration gate', async () => {
    const production = await greenProduction();
    const exploits = production.results.exploits;
    const coverage = production.results.coverage;
    expect(exploits).not.toBeNull();
    expect(coverage).not.toBeNull();
    expect(coverage?.exploitBotsComplete).toBe(true);
    expect(coverage?.metamorphicRelationsComplete).toBe(true);
    // The tool registry boundary is not green in this tree; V9's own
    // fail-closed behavior is covered by its verifier, so pin a clean one here.
    const security = {
      declaredToolsOnly: true,
      forbiddenCapabilities: [] as string[],
      exposedSecrets: [] as string[],
    };

    const evidence: ValidityEvidence = {
      ...V1_EVIDENCE,
      v2: {
        outcomes: [{ runId: 'run-a', status: 'completed', excluded: false }],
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
      ...(exploits === null ? {} : { v6: exploits }),
      v7: production.results.dominance,
      v8: {
        metrics: CALIBRATION_BANDS.map((band) => ({
          id: band.id,
          withinBand: true,
        })),
      },
      v9: security,
      ...(coverage === null ? {} : { v13: coverage }),
    };
    const { verifyNightly, ...mandatoryVerifiers } = production.verifiers;
    void verifyNightly;
    const verifiers: ValidityVerifiers = {
      ...mandatoryVerifiers,
      verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
      verifySecurity: () => security,
      verifyExecutedCoverage: () => ({
        exploitBotsComplete: true,
        metamorphicRelationsComplete: true,
        engineExploitsComplete: true,
      }),
    };
    const report = validityReleaseReport(evidence, verifiers);
    const mandatory = missingMandatoryGateIds([]);
    expect(mandatory.length).toBeGreaterThan(0);
    expect(
      report.results
        .filter((result) => mandatory.includes(result.id) && !result.pass)
        .map((result) => result.id),
    ).toEqual(['V8']);
    expect(report.publishable).toBe(false);
  });

  test('a mandatory gate without its verifier blocks publication', async () => {
    const production = await greenProduction();
    const { verifyDominance, ...withoutDominance } = production.verifiers;
    void verifyDominance;
    const dominanceOnly = gate(
      evaluateValidityGates(
        { v7: production.results.dominance },
        withoutDominance,
      ),
      'V7',
    );
    expect(dominanceOnly?.pass).toBe(false);
    expect(dominanceOnly?.evidence).toContain('verifier missing');

    const { verifyFairness, ...withoutFairness } = production.verifiers;
    void verifyFairness;
    const fairnessOnly = gate(
      evaluateValidityGates(V1_EVIDENCE, withoutFairness),
      'V1',
    );
    expect(fairnessOnly?.pass).toBe(false);

    const report = validityReleaseReport(V1_EVIDENCE, withoutFairness);
    expect(report.publishable).toBe(false);
  });
});
