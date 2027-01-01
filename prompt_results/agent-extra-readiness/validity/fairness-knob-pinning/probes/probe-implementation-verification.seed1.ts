/**
 * Seed-1 implementation verification probe for fairness-knob-pinning.
 *
 * Re-checks every finding (F1-F8) against the fixed tree. Run:
 *   bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-implementation-verification.seed1.ts
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { SCORING_POLICY_HASH } from '../../../../../src/farmbench/engine/scoring.ts';
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';
import { PROMPT_TEMPLATE_HASH } from '../../../../../src/farmbench/providers/prompt.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { loadRunResultRecords } from '../../../../../src/farmbench/runner/results.ts';
import { exportToolSchemas } from '../../../../../src/farmbench/tools/registry.ts';
import { assertFairnessSettings } from '../../../../../src/farmbench/validity/disclosure.ts';
import {
  evaluateValidityGates,
  type FairnessAttemptInput,
  type FairnessModelEvidence,
  type ValidityEvidence,
} from '../../../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const rulesHash = canonicalHash(run.state.runConfig);
const startStateHash = stateHash(run.state);
const catalogHash = run.catalogHash;
const modelSettings = { temperature: 0, toolMode: 'session' };

const attempt: FairnessAttemptInput = {
  modelKey: 'model-a',
  seed,
  inspectionProbability: 0.1,
  stance: 'none',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
  startStateHash,
  promptTemplateHash: PROMPT_TEMPLATE_HASH,
  modelSettings,
  catalogHash,
};

const production = await createProductionVerifiers({
  seasonSeed: seed,
  rulesHash,
  attempts: [attempt],
});
const recomputedModel = production.results.fairness?.models[0];
out.recomputedFairness = recomputedModel;

const stanceSeparability = {
  schemaVersion: 1,
  samples: 2,
  distinctSignatures: 2,
  separabilityPct: 100,
  separable: true,
  featureSpread: {},
  duplicateGroups: [],
} as const;

const modelEvidence: FairnessModelEvidence = {
  modelKey: 'model-a',
  seedSetHash: recomputedModel?.seedSetHash ?? '',
  startStateHash: recomputedModel?.startStateHash ?? '',
  promptHash: recomputedModel?.promptHash ?? '',
  rulesHash,
  toolsHash: recomputedModel?.toolsHash ?? '',
  settingsHash: recomputedModel?.settingsHash ?? '',
  catalogHash: recomputedModel?.catalogHash ?? '',
  inspectionProbability: 0.1,
  stance: 'none',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
};

const evidenceWith = (models: readonly FairnessModelEvidence[]): ValidityEvidence => ({
  v1: {
    committedSeedSetHash: recomputedModel?.seedSetHash ?? '',
    committedSeedCommitment: commitSeasonSeed(seed),
    committedRulesHash: rulesHash,
    committedScoringHash: SCORING_POLICY_HASH,
    models,
  },
  stanceSeparability,
});

const v1Of = (evidence: ValidityEvidence) =>
  evaluateValidityGates(evidence, production.verifiers).find((g) => g.id === 'V1');

// F1: the production verifier path must satisfiable V1 end to end.
out.F1_v1WithProductionVerifiers = v1Of(evidenceWith([modelEvidence]));

// F2: empty or fabricated pin hashes must fail V1.
out.F2_emptyPins = v1Of(
  evidenceWith([
    {
      ...modelEvidence,
      startStateHash: '',
      promptHash: '',
      toolsHash: '',
      settingsHash: '',
      catalogHash: '',
    },
  ]),
);
out.F2_fabricatedStartState = v1Of(
  evidenceWith([{ ...modelEvidence, startStateHash: 'fabricated' }]),
);

// F3: the catalog hash is part of the V1 record and must match the manifest.
out.F3_catalogHashOnRecord = Object.hasOwn(modelEvidence, 'catalogHash');
out.F3_catalogMismatch = v1Of(
  evidenceWith([{ ...modelEvidence, catalogHash: 'other-catalog' }]),
);

// F4: the fairness bundle derives every pin from the manifests.
const { fairnessBundleFromSeason } = await import(
  '../../../../../src/farmbench/validity/evidence.ts'
);
const bundle = fairnessBundleFromSeason(
  [
    {
      modelKey: 'model-a',
      seed,
      stance: 'none',
      inspectionProbability: 0.1,
      startStateHash,
      promptTemplateHash: PROMPT_TEMPLATE_HASH,
      modelSettings,
      runConfigIdentity: {
        rulesHash,
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
        catalogHash,
      },
    },
  ],
  { stanceSeparability },
);
out.F4_bundlePins = {
  startStateHash: bundle.models?.[0]?.startStateHash === startStateHash,
  promptHash: bundle.models?.[0]?.promptHash === PROMPT_TEMPLATE_HASH,
  toolsHash:
    bundle.models?.[0]?.toolsHash ===
    canonicalHash(exportToolSchemas().map((schema) => schema.name)),
  settingsHash: bundle.models?.[0]?.settingsHash === canonicalHash(modelSettings),
  catalogHash: bundle.models?.[0]?.catalogHash === catalogHash,
  rulesHash: bundle.committedRulesHash === rulesHash,
};

// F5: the advertised `missing` observability level must be runnable.
try {
  const missingRun = await createRun({ seed, observability: 'missing' });
  out.F5_observabilityMissing = {
    ok: true,
    observability: missingRun.state.runConfig.observability,
  };
} catch (error) {
  out.F5_observabilityMissing = {
    ok: false,
    error: error instanceof Error ? error.message : String(error),
  };
}

// F6: the agent-facing tools must name the knobs and the run projection.
const session = createSession(run);
const validity = await invokeTool(session, 'get_validity_status');
const validityData = validity.data as {
  readonly fairness?: { readonly knobs?: readonly { readonly id: string }[] };
};
out.F6_validityKnobs = validityData.fairness?.knobs?.map((knob) => knob.id) ?? [];
const observation = await invokeTool(session, 'get_observation');
const observationData = observation.data as Record<string, unknown>;
out.F6_observationRunConfig = observationData['runConfig'] ?? null;

// F7: a fresh data dir with no results/ must load as an empty board.
const freshDir = mkdtempSync(join(tmpdir(), 'farmbench-fk-fresh-'));
try {
  const records = await loadRunResultRecords(freshDir);
  out.F7_freshDirRecords = records.length;
} catch (error) {
  out.F7_freshDirRecords = {
    error: error instanceof Error ? error.message : String(error),
  };
}

// F8: assertFairnessSettings rejects empty pins and has a live caller.
try {
  assertFairnessSettings(recomputedModel?.seedSetHash ?? '', [
    { ...modelEvidence, startStateHash: '' },
  ]);
  out.F8_assertFairnessSettings = 'accepted empty pin';
} catch (error) {
  out.F8_assertFairnessSettings = `rejected: ${
    error instanceof Error ? error.message : String(error)
  }`;
}

console.log(JSON.stringify(out, null, 2));
