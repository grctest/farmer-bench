/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stage 5: what the catalog bundle hash actually binds. Compares
 * hashCatalogBundle (run/provenance catalogHash) with hashCatalogProvenance
 * (the separate register digest) under catalog and register edits.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-03-hash-binding.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  buildCatalogBundle,
  hashCatalogBundle,
  hashCatalogProvenance,
  loadCatalogBundle,
} from '../../../../../src/farmbench/catalog/loader.ts';
import {
  PROVISIONAL_REGISTER,
  type ProvisionalEstimate,
} from '../../../../../src/farmbench/catalog/provisional.ts';
import {
  AUCTION_COMMISSION_RATE,
} from '../../../../../src/farmbench/engine/machinery.ts';
import { EXCHANGE_FEE_BPS } from '../../../../../src/farmbench/engine/markets.ts';
import { MALTING_PREMIUM_CENTS_PER_BU } from '../../../../../src/farmbench/engine/market-sale-paths.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const baseBundle = await loadCatalogBundle({ fresh: true });
const baseRun = await createRun({ seed, catalog: baseBundle });
const baseBundleHash = hashCatalogBundle(baseBundle);
const baseProvenanceHash = hashCatalogProvenance();

out.baseline = {
  bundleHash: baseBundleHash,
  provenanceHash: baseProvenanceHash,
  runCatalogHash: baseRun.catalogHash,
  bundleProvenanceHash: baseBundle.catalogProvenanceHash,
  catalogHashEqualsBundleHash: baseRun.catalogHash === baseBundle.hash,
  registerIdsWrittenAsConstantValues: {
    EXCHANGE_FEE_BPS,
    AUCTION_COMMISSION_RATE,
    MALTING_PREMIUM_CENTS_PER_BU,
  },
};

// 1) Catalog value edit: a market channel price premium.
const modifiedCatalog = structuredClone(baseBundle) as typeof baseBundle;
const channels = modifiedCatalog.markets.channels as Array<
  Record<string, unknown>
>;
const channel = channels.find((item) => item['id'] === 'coop_contract');
if (channel !== undefined) {
  channel['price_premium_pct'] = 150;
}
const modifiedBundleHash = hashCatalogBundle(modifiedCatalog);
const modifiedProvenanceHash = hashCatalogProvenance();
out.catalogValueEdit = {
  modifiedBundleHash,
  bundleHashChanged: modifiedBundleHash !== baseBundleHash,
  provenanceHashChanged: modifiedProvenanceHash !== baseProvenanceHash,
  provenanceHash: modifiedProvenanceHash,
};

// 1b) Catalog row-level provenance tag edit (crop economics confidence).
const modifiedTagged = structuredClone(baseBundle) as typeof baseBundle;
const firstCrop = modifiedTagged.crops.crops[0];
if (firstCrop !== undefined) {
  firstCrop.provenance.economics.confidence = 'high';
}
const modifiedTagBundleHash = hashCatalogBundle(modifiedTagged);
out.catalogProvenanceTagEdit = {
  modifiedTagBundleHash,
  bundleHashChanged: modifiedTagBundleHash !== baseBundleHash,
  provenanceHashChanged:
    hashCatalogProvenance() !== baseProvenanceHash,
};

// 2) Register metadata edit: change a provisional constant's value and
// tolerance without touching the live engine constant. Every register check
// still runs on buildCatalogBundle; only the separate provenance digest moves.
const provisionalTarget = PROVISIONAL_REGISTER.find(
  (estimate) => estimate.constantId === 'EXCHANGE_FEE_BPS',
);
if (provisionalTarget === undefined) {
  throw new Error('EXCHANGE_FEE_BPS missing from PROVISIONAL_REGISTER');
}
const originalValue = provisionalTarget.value;
const originalTolerance = provisionalTarget.tolerancePct;
const originalNumeric = provisionalTarget.numeric;
const mutableTarget = provisionalTarget as {
  value: string;
  tolerancePct: number | null;
  numeric?: { number: number; unit: string; text: string };
};
mutableTarget.value = '999';
mutableTarget.tolerancePct = 90;
mutableTarget.numeric = { number: 999, unit: 'basis points', text: '999' };
const registerEditedProvenanceHash = hashCatalogProvenance();
const registerEditedBundleHash = hashCatalogBundle(baseBundle);
let registerEditedBuild:
  | { threw: false; hash: string }
  | { threw: true; error: string };
try {
  registerEditedBuild = {
    threw: false,
    hash: buildCatalogBundle(baseBundle).hash,
  };
} catch (error) {
  registerEditedBuild = {
    threw: true,
    error: error instanceof Error ? error.message : String(error),
  };
}
mutableTarget.value = originalValue;
mutableTarget.tolerancePct = originalTolerance;
if (originalNumeric === undefined) {
  delete mutableTarget.numeric;
} else {
  mutableTarget.numeric = originalNumeric;
}

out.registerValueEdit = {
  registerEditedProvenanceHash,
  provenanceHashChanged: registerEditedProvenanceHash !== baseProvenanceHash,
  registerEditedBundleHash,
  bundleHashChanged: registerEditedBundleHash !== baseBundleHash,
  buildStillAccepted: registerEditedBuild,
  liveEngineConstant: EXCHANGE_FEE_BPS,
  registerValueEditAcceptedWithMismatchedValue: registerEditedBuild.threw === false,
};

// 3) Engine constant vs register value drift is not asserted by any load
// check: the register value is an echoed literal. Capture current values.
function provisionalValue(constantId: string): string | null {
  const row = PROVISIONAL_REGISTER.find(
    (estimate) => estimate.constantId === constantId,
  );
  return row?.value ?? null;
}
out.registerValueEchoes = {
  EXCHANGE_FEE_BPS: {
    live: EXCHANGE_FEE_BPS,
    register: provisionalValue('EXCHANGE_FEE_BPS'),
  },
  AUCTION_COMMISSION_RATE: {
    live: AUCTION_COMMISSION_RATE,
    register: provisionalValue('AUCTION_COMMISSION_RATE'),
  },
  MALTING_PREMIUM_CENTS_PER_BU: {
    live: MALTING_PREMIUM_CENTS_PER_BU,
    register: provisionalValue('MALTING_PREMIUM_CENTS_PER_BU'),
  },
};

// 4) Does a run's recorded catalog hash move when register metadata moves?
const afterRegisterRestore = hashCatalogProvenance();
out.runHashIndependence = {
  provenanceRestored: afterRegisterRestore === baseProvenanceHash,
  runCatalogHashStillBase: baseRun.catalogHash === baseBundleHash,
};

console.log(JSON.stringify(out, null, 2));
