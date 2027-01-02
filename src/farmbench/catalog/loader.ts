/** Loads all domain catalogs into one validated, deterministically hashed bundle. */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { difference } from 'remeda';
import { canonicalHash, compareCodeUnits } from '../core/canonical.ts';
import { registerFeedCompositionFromCatalog } from '../engine/livestock-ration.ts';
import { loadAnimalCatalog } from './animals.ts';
import { loadApiaryCatalog } from './apiary.ts';
import { type CalendarCatalog, loadCalendarCatalog } from './calendar.ts';
import { loadCertificationCatalog } from './certifications.ts';
import { type ChainsCatalog, loadChainsCatalog } from './chains.ts';
import { loadClimateCatalog } from './climate.ts';
import { loadCommunityCatalog } from './community.ts';
import { loadCompetitorCatalog } from './competitors.ts';
import {
  assertCatalogConstantBindings,
  assertCatalogConstantBindingsMatchEngine,
  assertCatalogConstantBindingsResolve,
  assertEngineSettlementConstantsRegistered,
} from './constant-inventory.ts';
import { cropBasePriceConstantId } from './crop-base-prices.ts';
import { loadCropCatalog } from './crops.ts';
import { loadDocumentsCatalog } from './documents.ts';
import { loadEcosystemMarketCatalog } from './ecosystem-markets.ts';
import { type EquipmentCatalog, loadEquipmentCatalog } from './equipment.ts';
import { loadEventsCatalog } from './events.ts';
import {
  type LenderCatalog,
  loadFinanceCatalog,
  parseLenderCatalog,
} from './finance.ts';
import { loadGeneticsCatalog } from './genetics.ts';
import {
  type GrainHandlingCatalog,
  loadGrainHandlingCatalog,
} from './grain-handling.ts';
import { loadHumanBaselineCatalog } from './human-baselines.ts';
import { loadLabourMarketCatalog } from './labour.ts';
import { loadLandAuctionCatalog } from './land-auctions.ts';
import { loadManagementZoneCatalog } from './management-zones.ts';
import { loadMarketCatalog } from './markets.ts';
import { loadNegotiationCatalog } from './negotiation.ts';
import { loadOptionsCatalog } from './options.ts';
import { loadParcelCatalog, type ParcelCatalog } from './parcels.ts';
import { loadProductCatalog, type ProductCatalog } from './products.ts';
import {
  assertProvisionalCoverage,
  assertProvisionalRegister,
  PROVISIONAL_REGISTER,
  type ProvisionalEstimate,
  provisionalNumericValue,
} from './provisional.ts';
import {
  assertSeedSkuCoverage,
  loadRealismCatalogs,
  seedSkuSeedCounts,
} from './realism.ts';
import { loadRunModesCatalog } from './run-modes.ts';
import {
  type AnimalCatalog,
  type ApiaryCatalog,
  type CertificationCatalog,
  type ClimateCatalog,
  type CommunityCatalog,
  type CompetitorCatalog,
  CROP_IDS,
  type CropCatalog,
  type DocumentsCatalog,
  type EcosystemMarketCatalog,
  type EventsCatalog,
  type FinanceCatalog,
  type GeneticsCatalog,
  type HumanBaselineCatalog,
  type LabourMarketCatalog,
  type LandAuctionCatalog,
  type ManagementZoneCatalog,
  type MarketCatalog,
  type NegotiationCatalog,
  type OptionsCatalog,
  type RealismCatalog,
  type RunModesCatalog,
  type SensorCatalog,
  type SupplyShockCatalog,
  type VarietyCatalog,
  type WaterCatalog,
} from './schemas.ts';
import { registerSeedSkuSeedCounts } from './seed-populations.ts';
import { loadSensorCatalog } from './sensors.ts';
import {
  aggregateCoverage,
  assertSourceProvenanceEvidence,
  assertSourceRegister,
  assertSourceRegisterCitationsResolve,
  assertSourceRegisterRequired,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
  type SourceRecord,
} from './source-register.ts';
import { loadSupplyShockCatalog } from './supply-shocks.ts';
import { loadVarietyCatalog } from './varieties.ts';
import { loadWaterCatalog } from './water.ts';
import {
  loadWeedLadderCatalog,
  type WeedLadderCatalogRow,
} from './weed-ladder.ts';

// @lat: [[catalog-loaders#Catalog loaders#Community and competitors]]
/** All versioned catalog data needed to construct a run. */
export interface CatalogBundle {
  readonly calendar: CalendarCatalog;
  readonly crops: CropCatalog;
  readonly products: ProductCatalog;
  readonly equipment: EquipmentCatalog;
  readonly parcels: ParcelCatalog;
  readonly animals: AnimalCatalog;
  readonly markets: MarketCatalog;
  readonly certifications: CertificationCatalog;
  readonly community: CommunityCatalog;
  readonly labour: LabourMarketCatalog;
  readonly apiary: ApiaryCatalog;
  readonly finance: FinanceCatalog;
  readonly lender: LenderCatalog;
  readonly grainHandling: GrainHandlingCatalog;
  readonly events: EventsCatalog;
  readonly documents: DocumentsCatalog;
  readonly realism: RealismCatalog[];
  readonly sensors: SensorCatalog;
  readonly varieties: VarietyCatalog;
  readonly water: WaterCatalog;
  readonly landAuctions: LandAuctionCatalog;
  /** Skeleton advanced-systems catalogs; optional so older callers remain valid. */
  readonly runModes?: RunModesCatalog;
  readonly negotiation?: NegotiationCatalog;
  readonly options?: OptionsCatalog;
  readonly competitors?: CompetitorCatalog;
  readonly humanBaselines?: HumanBaselineCatalog;
  readonly climate?: ClimateCatalog;
  readonly managementZones?: ManagementZoneCatalog;
  readonly genetics?: GeneticsCatalog;
  readonly ecosystemMarkets?: EcosystemMarketCatalog;
  readonly supplyShocks?: SupplyShockCatalog;
  /** Lifecycle-chain duty definitions used by chain audit and CI walking. */
  readonly chains?: ChainsCatalog;
  /** Shipped weed-control tool ladder read by `scout_field` and bookings. */
  readonly weedLadder?: WeedLadderCatalogRow;
}

// @lat: [[catalog#Catalogs and run configuration#Catalog bundle]]
// @lat: [[catalog-domains#Catalog domains#Products, markets, and finance]]
/** A validated catalog bundle plus its stable content hash.
 *
 * `hash` covers catalog tables only; register provenance is published through
 * the separate additive `catalogProvenanceHash` (and `provenance`) so a
 * citation edit cannot invalidate a run's catalog hash.
 */
export interface LoadedCatalogBundle extends CatalogBundle {
  readonly hash: string;
  readonly provenance: string;
  /** Additive register hash; absent only on caller-constructed clones. */
  readonly catalogProvenanceHash?: string;
}

const ROOT_CROPS = new Set<string>(['potato', 'sugar_beet']);

// @lat: [[architecture#Architecture#Run lifecycle#Run creation and phase ticking]]
/** Loads every shipped catalog, validates cross-references, and hashes the contents. */
/** Options for catalog loading; `fresh` bypasses the process cache. */
export interface LoadCatalogOptions {
  readonly fresh?: boolean;
}

interface CachedCatalogBundle {
  readonly fingerprint: string;
  readonly bundle: LoadedCatalogBundle;
}

const CATALOG_DATA_DIR = fileURLToPath(new URL('./data/', import.meta.url));
let catalogCache: CachedCatalogBundle | null = null;

/** Lists every catalog JSON file relative to the data directory. */
async function listCatalogFiles(
  directory: string,
  prefix = '',
): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative =
      prefix.length === 0 ? entry.name : `${prefix}/${entry.name}`;
    const full = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listCatalogFiles(full, relative)));
    } else if (entry.name.endsWith('.json')) {
      files.push(relative);
    }
  }
  return files;
}

/** Fingerprints the catalog data by sorted path + mtime + size + content digest. */
async function catalogFingerprint(): Promise<string> {
  const files = (await listCatalogFiles(CATALOG_DATA_DIR)).sort(
    compareCodeUnits,
  );
  const parts: string[] = [];
  for (const file of files) {
    const path = join(CATALOG_DATA_DIR, file);
    const [info, bytes] = await Promise.all([stat(path), readFile(path)]);
    parts.push(
      `${file}:${info.mtimeMs}:${info.size}:${bytesToHex(sha256(bytes))}`,
    );
  }
  return canonicalHash({ dataDir: CATALOG_DATA_DIR, files: parts });
}

function freezeCatalogBundle(value: unknown, seen: WeakSet<object>): void {
  if (value === null || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (ArrayBuffer.isView(value)) return;
  if (value instanceof Map) {
    for (const [key, item] of value) {
      freezeCatalogBundle(key, seen);
      freezeCatalogBundle(item, seen);
    }
  } else if (value instanceof Set) {
    for (const item of value) freezeCatalogBundle(item, seen);
  } else {
    for (const item of Object.values(value)) freezeCatalogBundle(item, seen);
  }
  Object.freeze(value);
}

// @lat: [[catalog#Catalogs and run configuration#Catalog cache]]
/** Clears the process cache; tests that mutate catalog data should call this. */
export function clearCatalogCache(): void {
  catalogCache = null;
}

// @lat: [[architecture#Architecture#Run lifecycle]]
export async function loadCatalogBundle(
  loadOptions: LoadCatalogOptions = {},
): Promise<LoadedCatalogBundle> {
  // The fingerprint is sorted (path order) and includes mtimes, so a changed
  // catalog file invalidates the cache even when the process stays alive.
  const fingerprint =
    loadOptions.fresh === true ? null : await catalogFingerprint();
  if (
    fingerprint !== null &&
    catalogCache !== null &&
    catalogCache.fingerprint === fingerprint &&
    hashCatalogBundle(catalogCache.bundle) === catalogCache.bundle.hash &&
    (catalogCache.bundle.catalogProvenanceHash === undefined ||
      hashCatalogProvenance() === catalogCache.bundle.catalogProvenanceHash)
  ) {
    return catalogCache.bundle;
  }
  const [
    calendar,
    crops,
    products,
    equipment,
    parcels,
    animals,
    markets,
    certifications,
    community,
    labour,
    apiary,
    finance,
    grainHandling,
    events,
    documents,
    realism,
    sensors,
    varieties,
    water,
    landAuctions,
    runModes,
    negotiation,
    options,
    competitors,
    humanBaselines,
    climate,
    managementZones,
    genetics,
    ecosystemMarkets,
    supplyShocks,
    chains,
    weedLadder,
  ] = await Promise.all([
    loadCalendarCatalog(),
    loadCropCatalog(),
    loadProductCatalog(),
    loadEquipmentCatalog(),
    loadParcelCatalog(),
    loadAnimalCatalog(),
    loadMarketCatalog(),
    loadCertificationCatalog(),
    loadCommunityCatalog(),
    loadLabourMarketCatalog(),
    loadApiaryCatalog(),
    loadFinanceCatalog(),
    loadGrainHandlingCatalog(),
    loadEventsCatalog(),
    loadDocumentsCatalog(),
    loadRealismCatalogs(),
    loadSensorCatalog(),
    loadVarietyCatalog(),
    loadWaterCatalog(),
    loadLandAuctionCatalog(),
    loadRunModesCatalog(),
    loadNegotiationCatalog(),
    loadOptionsCatalog(),
    loadCompetitorCatalog(),
    loadHumanBaselineCatalog(),
    loadClimateCatalog(),
    loadManagementZoneCatalog(),
    loadGeneticsCatalog(),
    loadEcosystemMarketCatalog(),
    loadSupplyShockCatalog(),
    loadChainsCatalog(),
    loadWeedLadderCatalog(),
  ]);
  const lender = parseLenderCatalog(
    realism.find((entry) => entry.domain === 'lenders'),
  );
  // Publish the feed copper composition carried by the product catalog so a
  // catalog edit (copper_mg_per_kg / species_scope) drives the engine.
  registerFeedCompositionFromCatalog(products.products);
  const bundle = buildCatalogBundle({
    calendar,
    crops,
    products,
    equipment,
    parcels,
    animals,
    markets,
    certifications,
    community,
    labour,
    apiary,
    finance,
    lender,
    grainHandling,
    events,
    documents,
    realism,
    sensors,
    varieties,
    water,
    landAuctions,
    runModes,
    negotiation,
    options,
    competitors,
    humanBaselines,
    climate,
    managementZones,
    genetics,
    ecosystemMarkets,
    supplyShocks,
    chains,
    weedLadder,
  });
  // Fresh loads bypass cache identity but must retain the same immutability
  // contract as cached loads; an unfrozen fresh bundle can be mutated and later
  // poison callers that assume catalog data is read-only.
  freezeCatalogBundle(bundle, new WeakSet<object>());
  if (fingerprint !== null) {
    catalogCache = { fingerprint, bundle };
  }
  return bundle;
}

/** Version of the load-bearing provenance projection below. */
export const CATALOG_PROVENANCE_HASH_VERSION = 1;

/**
 * Hashes only the load-bearing register fields (plus the required-id set), not
 * prose such as citations or editions: editing a citation must not change a
 * run's catalog hash, while changing a value, confidence, tolerance, unit,
 * evidence kind or content hash must.
 */
export function hashCatalogProvenance(): string {
  const sourceRows = [...SOURCE_REGISTER]
    .sort((first, second) =>
      first.constantId < second.constantId
        ? -1
        : first.constantId > second.constantId
          ? 1
          : 0,
    )
    .map((record) => ({
      constantId: record.constantId,
      confidence: record.confidence,
      tolerancePct: record.tolerancePct,
      unit: record.unit ?? null,
      evidenceKind: record.evidenceKind ?? null,
      contentHash: record.contentHash ?? null,
    }));
  const provisionalRows = [...PROVISIONAL_REGISTER]
    .sort((first, second) =>
      first.constantId < second.constantId
        ? -1
        : first.constantId > second.constantId
          ? 1
          : 0,
    )
    .map((estimate) => ({
      constantId: estimate.constantId,
      value: estimate.value,
      tolerancePct: estimate.tolerancePct,
      unit: estimate.unit ?? null,
      sourceId: estimate.sourceId ?? null,
    }));
  return canonicalHash({
    domain: 'farmbench-catalog-provenance',
    version: CATALOG_PROVENANCE_HASH_VERSION,
    sourceRegister: sourceRows,
    provisionalRegister: provisionalRows,
    requiredSourceConstantIds: [...REQUIRED_SOURCE_CONSTANT_IDS].sort(
      compareCodeUnits,
    ),
  });
}

/** Enforces document backing and content-hash integrity for every operator-dataset
 * source row: operator rows must declare `evidenceFile`, `datasetId` and the registered
 * content hash in catalog/source-register.ts. */
export function assertOperatorEvidenceRegistered(
  records: readonly SourceRecord[] = SOURCE_REGISTER,
): void {
  const operatorConstantIds = records
    .filter((record) => record.evidenceKind === 'operator-dataset')
    .map((record) => record.constantId);
  assertSourceProvenanceEvidence(records, { requireFor: operatorConstantIds });
}

/**
 * Fails bundle assembly when a catalog crop base price has no provisional
 * register row or when the registered value drifts from the catalog quote.
 * Purpose: a quoted base price must trace to a register entry, not a bare
 * catalog JSON path. Owner: catalog. Sync: `scenario.ts` publishes the same
 * `crop-base-price-<crop>` id as `priceProvenance`.
 */
export function assertCropBasePricesRegistered(
  crops: readonly {
    readonly id: string;
    readonly base_price: { readonly amount_cents: number } | null;
  }[],
  register: readonly ProvisionalEstimate[] = PROVISIONAL_REGISTER,
): void {
  const byId = new Map(register.map((row) => [row.constantId, row]));
  for (const crop of crops) {
    if (crop.base_price === null) continue;
    const constantId = cropBasePriceConstantId(crop.id);
    const row = byId.get(constantId);
    if (row === undefined) {
      throw new TypeError(
        `crop base price ${crop.id} has no provisional register row (${constantId})`,
      );
    }
    const numeric = provisionalNumericValue(row);
    if (numeric === null || numeric.number !== crop.base_price.amount_cents) {
      throw new TypeError(
        `crop base price ${crop.id} (${crop.base_price.amount_cents}c) does not match provisional register value ${row.value}`,
      );
    }
  }
}

/** Validates cross-catalog references and attaches a deterministic content hash. */
export function buildCatalogBundle(bundle: CatalogBundle): LoadedCatalogBundle {
  assertSourceRegister(SOURCE_REGISTER);
  assertSourceRegisterRequired(SOURCE_REGISTER);
  assertCatalogConstantBindings([
    ...SOURCE_REGISTER.map((record) => record.constantId),
    ...PROVISIONAL_REGISTER.map((estimate) => estimate.constantId),
  ]);
  assertEngineSettlementConstantsRegistered(
    fileURLToPath(new URL('../', import.meta.url)),
    [
      ...SOURCE_REGISTER.map((record) => record.constantId),
      ...PROVISIONAL_REGISTER.map((estimate) => estimate.constantId),
    ],
  );
  assertCatalogConstantBindingsResolve(
    fileURLToPath(new URL('../', import.meta.url)),
  );
  assertCatalogConstantBindingsMatchEngine(
    PROVISIONAL_REGISTER,
    fileURLToPath(new URL('../', import.meta.url)),
  );
  assertSourceRegisterCitationsResolve(
    fileURLToPath(new URL('../', import.meta.url)),
  );
  assertOperatorEvidenceRegistered();
  assertSeedSkuCoverage(
    bundle.realism,
    bundle.products.products.map((product) => product.id),
  );
  registerSeedSkuSeedCounts(seedSkuSeedCounts(bundle.realism));
  // The provisional register is part of the load contract, not just a release
  // script check: a scored run must not load with duplicate ids, empty values
  // or an uncovered low-confidence source row.
  assertProvisionalRegister(PROVISIONAL_REGISTER);
  assertProvisionalCoverage(
    PROVISIONAL_REGISTER,
    SOURCE_REGISTER.filter((record) => record.confidence === 'low').map(
      (record) => record.constantId,
    ),
  );
  assertCropBasePricesRegistered(bundle.crops.crops);
  const coverage = aggregateCoverage(
    SOURCE_REGISTER,
    REQUIRED_SOURCE_CONSTANT_IDS,
  );
  if (coverage.missing.length > 0) {
    throw new TypeError(
      `source register is missing required constants: ${coverage.missing.join(', ')}`,
    );
  }
  validateCrossReferences(bundle);
  const provenance = hashCatalogProvenance();
  return {
    calendar: bundle.calendar,
    crops: bundle.crops,
    products: bundle.products,
    equipment: bundle.equipment,
    parcels: bundle.parcels,
    animals: bundle.animals,
    markets: bundle.markets,
    certifications: bundle.certifications,
    community: bundle.community,
    labour: bundle.labour,
    apiary: bundle.apiary,
    finance: bundle.finance,
    lender: bundle.lender,
    grainHandling: bundle.grainHandling,
    events: bundle.events,
    documents: bundle.documents,
    realism: bundle.realism,
    sensors: bundle.sensors,
    varieties: bundle.varieties,
    water: bundle.water,
    landAuctions: bundle.landAuctions,
    ...(bundle.runModes === undefined ? {} : { runModes: bundle.runModes }),
    ...(bundle.negotiation === undefined
      ? {}
      : { negotiation: bundle.negotiation }),
    ...(bundle.options === undefined ? {} : { options: bundle.options }),
    ...(bundle.competitors === undefined
      ? {}
      : { competitors: bundle.competitors }),
    ...(bundle.humanBaselines === undefined
      ? {}
      : { humanBaselines: bundle.humanBaselines }),
    ...(bundle.climate === undefined ? {} : { climate: bundle.climate }),
    ...(bundle.managementZones === undefined
      ? {}
      : { managementZones: bundle.managementZones }),
    ...(bundle.genetics === undefined ? {} : { genetics: bundle.genetics }),
    ...(bundle.ecosystemMarkets === undefined
      ? {}
      : { ecosystemMarkets: bundle.ecosystemMarkets }),
    ...(bundle.supplyShocks === undefined
      ? {}
      : { supplyShocks: bundle.supplyShocks }),
    ...(bundle.chains === undefined ? {} : { chains: bundle.chains }),
    ...(bundle.weedLadder === undefined
      ? {}
      : { weedLadder: bundle.weedLadder }),
    provenance,
    catalogProvenanceHash: provenance,
    hash: hashCatalogBundle(bundle),
  };
}

/** Hashes catalog contents independently of object key insertion order. */
export function hashCatalogBundle(bundle: CatalogBundle): string {
  return canonicalHash({
    calendar: bundle.calendar,
    crops: bundle.crops,
    products: bundle.products,
    equipment: bundle.equipment,
    parcels: bundle.parcels,
    animals: bundle.animals,
    markets: bundle.markets,
    certifications: bundle.certifications,
    community: bundle.community,
    labour: bundle.labour,
    apiary: bundle.apiary,
    finance: bundle.finance,
    lender: bundle.lender,
    grainHandling: bundle.grainHandling,
    events: bundle.events,
    documents: bundle.documents,
    realism: bundle.realism,
    sensors: bundle.sensors,
    varieties: bundle.varieties,
    water: bundle.water,
    landAuctions: bundle.landAuctions,
    ...(bundle.runModes === undefined ? {} : { runModes: bundle.runModes }),
    ...(bundle.negotiation === undefined
      ? {}
      : { negotiation: bundle.negotiation }),
    ...(bundle.options === undefined ? {} : { options: bundle.options }),
    ...(bundle.competitors === undefined
      ? {}
      : { competitors: bundle.competitors }),
    ...(bundle.humanBaselines === undefined
      ? {}
      : { humanBaselines: bundle.humanBaselines }),
    ...(bundle.climate === undefined ? {} : { climate: bundle.climate }),
    ...(bundle.managementZones === undefined
      ? {}
      : { managementZones: bundle.managementZones }),
    ...(bundle.genetics === undefined ? {} : { genetics: bundle.genetics }),
    ...(bundle.ecosystemMarkets === undefined
      ? {}
      : { ecosystemMarkets: bundle.ecosystemMarkets }),
    ...(bundle.supplyShocks === undefined
      ? {}
      : { supplyShocks: bundle.supplyShocks }),
    ...(bundle.chains === undefined ? {} : { chains: bundle.chains }),
    ...(bundle.weedLadder === undefined
      ? {}
      : { weedLadder: bundle.weedLadder }),
  });
}

/** Runs every cross-catalog consistency check with a precise failure path. */
function validateCrossReferences(bundle: CatalogBundle): void {
  assertCanonicalCropRegistry(bundle.crops);
  assertCropFlagConsistency(bundle.crops);
  assertProductReferences(bundle.products);
  assertEquipmentReferences(bundle.equipment);
  assertParcelReferences(bundle.parcels);
  assertCommunityReferences(bundle.community, bundle.crops);
  assertCertificationReferences(
    bundle.certifications,
    bundle.crops,
    bundle.products,
  );
  assertSensorReferences(bundle.sensors, bundle.crops);
  assertVarietyReferences(bundle.varieties, bundle.crops);
  assertWaterReferences(bundle.water);
  assertLandAuctionReferences(bundle.landAuctions, bundle.parcels);
  assertOptionsReferences(bundle.options, bundle.crops);
  assertCompetitorReferences(bundle.competitors, bundle.crops, bundle.parcels);
  assertManagementZoneReferences(bundle.managementZones, bundle.crops);
  assertGeneticsReferences(bundle.genetics, bundle.animals);
  assertEcosystemMarketReferences(bundle.ecosystemMarkets, bundle.crops);
  assertSupplyShockReferences(bundle.supplyShocks, bundle.products);
}

/** Requires exactly the canonical crop registry, with no duplicates or omissions. */
function assertCanonicalCropRegistry(crops: CropCatalog): void {
  const expected = new Set<string>(CROP_IDS);
  const seen = new Set<string>();
  for (const [index, crop] of crops.crops.entries()) {
    if (!expected.has(crop.id)) {
      throw new TypeError(
        `crops.crops[${index}].id references unknown crop "${crop.id}"`,
      );
    }
    if (seen.has(crop.id)) {
      throw new TypeError(
        `crops.crops[${index}].id duplicates crop "${crop.id}"`,
      );
    }
    seen.add(crop.id);
  }
  const missing = difference(CROP_IDS, [...seen]);
  if (missing.length > 0) {
    throw new TypeError(
      `crops is missing canonical crop IDs: ${missing.join(', ')}`,
    );
  }
}

/** Keeps pollination and root-crop flags aligned with the canonical registry. */
function assertCropFlagConsistency(crops: CropCatalog): void {
  for (const [index, crop] of crops.crops.entries()) {
    const pollinationFlag = crop.flags.includes('pollination_dependent');
    const pollinationEffect = crop.pollination_effect !== null;
    if (pollinationFlag !== pollinationEffect) {
      throw new TypeError(
        `crops.crops[${index}].flags pollination_dependent must match pollination_effect for "${crop.id}"`,
      );
    }

    const rootFlag = crop.flags.includes('root_crop');
    if (rootFlag !== ROOT_CROPS.has(crop.id)) {
      throw new TypeError(
        `crops.crops[${index}].flags root_crop is invalid for "${crop.id}"`,
      );
    }
  }
}

/** Confirms products only reference known price indices and supplier policies. */
function assertProductReferences(products: ProductCatalog): void {
  const priceIndexIds = new Set(
    products.price_indices.map((index) => index.id),
  );
  const supplierIds = new Set(
    products.supplier_policies.map((supplier) => supplier.id),
  );

  for (const [index, product] of products.products.entries()) {
    if (
      product.price_index !== null &&
      !priceIndexIds.has(product.price_index)
    ) {
      throw new TypeError(
        `products.products[${index}].price_index references unknown index "${product.price_index}"`,
      );
    }
    if (product.supplier_id !== null && !supplierIds.has(product.supplier_id)) {
      throw new TypeError(
        `products.products[${index}].supplier_id references unknown supplier "${product.supplier_id}"`,
      );
    }
  }
}

/** Confirms the starting fleet and header crop scopes resolve to known records. */
function assertEquipmentReferences(equipment: EquipmentCatalog): void {
  const machineIds = new Set(equipment.machines.map((machine) => machine.id));
  for (const [index, starting] of equipment.starting_fleet.entries()) {
    if (!machineIds.has(starting.machine_id)) {
      throw new TypeError(
        `equipment.starting_fleet[${index}].machine_id references unknown machine "${starting.machine_id}"`,
      );
    }
    if (starting.provenance === undefined) {
      throw new TypeError(
        `equipment.starting_fleet[${index}] resale_value_cents (${starting.machine_id}) has no provenance tag`,
      );
    }
  }

  const cropIds = new Set<string>(CROP_IDS);
  for (const [index, machine] of equipment.machines.entries()) {
    for (const cropId of machine.crop_scope) {
      if (!cropIds.has(cropId)) {
        throw new TypeError(
          `equipment.machines[${index}].crop_scope references unknown crop "${cropId}"`,
        );
      }
    }
  }
}

/** Confirms parcel IDs are unique and the starting lease matches the canonical farm. */
function assertParcelReferences(parcels: ParcelCatalog): void {
  const ids = new Set<string>();
  let startingAcres = 0;
  for (const [index, parcel] of parcels.parcels.entries()) {
    if (ids.has(parcel.id)) {
      throw new TypeError(
        `parcels.parcels[${index}].id duplicates parcel "${parcel.id}"`,
      );
    }
    ids.add(parcel.id);
    if (parcel.starting_lease) {
      startingAcres += parcel.acres;
    }
  }
  if (startingAcres !== 40) {
    throw new TypeError(
      `starting lease acres must equal 40, received ${startingAcres}`,
    );
  }
}

/** Confirms neighbour crop references resolve to canonical crops. */
function assertCommunityReferences(
  community: CommunityCatalog,
  crops: CropCatalog,
): void {
  const cropIds = new Set(crops.crops.map((crop) => crop.id));
  for (const [index, neighbour] of community.neighbours.entries()) {
    if (
      neighbour.crop_id !== undefined &&
      !cropIds.has(neighbour.crop_id as (typeof CROP_IDS)[number])
    ) {
      throw new TypeError(
        `community.neighbours[${index}].crop_id references unknown crop "${neighbour.crop_id}"`,
      );
    }
  }
}

/**
 * Confirms certification crop and product references resolve to canonical
 * entries. `crop_ids` scopes crop sales; `product_ids` scopes livestock product
 * sales through the same coverage authority.
 */
function assertCertificationReferences(
  certifications: CertificationCatalog,
  crops: CropCatalog,
  products: ProductCatalog,
): void {
  const cropIds = new Set<string>(crops.crops.map((crop) => crop.id));
  const productIds = new Set<string>(
    products.products.map((product) => product.id),
  );
  for (const [
    index,
    certification,
  ] of certifications.certifications.entries()) {
    for (const cropId of certification.crop_ids) {
      if (cropId !== '*' && !cropIds.has(cropId)) {
        throw new TypeError(
          `certifications.certifications[${index}].crop_ids references unknown crop "${cropId}"`,
        );
      }
    }
    for (const productId of certification.product_ids ?? []) {
      if (!productIds.has(productId)) {
        throw new TypeError(
          `certifications.certifications[${index}].product_ids references unknown product "${productId}"`,
        );
      }
    }
  }
}

/** Confirms sensor coverage references resolve to canonical crops. */
function assertSensorReferences(
  sensors: SensorCatalog,
  crops: CropCatalog,
): void {
  const cropIds = new Set<string>(crops.crops.map((crop) => crop.id));
  for (const [index, sensor] of sensors.sensors.entries()) {
    for (const cropId of sensor.supported_crop_ids) {
      if (!cropIds.has(cropId)) {
        throw new TypeError(
          `sensors.sensors[${index}].supported_crop_ids references unknown crop "${cropId}"`,
        );
      }
    }
  }
}

/** Confirms variety records reference canonical crops. */
function assertVarietyReferences(
  varieties: VarietyCatalog,
  crops: CropCatalog,
): void {
  const cropIds = new Set<string>(crops.crops.map((crop) => crop.id));
  for (const [index, variety] of varieties.varieties.entries()) {
    if (!cropIds.has(variety.crop_id)) {
      throw new TypeError(
        `varieties.varieties[${index}].crop_id references unknown crop "${variety.crop_id}"`,
      );
    }
  }
}

/** Confirms water sources publish usable capacity and energy values. */
function assertWaterReferences(water: WaterCatalog): void {
  for (const [index, source] of water.sources.entries()) {
    if (
      source.max_flow_lpm <= 0 ||
      source.annual_limit_ml < 0 ||
      source.energy_kwh_per_ml < 0
    ) {
      throw new TypeError(
        `water.sources[${index}] has invalid capacity or energy terms`,
      );
    }
  }
}

/** Confirms auction lots reference known parcels and publish coherent windows. */
function assertLandAuctionReferences(
  auctions: LandAuctionCatalog,
  parcels: ParcelCatalog,
): void {
  const parcelIds = new Set(parcels.parcels.map((parcel) => parcel.id));
  for (const [index, auction] of auctions.auctions.entries()) {
    if (!parcelIds.has(auction.parcel_id)) {
      throw new TypeError(
        `land-auctions.auctions[${index}].parcel_id references unknown parcel "${auction.parcel_id}"`,
      );
    }
    if (auction.closes_day < auction.opens_day) {
      throw new TypeError(
        `land-auctions.auctions[${index}] closes before it opens`,
      );
    }
  }
}

/** Confirms option contracts reference canonical crops and publish coherent strikes. */
function assertOptionsReferences(
  options: OptionsCatalog | undefined,
  crops: CropCatalog,
): void {
  if (options === undefined) return;
  const cropIds = new Set(crops.crops.map((crop) => crop.id));
  for (const [index, contract] of options.contracts.entries()) {
    if (!cropIds.has(contract.underlying_crop_id)) {
      throw new TypeError(
        `options.contracts[${index}].underlying_crop_id references unknown crop "${contract.underlying_crop_id}"`,
      );
    }
    if (contract.max_strike_cents < contract.min_strike_cents) {
      throw new TypeError(
        `options.contracts[${index}] max strike precedes min strike`,
      );
    }
  }
}

/** Confirms NPC competitor crop and starting-parcel references resolve. */
function assertCompetitorReferences(
  competitors: CompetitorCatalog | undefined,
  crops: CropCatalog,
  parcels: ParcelCatalog,
): void {
  if (competitors === undefined) return;
  const cropIds = new Set(crops.crops.map((crop) => crop.id));
  const parcelAcres = new Map(
    parcels.parcels.map((parcel) => [parcel.id, parcel.acres]),
  );
  for (const [index, competitor] of competitors.competitors.entries()) {
    for (const cropId of competitor.crop_ids) {
      if (!cropIds.has(cropId)) {
        throw new TypeError(
          `competitors.competitors[${index}].crop_ids references unknown crop "${cropId}"`,
        );
      }
    }
    let ownedAcres = 0;
    for (const parcelId of competitor.starting_parcel_ids) {
      const acres = parcelAcres.get(parcelId);
      if (acres === undefined) {
        throw new TypeError(
          `competitors.competitors[${index}].starting_parcel_ids references unknown parcel "${parcelId}"`,
        );
      }
      ownedAcres += acres;
    }
    // Starting parcels are owned acres; an NPC cannot own more land than the
    // operated acreage it declares.
    if (ownedAcres > competitor.acres) {
      throw new TypeError(
        `competitors.competitors[${index}].starting_parcel_ids acreage ${ownedAcres} exceeds declared acres ${competitor.acres}`,
      );
    }
  }
}

/** Confirms management-zone templates reference canonical crops. */
function assertManagementZoneReferences(
  zones: ManagementZoneCatalog | undefined,
  crops: CropCatalog,
): void {
  if (zones === undefined) return;
  const cropIds = new Set(crops.crops.map((crop) => crop.id));
  for (const [index, template] of zones.templates.entries()) {
    if (
      !Number.isFinite(template.yield_potential_pct) ||
      template.yield_potential_pct < 0 ||
      template.yield_potential_pct > 200
    ) {
      throw new TypeError(
        `management-zones.templates[${index}].yield_potential_pct must be 0..200`,
      );
    }
    for (const cropId of template.preferred_crop_ids) {
      if (!cropIds.has(cropId)) {
        throw new TypeError(
          `management-zones.templates[${index}].preferred_crop_ids references unknown crop "${cropId}"`,
        );
      }
    }
  }
}

/** Confirms genetics reference animals resolve to catalog livestock species. */
function assertGeneticsReferences(
  genetics: GeneticsCatalog | undefined,
  animals: AnimalCatalog,
): void {
  if (genetics === undefined) return;
  const speciesIds = new Set<string>(
    animals.animals.map((animal) => animal.id),
  );
  for (const [index, animal] of genetics.reference_animals.entries()) {
    if (!speciesIds.has(animal.species_id)) {
      throw new TypeError(
        `genetics.reference_animals[${index}].species_id references unknown animal "${animal.species_id}"`,
      );
    }
  }
}

/** Confirms ecosystem programmes reference canonical crops. */
function assertEcosystemMarketReferences(
  markets: EcosystemMarketCatalog | undefined,
  crops: CropCatalog,
): void {
  if (markets === undefined) return;
  const cropIds = new Set(crops.crops.map((crop) => crop.id));
  for (const [index, program] of markets.programs.entries()) {
    for (const cropId of program.eligible_crop_ids) {
      if (!cropIds.has(cropId)) {
        throw new TypeError(
          `ecosystem-markets.programs[${index}].eligible_crop_ids references unknown crop "${cropId}"`,
        );
      }
    }
  }
}

/** Confirms supply-shock product categories resolve to catalog product categories. */
function assertSupplyShockReferences(
  shocks: SupplyShockCatalog | undefined,
  products: ProductCatalog,
): void {
  if (shocks === undefined) return;
  const categories = new Set<string>(
    products.products.map((product) => product.category),
  );
  for (const [index, shock] of shocks.shocks.entries()) {
    for (const category of shock.affected_product_categories) {
      if (!categories.has(category)) {
        throw new TypeError(
          `supply-shocks.shocks[${index}].affected_product_categories references unknown category "${category}"`,
        );
      }
    }
  }
}
