/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stage 6: inject an untagged price constant into the live constant inventory
 * (the path a new live settlement constant takes) and check whether the
 * register/inventory checks, bundle build and publication gate block it.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-04-untagged-injection.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import {
  buildCatalogBundle,
  loadCatalogBundle,
} from '../../../../../src/farmbench/catalog/loader.ts';
import {
  assertCatalogConstantBindings,
  CATALOG_CONSTANT_BINDINGS,
  type CatalogConstantBinding,
} from '../../../../../src/farmbench/catalog/constant-inventory.ts';
import {
  PROVISIONAL_REGISTER,
} from '../../../../../src/farmbench/catalog/provisional.ts';
import { SOURCE_REGISTER } from '../../../../../src/farmbench/catalog/source-register.ts';
import {
  catalogProvenanceGate,
} from '../../../../../src/farmbench/validity/gates.ts';
import { catalogProvenanceRegister } from '../../../../../src/farmbench/validity/catalog-provenance.ts';
import { collectAutomatedValidityEvidence } from '../../../../../src/farmbench/validity/evidence.ts';
import { evaluatePublicationGate } from '../../../../../src/farmbench/validity/publish-gate.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const dir = new URL('.', import.meta.url).pathname;

function attempt(name: string, fn: () => unknown): Record<string, unknown> {
  try {
    return { name, threw: false, result: fn() };
  } catch (error) {
    return {
      name,
      threw: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

const bundle = await loadCatalogBundle({ fresh: true });
const registeredIds = [
  ...SOURCE_REGISTER.map((record) => record.constantId),
  ...PROVISIONAL_REGISTER.map((estimate) => estimate.constantId),
];

const before = catalogProvenanceRegister();
out.beforeInjection = {
  counts: before.counts,
  catalogConstants: before.constants.filter((constant) =>
    ['EXCHANGE_FEE_BPS', 'AUCTION_COMMISSION_RATE', 'MALTING_PREMIUM_CENTS_PER_BU'].includes(
      constant.id,
    ),
  ),
};

const injected: CatalogConstantBinding = {
  constantId: 'PROBE_UNTAGGED_PRICE_CENTS',
  file: 'engine/markets.ts',
  symbol: 'EXCHANGE_FEE_BPS',
  unit: 'cents',
};
const mutableBindings = CATALOG_CONSTANT_BINDINGS as unknown as CatalogConstantBinding[];
mutableBindings.push(injected);

const after = catalogProvenanceRegister();
out.afterInjection = {
  counts: after.counts,
  injectedRow: after.constants.find(
    (constant) => constant.id === injected.constantId,
  ),
  untaggedCount: after.counts.untagged,
  inventoryIds: [...CATALOG_CONSTANT_BINDINGS.map((binding) => binding.constantId)],
};

out.injectedChecks = [
  attempt('assertCatalogConstantBindings(registered ids)', () =>
    assertCatalogConstantBindings(registeredIds),
  ),
  attempt('buildCatalogBundle(loaded bundle)', () =>
    buildCatalogBundle(bundle).hash,
  ),
];

out.catalogProvenanceGate = catalogProvenanceGate({
  provenanceHash: after.provenanceHash,
  counts: after.counts,
  uncoveredLowConfidence: after.uncoveredLowConfidence,
  provisionalGaps: after.provisionalGaps,
  retrievalBacked: after.retrievalBacked,
  constants: after.constants,
});

// Live publication-gate evaluation while the untagged inventory binding is
// present. Evidence is collected from the live register (untagged = 1).
const evidence = collectAutomatedValidityEvidence({
  collectDeterministicChecks: false,
});
const evidencePath = `${dir}evidence-untagged-inventory.json`;
writeFileSync(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
const decision = await evaluatePublicationGate([evidencePath], process.env, 'default', {
  collectHarnessEvidence: false,
});
out.publicationWithUntaggedInventory = {
  allowed: decision.allowed,
  reason: decision.reason,
  catalogProvenanceProblems: decision.catalogProvenanceProblems ?? null,
  evidenceUntaggedCount: evidence.catalogProvenance?.counts?.untagged ?? null,
};

// Remove the injected binding so this process ends in the clean state.
mutableBindings.pop();
const restored = catalogProvenanceRegister();
out.afterRestore = {
  untaggedCount: restored.counts.untagged,
  inventoryIds: [...CATALOG_CONSTANT_BINDINGS.map((binding) => binding.constantId)],
};

console.log(JSON.stringify(out, null, 2));
