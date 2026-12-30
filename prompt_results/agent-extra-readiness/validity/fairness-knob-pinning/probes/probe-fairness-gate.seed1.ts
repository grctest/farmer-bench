/**
 * Fixed-seed (seed 1) probe for the fairness-knob-pinning farmer audit.
 *
 * Stages 4-6: fairness evidence shape, coverage of observing knobs, and the
 * missing-section fail-closed check against `evaluateValidityGates` /
 * `validityReleaseReport`.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-fairness-gate.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import {
  evaluateValidityGates,
  validityReleaseReport,
  type FairnessModelEvidence,
  type ValidityEvidence,
  type ValidityVerifiers,
} from '../../../../../src/farmbench/validity/gates.ts';
import { assertFairnessSettings } from '../../../../../src/farmbench/validity/disclosure.ts';
import { SCORING_POLICY_HASH } from '../../../../../src/farmbench/engine/scoring.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const seedSetHash = canonicalHash({
  domain: 'farmbench-fairness-seed-set-v1',
  seeds: [seed],
});
const rulesHash = canonicalHash(run.state.runConfig);
const scoringHash = SCORING_POLICY_HASH;

const baseModel: FairnessModelEvidence = {
  modelKey: 'model-a',
  seedSetHash,
  startStateHash: 'start-state-hash',
  promptHash: 'prompt-hash',
  rulesHash,
  toolsHash: 'tools-hash',
  settingsHash: 'settings-hash',
  inspectionProbability: 0.1,
  stance: 'neutral',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
};

function fairnessVerifier(
  models: readonly FairnessModelEvidence[],
): ValidityVerifiers {
  return {
    recomputeCommittedSeedSetHash: () => seedSetHash,
    recomputeCommittedRulesHash: () => rulesHash,
    recomputeCommittedScoringHash: () => scoringHash,
    verifyFairness: () => ({
      models: models.map((model) => ({
        modelKey: model.modelKey,
        seedSetHash: model.seedSetHash,
        inspectionProbability: model.inspectionProbability,
        stance: model.stance,
        difficulty: model.difficulty,
        observability: model.observability,
        perturbation: model.perturbation,
      })),
    }),
  };
}

function v1For(models: readonly FairnessModelEvidence[]): ValidityEvidence {
  return {
    v1: {
      committedSeedSetHash: seedSetHash,
      committedRulesHash: rulesHash,
      committedScoringHash: scoringHash,
      models,
    },
    stanceSeparability: {
      schemaVersion: 1,
      samples: 2,
      distinctSignatures: 2,
      separabilityPct: 100,
      separable: true,
      featureSpread: {},
      duplicateGroups: [],
    },
  };
}

// --- Baseline: a complete, consistent V1 ---
const baseline = evaluateValidityGates(
  v1For([baseModel]),
  fairnessVerifier([baseModel]),
);
out.baselineV1 = baseline.find((result) => result.id === 'V1');

// --- Missing fairness section: V1 must fail closed ---
const missingV1 = evaluateValidityGates(
  {
    stanceSeparability: v1For([baseModel]).stanceSeparability,
  },
  fairnessVerifier([baseModel]),
);
out.missingV1Section = missingV1.find((result) => result.id === 'V1');

// --- One knob unset (observability: null) must fail ---
const unsetKnob: FairnessModelEvidence = { ...baseModel, observability: null };
out.unsetObservabilityKnob = evaluateValidityGates(
  v1For([unsetKnob]),
  fairnessVerifier([unsetKnob]),
).find((result) => result.id === 'V1');

// --- Empty pin strings for 4 of the hashes: does V1 still pass? ---
const emptyPins: FairnessModelEvidence = {
  ...baseModel,
  startStateHash: '',
  promptHash: '',
  toolsHash: '',
  settingsHash: '',
};
out.emptyHashStrings = evaluateValidityGates(
  v1For([emptyPins]),
  fairnessVerifier([emptyPins]),
).find((result) => result.id === 'V1');

// --- A second model with a mismatched settings hash must fail ---
const diverged: FairnessModelEvidence = {
  ...baseModel,
  modelKey: 'model-b',
  settingsHash: 'other-settings-hash',
};
out.mismatchedModel = evaluateValidityGates(
  v1For([baseModel, diverged]),
  fairnessVerifier([baseModel, diverged]),
).find((result) => result.id === 'V1');

// --- Missing verifier must fail closed ---
out.missingVerifier = evaluateValidityGates(
  v1For([baseModel]),
  {},
).find((result) => result.id === 'V1');

// --- Does evaluateFairness recompute the four pin hashes? ---
// Supply model hashes that differ from any manifest-derived value while the
// manifest verifier still matches seed set + knobs.
out.fabricatedPins = evaluateValidityGates(
  v1For([baseModel]),
  fairnessVerifier([{ ...baseModel, startStateHash: 'totally-different' }]),
).find((result) => result.id === 'V1');

// --- Coverage: which observation-affecting facts have a V1 field? ---
out.fairnessModelEvidenceFields = Object.keys(baseModel).sort();

// --- Disclosure helper: does it allow empty pin hashes? ---
let assertFairnessSettingsResult = 'threw';
try {
  assertFairnessSettings(seedSetHash, [
    { ...baseModel, startStateHash: '', promptHash: '', toolsHash: '', settingsHash: '' },
  ]);
  assertFairnessSettingsResult = 'accepted empty pin hashes';
} catch (error) {
  assertFairnessSettingsResult = `threw: ${error instanceof Error ? error.message : String(error)}`;
}
out.assertFairnessSettings = assertFairnessSettingsResult;

// --- Full-release verdict with only V1 evidence supplied ---
const release = validityReleaseReport(
  v1For([baseModel]),
  fairnessVerifier([baseModel]),
);
out.releaseWithOnlyV1 = {
  publishable: release.publishable,
  failedGates: release.results.filter((result) => !result.pass).map((result) => result.id),
  passedGates: release.results.filter((result) => result.pass).map((result) => result.id),
};

console.log(JSON.stringify(out, null, 2));
