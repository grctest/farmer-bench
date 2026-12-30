/**
 * Fixed-seed (seed 1) probe for the fairness-knob-pinning farmer audit.
 *
 * Stage 5: is the catalog — which changes prices, crop rows and calibration a
 * model sees — pinned by the fairness evidence record?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-catalog-coverage.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import type { FairnessModelEvidence } from '../../../../../src/farmbench/validity/gates.ts';
import { attemptRunConfigIdentity } from '../../../../../src/farmbench/season/attempt.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function obsHash(run: Awaited<ReturnType<typeof createRun>>): string {
  const observation = JSON.parse(
    JSON.stringify(buildObservation(run.state, { catalog: run.catalog, seed: run.seed })),
  ) as unknown;
  return canonicalHash(observation);
}

const baseCatalog = await loadCatalogBundle();
const baseRun = await createRun({ seed, catalog: baseCatalog });
const baseHash = obsHash(baseRun);

// Change a catalog price the agent can read (ecosystem credit price).
const modified = structuredClone(baseCatalog) as typeof baseCatalog;
const programs = (modified as any).ecosystemMarkets?.programs as any[] | undefined;
if (programs !== undefined && programs[0] !== undefined) {
  programs[0].credit_price_cents = (programs[0].credit_price_cents ?? 0) + 5000;
}
(modified as any).hash = `${baseCatalog.hash}-modified`;

const modifiedRun = await createRun({ seed, catalog: modified });
const modifiedHash = obsHash(modifiedRun);

out.catalogAffectsObservation = {
  baseCatalogHash: baseRun.catalogHash,
  modifiedCatalogHash: modifiedRun.catalogHash,
  baseObservationHash: baseHash,
  modifiedObservationHash: modifiedHash,
  observationDiffers: modifiedHash !== baseHash,
};

// Which run-level identity facts exist, vs what V1 evidence can pin.
out.identity = {
  attemptRunConfigIdentity: attemptRunConfigIdentity(modified, {}, 365),
  fairnessModelEvidenceFields: [
    'modelKey',
    'seedSetHash',
    'startStateHash',
    'promptHash',
    'rulesHash',
    'toolsHash',
    'settingsHash',
    'inspectionProbability',
    'stance',
    'difficulty',
    'observability',
    'perturbation',
  ] satisfies readonly (keyof FairnessModelEvidence)[],
  fairnessModelEvidenceHasCatalogHash: Object.keys({
    modelKey: '',
    seedSetHash: '',
    startStateHash: '',
    promptHash: '',
    rulesHash: '',
    toolsHash: '',
    settingsHash: '',
    inspectionProbability: 0,
    stance: '',
    difficulty: '',
    observability: '',
    perturbation: '',
  }).includes('catalogHash'),
};

console.log(JSON.stringify(out, null, 2));
