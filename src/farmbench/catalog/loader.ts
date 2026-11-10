/** Loads all domain catalogs into one validated, deterministically hashed bundle. */
import { canonicalHash } from '../core/canonical.ts';
import { loadAnimalCatalog } from './animals.ts';
import { loadApiaryCatalog } from './apiary.ts';
import { type CalendarCatalog, loadCalendarCatalog } from './calendar.ts';
import { loadCertificationCatalog } from './certifications.ts';
import { loadCommunityCatalog } from './community.ts';
import { loadCropCatalog } from './crops.ts';
import { loadDocumentsCatalog } from './documents.ts';
import { type EquipmentCatalog, loadEquipmentCatalog } from './equipment.ts';
import { loadEventsCatalog } from './events.ts';
import { loadFinanceCatalog } from './finance.ts';
import {
  type GrainHandlingCatalog,
  loadGrainHandlingCatalog,
} from './grain-handling.ts';
import { loadLabourMarketCatalog } from './labour.ts';
import { loadLandAuctionCatalog } from './land-auctions.ts';
import { loadMarketCatalog } from './markets.ts';
import { loadParcelCatalog, type ParcelCatalog } from './parcels.ts';
import { loadProductCatalog, type ProductCatalog } from './products.ts';
import { loadRealismCatalogs } from './realism.ts';
import {
  type AnimalCatalog,
  type ApiaryCatalog,
  type CertificationCatalog,
  type CommunityCatalog,
  CROP_IDS,
  type CropCatalog,
  type DocumentsCatalog,
  type EventsCatalog,
  type FinanceCatalog,
  type LabourMarketCatalog,
  type LandAuctionCatalog,
  type MarketCatalog,
  type RealismCatalog,
  type SensorCatalog,
  type VarietyCatalog,
  type WaterCatalog,
} from './schemas.ts';
import { loadSensorCatalog } from './sensors.ts';
import { loadVarietyCatalog } from './varieties.ts';
import { loadWaterCatalog } from './water.ts';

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
  readonly grainHandling: GrainHandlingCatalog;
  readonly events: EventsCatalog;
  readonly documents: DocumentsCatalog;
  readonly realism: RealismCatalog[];
  readonly sensors: SensorCatalog;
  readonly varieties: VarietyCatalog;
  readonly water: WaterCatalog;
  readonly landAuctions: LandAuctionCatalog;
}

/** A validated catalog bundle plus its stable content hash. */
export interface LoadedCatalogBundle extends CatalogBundle {
  readonly hash: string;
}

const ROOT_CROPS = new Set<string>(['potato', 'sugar_beet']);

/** Loads every shipped catalog, validates cross-references, and hashes the contents. */
export async function loadCatalogBundle(): Promise<LoadedCatalogBundle> {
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
  ]);
  return buildCatalogBundle({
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
  });
}

/** Validates cross-catalog references and attaches a deterministic content hash. */
export function buildCatalogBundle(bundle: CatalogBundle): LoadedCatalogBundle {
  validateCrossReferences(bundle);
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
    grainHandling: bundle.grainHandling,
    events: bundle.events,
    documents: bundle.documents,
    realism: bundle.realism,
    sensors: bundle.sensors,
    varieties: bundle.varieties,
    water: bundle.water,
    landAuctions: bundle.landAuctions,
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
    grainHandling: bundle.grainHandling,
    events: bundle.events,
    documents: bundle.documents,
    realism: bundle.realism,
    sensors: bundle.sensors,
    varieties: bundle.varieties,
    water: bundle.water,
    landAuctions: bundle.landAuctions,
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
  assertCertificationReferences(bundle.certifications, bundle.crops);
  assertSensorReferences(bundle.sensors, bundle.crops);
  assertVarietyReferences(bundle.varieties, bundle.crops);
  assertWaterReferences(bundle.water);
  assertLandAuctionReferences(bundle.landAuctions, bundle.parcels);
}

/** Requires exactly the 24 §3.2 crop registry, with no duplicates or omissions. */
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
  const missing = CROP_IDS.filter((id) => !seen.has(id));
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

/** Confirms certification crop references resolve to canonical crops. */
function assertCertificationReferences(
  certifications: CertificationCatalog,
  crops: CropCatalog,
): void {
  const cropIds = new Set<string>(crops.crops.map((crop) => crop.id));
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
