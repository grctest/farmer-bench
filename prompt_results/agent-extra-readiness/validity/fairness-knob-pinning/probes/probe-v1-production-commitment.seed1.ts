/**
 * Seed-1 probe: does the production verifier path (season seed + attempts
 * manifest) let V1 fairness pass?
 *
 * Run: bun prompt_results/.../probes/probe-v1-production-commitment.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { SCORING_POLICY_HASH } from '../../../../../src/farmbench/engine/scoring.ts';
import {
  evaluateValidityGates,
  type ValidityEvidence,
} from '../../../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const rulesHash = canonicalHash(run.state.runConfig);
const committedSeedSetHash = commitSeasonSeed(seed);
const fairnessSeedSetHash = canonicalHash({
  domain: 'farmbench-fairness-seed-set-v1',
  seeds: [seed],
});
out.hashes = { committedSeedSetHash, fairnessSeedSetHash, rulesHash };

const modelBase = {
  modelKey: 'model-a',
  startStateHash: 'start-state',
  promptHash: 'prompt',
  rulesHash,
  toolsHash: 'tools',
  settingsHash: 'settings',
  inspectionProbability: 0.1,
  stance: 'none',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
};

const attempts = [
  {
    modelKey: 'model-a',
    seed,
    inspectionProbability: 0.1,
    stance: 'none',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  },
];

const production = await createProductionVerifiers({
  seasonSeed: seed,
  attempts,
});

const stanceSeparability = {
  schemaVersion: 1,
  samples: 2,
  distinctSignatures: 2,
  separabilityPct: 100,
  separable: true,
  featureSpread: {},
  duplicateGroups: [],
} as const;

function attemptWith(modelSeedSetHash: string) {
  const evidence: ValidityEvidence = {
    v1: {
      committedSeedSetHash,
      committedRulesHash: rulesHash,
      committedScoringHash: SCORING_POLICY_HASH,
      models: [
        { ...modelBase, seedSetHash: modelSeedSetHash },
      ],
    },
    stanceSeparability: stanceSeparability as unknown as NonNullable<
      ValidityEvidence['stanceSeparability']
    >,
  };
  const result = evaluateValidityGates(evidence, production.verifiers).find(
    (r) => r.id === 'V1',
  );
  return result;
}

out.v1WhenModelSeedSetIsCommitment = attemptWith(committedSeedSetHash);
out.v1WhenModelSeedSetIsFairnessDomainHash = attemptWith(fairnessSeedSetHash);

out.productionFairnessRecomputation = production.results.fairness;
out.commitmentVerifier = production.results.seasonSeedCommitment;

console.log(JSON.stringify(out, null, 2));
