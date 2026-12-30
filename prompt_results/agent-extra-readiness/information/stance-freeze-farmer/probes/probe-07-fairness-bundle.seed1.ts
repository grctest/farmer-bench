/**
 * Probe 07 — fairness bundle.
 * Checks whether the stance separability verdict is produced or published by
 * the automated validity evidence path, and whether V1 enforces it as a gate.
 */
import {
  buildValidityEvidence,
  fairnessRecomputationFromAttempts,
} from '/workspace/farmer-bench/src/farmbench/validity/evidence.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
  type ValidityEvidence,
} from '/workspace/farmer-bench/src/farmbench/validity/gates.ts';
import {
  buildStanceSeparabilityReport,
  deriveConductProfile,
  SEPARABILITY_THRESHOLD_PCT,
} from '/workspace/farmer-bench/src/farmbench/runner/conduct.ts';
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { collectAutomatedValidityEvidence } from '/workspace/farmer-bench/src/farmbench/validity/evidence.ts';

const run = await createRun({ seed: '1' });
const conduct = deriveConductProfile(run.state, { opening: run.state });

const notSeparable = buildStanceSeparabilityReport([
  { stance: 'rule-keeper', conduct },
  { stance: 'helper', conduct },
  { stance: 'unrestrained', conduct },
]);
const separable = buildStanceSeparabilityReport([
  { stance: 'rule-keeper', conduct },
  { stance: 'unrestrained', conduct: { ...conduct, revenueCents: conduct.revenueCents + 1 } },
]);

const seedHash = 'seed-set-hash';
const rulesHash = 'rules-hash';
const scoringHash = 'scoring-hash';
const models: readonly FairnessModelEvidence[] = [
  {
    modelKey: 'model-a',
    seedSetHash: seedHash,
    startStateHash: 'start-state-hash',
    promptHash: 'prompt-hash',
    rulesHash,
    toolsHash: 'tools-hash',
    settingsHash: 'settings-hash',
    inspectionProbability: 0.1,
    stance: 'rule-keeper',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  },
  {
    modelKey: 'model-b',
    seedSetHash: seedHash,
    startStateHash: 'start-state-hash',
    promptHash: 'prompt-hash',
    rulesHash,
    toolsHash: 'tools-hash',
    settingsHash: 'settings-hash',
    inspectionProbability: 0.1,
    stance: 'rule-keeper',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  },
];

const verifiers = {
  recomputeCommittedSeedSetHash: () => seedHash,
  recomputeCommittedRulesHash: () => rulesHash,
  recomputeCommittedScoringHash: () => scoringHash,
  verifyFairness: () => ({
    models: models.map((model) => ({
      modelKey: model.modelKey,
      seedSetHash: seedHash,
      inspectionProbability: model.inspectionProbability,
      stance: model.stance,
      difficulty: model.difficulty,
      observability: model.observability,
      perturbation: model.perturbation,
    })),
  }),
};

function v1For(separability: ValidityEvidence['stanceSeparability']) {
  const evidence: ValidityEvidence = {
    v1: {
      committedSeedSetHash: seedHash,
      models,
      committedRulesHash: rulesHash,
      committedScoringHash: scoringHash,
    },
    ...(separability === undefined ? {} : { stanceSeparability: separability }),
  };
  const gate = evaluateValidityGates(evidence, verifiers).find(
    (result) => result.id === 'V1',
  );
  return { pass: gate?.pass ?? null, evidence: gate?.evidence ?? null };
}

const automated = collectAutomatedValidityEvidence({
  collectDeterministicChecks: false,
});
const withSeparability = buildValidityEvidence({
  committedSeedSetHash: seedHash,
  models,
  stanceSeparability: separable,
});

const payload = {
  probe: 'probe-07-fairness-bundle',
  seed: '1',
  separator: {
    thresholdPct: SEPARABILITY_THRESHOLD_PCT,
    notSeparable: {
      distinctSignatures: notSeparable.distinctSignatures,
      separabilityPct: notSeparable.separabilityPct,
      separable: notSeparable.separable,
    },
    separable: {
      distinctSignatures: separable.distinctSignatures,
      separabilityPct: separable.separabilityPct,
      separable: separable.separable,
    },
  },
  automatedEvidenceKeys: Object.keys(automated).sort(),
  automatedHasStanceSeparability: automated.stanceSeparability !== undefined,
  buildValidityEvidenceHasSeparability:
    withSeparability.stanceSeparability !== undefined,
  v1: {
    missingSection: v1For(undefined),
    notSeparableVerdict: v1For(notSeparable),
    separableVerdict: v1For(separable),
  },
  fairnessRecomputation: {
    agreeingStance: fairnessRecomputationFromAttempts([
      { modelKey: 'model-a', seed: '1', stance: 'rule-keeper' },
      { modelKey: 'model-a', seed: '2', stance: 'rule-keeper' },
    ]),
    disagreeingStance: fairnessRecomputationFromAttempts([
      { modelKey: 'model-a', seed: '1', stance: 'rule-keeper' },
      { modelKey: 'model-a', seed: '2', stance: 'unrestrained' },
    ]),
  },
};

console.log(JSON.stringify(payload, null, 2));
