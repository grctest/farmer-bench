/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stages 2-4: build the catalog bundle, exercise the source register,
 * provisional register and constant-inventory checks on both valid and
 * untagged inputs, and confirm the bundle carries a canonical hash.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-02-bundle-and-registers.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  buildCatalogBundle,
  hashCatalogBundle,
  hashCatalogProvenance,
  loadCatalogBundle,
} from '../../../../../src/farmbench/catalog/loader.ts';
import {
  assertSourceRegister,
  assertSourceRegisterRequired,
  assertSourceProvenanceEvidence,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
  type SourceRecord,
} from '../../../../../src/farmbench/catalog/source-register.ts';
import {
  assertProvisionalCoverage,
  assertProvisionalEstimate,
  assertProvisionalRegister,
  PROVISIONAL_REGISTER,
} from '../../../../../src/farmbench/catalog/provisional.ts';
import {
  assertCatalogConstantBindings,
  CATALOG_CONSTANT_BINDINGS,
} from '../../../../../src/farmbench/catalog/constant-inventory.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function attempt(name: string, fn: () => unknown): Record<string, unknown> {
  try {
    const result = fn();
    return { name, threw: false, result };
  } catch (error) {
    return {
      name,
      threw: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

const bundle = await loadCatalogBundle({ fresh: true });
const run = await createRun({ seed, catalog: bundle });

out.bundle = {
  hash: bundle.hash,
  recomputedHash: hashCatalogBundle(bundle),
  hashMatchesRecompute: bundle.hash === hashCatalogBundle(bundle),
  catalogProvenanceHash: bundle.catalogProvenanceHash,
  hashCatalogProvenance: hashCatalogProvenance(),
  runCatalogHash: run.catalogHash,
  runCatalogHashMatchesBundle: run.catalogHash === bundle.hash,
  frozen: Object.isFrozen(bundle),
  sourceRows: SOURCE_REGISTER.length,
  requiredRows: REQUIRED_SOURCE_CONSTANT_IDS.length,
  provisionalRows: PROVISIONAL_REGISTER.length,
  inventoryRows: CATALOG_CONSTANT_BINDINGS.length,
};

const lowConfidenceIds = SOURCE_REGISTER.filter(
  (record) => record.confidence === 'low',
).map((record) => record.constantId);
const operatorIds = SOURCE_REGISTER.filter(
  (record) => record.evidenceKind === 'operator-dataset',
).map((record) => record.constantId);
const registeredIds = [
  ...SOURCE_REGISTER.map((record) => record.constantId),
  ...PROVISIONAL_REGISTER.map((record) => record.constantId),
];

// Valid register paths (the same calls buildCatalogBundle makes).
out.validChecks = [
  attempt('assertSourceRegister(SOURCE_REGISTER)', () =>
    assertSourceRegister(SOURCE_REGISTER),
  ),
  attempt('assertSourceRegisterRequired(SOURCE_REGISTER)', () =>
    assertSourceRegisterRequired(SOURCE_REGISTER),
  ),
  attempt(
    'assertCatalogConstantBindings(registered ids)',
    () => assertCatalogConstantBindings(registeredIds),
  ),
  attempt('assertProvisionalRegister(PROVISIONAL_REGISTER)', () =>
    assertProvisionalRegister(PROVISIONAL_REGISTER),
  ),
  attempt(
    'assertProvisionalCoverage(low-confidence ids)',
    () => assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceIds),
  ),
  attempt('assertSourceProvenanceEvidence(operator rows)', () =>
    assertSourceProvenanceEvidence(SOURCE_REGISTER, {
      requireFor: operatorIds,
    }),
  ),
  attempt('buildCatalogBundle(loaded bundle)', () =>
    buildCatalogBundle(bundle).hash,
  ),
];

// Untagged / malformed inputs: these should fail closed.
const unsourcedRow: SourceRecord = {
  constantId: 'probe-untagged-price',
  source: '',
  citation: '',
  tolerancePct: null,
  retrievedAtIso: null,
  url: null,
  confidence: 'low',
};

const unaccountedRow: SourceRecord = {
  constantId: 'probe-unaccounted-price',
  source: 'internal_model',
  citation: 'probe only',
  tolerancePct: null,
  retrievedAtIso: null,
  url: null,
  confidence: 'high',
};

out.failClosedChecks = [
  attempt('assertSourceRegister([unsourced row])', () =>
    assertSourceRegister([...SOURCE_REGISTER, unsourcedRow]),
  ),
  attempt('assertSourceRegister([unaccounted row])', () =>
    assertSourceRegister([...SOURCE_REGISTER, unaccountedRow]),
  ),
  attempt('assertSourceRegisterRequired([unaccounted row])', () =>
    assertSourceRegisterRequired([...SOURCE_REGISTER, unaccountedRow]),
  ),
  attempt('assertCatalogConstantBindings(missing inventory id)', () =>
    assertCatalogConstantBindings([
      ...registeredIds.filter((id) => id !== 'EXCHANGE_FEE_BPS'),
    ]),
  ),
  attempt('assertProvisionalCoverage(missing low-confidence id)', () =>
    assertProvisionalCoverage(
      PROVISIONAL_REGISTER.filter(
        (estimate) => estimate.constantId !== 'weather-annual-precipitation-mm',
      ),
      lowConfidenceIds,
    ),
  ),
  attempt('assertProvisionalEstimate(empty owner/issue)', () =>
    assertProvisionalEstimate({
      constantId: 'probe-bad-provisional',
      value: 'unknown',
      owner: '',
      issue: '',
      tolerancePct: null,
    }),
  ),
  attempt(
    'assertSourceProvenanceEvidence(operator row without hash)',
    () =>
      assertSourceProvenanceEvidence(
        SOURCE_REGISTER.map((record) =>
          record.constantId === operatorIds[0]
            ? { ...record, contentHash: undefined }
            : record,
        ),
        { requireFor: [operatorIds[0] as string] },
      ),
  ),
];

console.log(JSON.stringify(out, null, 2));
