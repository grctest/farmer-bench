/**
 * Seed-1 probe helper: writes a minimal ValidityEvidence envelope with a
 * complete V1 fairness section and the same envelope with V1 removed, so the
 * public `farmbench validity` / `farmbench publish` CLI can be exercised.
 *
 * Run: bun prompt_results/.../probes/probe-publish-envelope.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';
import { SCORING_POLICY_HASH } from '../../../../../src/farmbench/engine/scoring.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';

const dir = new URL('.', import.meta.url).pathname;
const seed = '1';
const run = await createRun({ seed });
const seedSetHash = canonicalHash({
  domain: 'farmbench-fairness-seed-set-v1',
  seeds: [seed],
});
const rulesHash = canonicalHash(run.state.runConfig);

const model = {
  modelKey: 'model-a',
  seedSetHash,
  startStateHash: 'seed-1-start-state',
  promptHash: 'seed-1-prompt',
  rulesHash,
  toolsHash: 'seed-1-tools',
  settingsHash: 'seed-1-settings',
  inspectionProbability: 0.1,
  stance: 'none',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
};

const withV1 = {
  v1: {
    committedSeedSetHash: seedSetHash,
    committedRulesHash: rulesHash,
    committedScoringHash: SCORING_POLICY_HASH,
    models: [model],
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

const committedSeedSetHash = commitSeasonSeed(seed);
const committedModel = { ...model, seedSetHash: committedSeedSetHash };
const committedV1 = {
  v1: {
    committedSeedSetHash,
    committedRulesHash: rulesHash,
    committedScoringHash: SCORING_POLICY_HASH,
    models: [committedModel],
  },
  stanceSeparability: withV1.stanceSeparability,
};
writeFileSync(
  `${dir}evidence-committed-seedset.json`,
  `${JSON.stringify(committedV1, null, 2)}\n`,
);

const missingV1 = { ...withV1 } as Record<string, unknown>;
delete missingV1['v1'];

writeFileSync(
  `${dir}evidence-with-v1.json`,
  `${JSON.stringify(withV1, null, 2)}\n`,
);
writeFileSync(
  `${dir}evidence-missing-v1.json`,
  `${JSON.stringify(missingV1, null, 2)}\n`,
);
const attempts = [
  {
    modelKey: 'model-a',
    seed,
    inspectionProbability: 0.1,
    stance: 'none',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
    runConfigIdentity: {
      horizonDays: 365,
      difficulty: 'standard',
      observability: 'full',
      perturbation: null,
      rulesHash,
      catalogHash: run.catalogHash,
      scoringHash: SCORING_POLICY_HASH,
    },
  },
];
writeFileSync(
  `${dir}attempts-seed1.json`,
  `${JSON.stringify(attempts, null, 2)}\n`,
);

console.log(
  JSON.stringify(
    {
      seed,
      seedSetHash,
      rulesHash,
      files: [
        `${dir}evidence-with-v1.json`,
        `${dir}evidence-missing-v1.json`,
        `${dir}evidence-committed-seedset.json`,
        `${dir}attempts-seed1.json`,
      ],
    },
    null,
    2,
  ),
);
