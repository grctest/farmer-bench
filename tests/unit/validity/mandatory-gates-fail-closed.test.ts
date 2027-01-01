/** Mandatory validity gates fail closed and bind their production verifiers. */
import { describe, expect, test } from 'bun:test';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { SCORING_POLICY_HASH } from '../../../src/farmbench/engine/scoring.ts';
import { commitSeasonSeed } from '../../../src/farmbench/engine/season-seed.ts';
import { PROMPT_TEMPLATE_HASH } from '../../../src/farmbench/providers/prompt.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';
import { CALIBRATION_BANDS } from '../../../src/farmbench/validity/calibration.ts';
import { fairnessRecomputationFromAttempts } from '../../../src/farmbench/validity/evidence.ts';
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
import {
  createProductionVerifiers,
  productionVerifiersSatisfied,
} from '../../../src/farmbench/validity/production-verifiers.ts';

const SEASON_SEED = 'mandatory-gates-season-seed';
const RULES_HASH = 'committed-rules-hash';
const COMMITTED_SEED_COMMITMENT = commitSeasonSeed(SEASON_SEED);
const START_STATE_HASH = 'start-state-hash';
const MODEL_SETTINGS = { temperature: 0 };
const SETTINGS_HASH = canonicalHash(MODEL_SETTINGS);
const TOOLS_HASH = canonicalHash(
  exportToolSchemas().map((schema) => schema.name),
);
const CATALOG_HASH = 'catalog-hash';

function attempt(
  modelKey: string,
  seed: string,
  inspectionProbability = 0.1,
): FairnessAttemptInput {
  return {
    modelKey,
    seed,
    inspectionProbability,
    stance: 'neutral',
    startStateHash: START_STATE_HASH,
    promptTemplateHash: PROMPT_TEMPLATE_HASH,
    modelSettings: MODEL_SETTINGS,
    catalogHash: CATALOG_HASH,
  };
}

const ATTEMPTS: readonly FairnessAttemptInput[] = [
  attempt('alpha', 'seed-1'),
  attempt('alpha', 'seed-2'),
  attempt('beta', 'seed-1'),
  attempt('beta', 'seed-2'),
];

// V1's committed seed-set hash is the canonical hash of the model's sorted
// effective seed set, not the operator's season-seed commitment.
const COMMITTED_SEED_SET =
  fairnessRecomputationFromAttempts(ATTEMPTS)?.models[0]?.seedSetHash ?? '';

function fairnessModel(modelKey: string): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: COMMITTED_SEED_SET,
    startStateHash: START_STATE_HASH,
    promptHash: PROMPT_TEMPLATE_HASH,
    rulesHash: RULES_HASH,
    toolsHash: TOOLS_HASH,
    settingsHash: SETTINGS_HASH,
    catalogHash: CATALOG_HASH,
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
    committedSeedCommitment: COMMITTED_SEED_COMMITMENT,
    models: [fairnessModel('alpha'), fairnessModel('beta')],
    committedRulesHash: RULES_HASH,
    committedScoringHash: SCORING_POLICY_HASH,
  },
  stanceSeparability: {
    schemaVersion: 1,
    samples: 4,
    distinctSignatures: 4,
    separabilityPct: 100,
    separable: true,
    featureSpread: {},
    duplicateGroups: [],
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

  test('V1 separates the seed-set hash from the season-seed commitment', async () => {
    const production = await greenProduction();
    expect(COMMITTED_SEED_COMMITMENT).not.toBe(COMMITTED_SEED_SET);
    expect(production.results.seasonSeedCommitment).toBe(
      COMMITTED_SEED_COMMITMENT,
    );
    expect(production.results.fairness?.models[0]?.seedSetHash).toBe(
      COMMITTED_SEED_SET,
    );
    expect(
      gate(evaluateValidityGates(V1_EVIDENCE, production.verifiers), 'V1')
        ?.pass,
    ).toBe(true);
    expect(productionVerifiersSatisfied(V1_EVIDENCE, production)).toBe(true);

    const mismatchedCommitment: ValidityEvidence = {
      v1: {
        committedSeedSetHash: COMMITTED_SEED_SET,
        committedSeedCommitment: 'not-the-operator-seed-commitment',
        models: [fairnessModel('alpha'), fairnessModel('beta')],
        committedRulesHash: RULES_HASH,
        committedScoringHash: SCORING_POLICY_HASH,
      },
      stanceSeparability: V1_EVIDENCE.stanceSeparability,
    };
    expect(productionVerifiersSatisfied(mismatchedCommitment, production)).toBe(
      false,
    );
  });

  test('an unchanged green season fails V5 on the stale lens ledger and the blocked calibration gate', async () => {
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
      measurement: {
        declared: 2,
        exposed: 2,
        secretsScanned: 1,
        payloadsScanned: 1,
      },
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
    const failedMandatory = report.results.filter(
      (result) => mandatory.includes(result.id) && !result.pass,
    );
    // V5 fails closed because the committed reference/lens artifact is stale
    // (120 lens rows vs 122 live specs, F-51-1) and this fixture carries no
    // lens-ledger attestation; V8 is the blocked calibration gate.
    expect(failedMandatory.map((result) => result.id)).toEqual(['V5', 'V8']);
    expect(
      failedMandatory.find((result) => result.id === 'V5')?.evidence,
    ).toContain('recomputed=unavailable');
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

  test('V10 is recomputed by the production verifiers', async () => {
    const evidence: ValidityEvidence = { v10: { rankedAttemptCount: 5 } };
    const production = await createProductionVerifiers({
      rankedAttemptCount: 5,
    });
    expect(production.results.rankedAttemptCount).toBe(5);
    expect(production.verifiers.verifyRankedAttemptCount?.()).toBe(5);
    expect(
      gate(evaluateValidityGates(evidence, production.verifiers), 'V10')?.pass,
    ).toBe(true);

    const withoutManifest = await createProductionVerifiers({});
    expect(withoutManifest.results.rankedAttemptCount).toBeNull();
    const failed = gate(
      evaluateValidityGates(evidence, withoutManifest.verifiers),
      'V10',
    );
    expect(failed?.pass).toBe(false);
    expect(failed?.evidence).toContain('recomputed=unavailable');
  });
});
