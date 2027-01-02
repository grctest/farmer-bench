/** Derives crop revenue indicators and reports catalog values needing stronger provenance. */
import type { EquipmentCatalog, Machine } from './equipment.ts';
import type { InputProduct, ProductCatalog } from './products.ts';
import type { CropDefinition } from './schemas.ts';

const PROVENANCE_FIELDS = [
  'calendar',
  'gdd',
  'seeding',
  'fs25_seed_rate',
  'yield',
  'economics',
  'nitrogen',
] as const;

const ACRES_PER_HECTARE = 2.4710538147;
const NITROGEN_PRODUCT_ID = 'fertilizer-n';
/**
 * Provisional seed-cost share for SKUs at the one-cent-per-seed ledger floor:
 * whole-cent pricing cannot represent sub-cent seed costs, so 10% of gross is
 * used instead. Single source for the fallback shared with crop-valuation.
 */
export const FLOOR_PRICED_SEED_COST_SHARE = 0.1;

/** Named crop provenance field variant used across economics. */
export type CropProvenanceField = (typeof PROVENANCE_FIELDS)[number];

/** A catalog value still tagged as an estimate or carrying low confidence. */
export interface CropProvenanceGap {
  readonly field: CropProvenanceField;
  readonly source: string;
  readonly confidence: string;
}

/** A crop quantity expressed in the catalog's own yield unit. */
export interface CropQuantity {
  readonly quantity: number;
  readonly unit: string;
}

/** Economic sanity indicators reported by the catalog lint table. */
export interface CropEconomicIndicators {
  readonly cropId: string;
  readonly grossRevenueCentsPerAcre: number | null;
  readonly seedCostCentsPerAcre: number | null;
  /** Seed cost after the supplier's published bulk tier at one acre's seed quantity; null when no tier applies. */
  readonly seedCostBulkCentsPerAcre?: number | null;
  readonly nitrogenCostCentsPerAcre: number | null;
  readonly variableCostCentsPerAcre: number | null;
  readonly grossMarginCentsPerAcre: number | null;
  readonly breakEvenYield: CropQuantity | null;
  readonly seedCostShare: number | null;
  readonly machineHoursPerHa: number | null;
}

// @lat: [[catalog-loaders#Catalog loaders#Economics and events]]
/** Returns the gross revenue per acre implied by the catalog yield and base price. */
export function grossRevenueCentsPerAcre(crop: CropDefinition): number | null {
  const yieldCeiling = crop.yield_ceiling;
  const basePrice = crop.base_price;
  if (yieldCeiling === null || basePrice === null) {
    return null;
  }

  if (basePrice.unit === 'acre') {
    return basePrice.amount_cents;
  }

  // split() always yields at least one element; the fallback keeps the
  // historical unpriceable-unit contract (null) instead of throwing.
  const yieldUnit = yieldCeiling.unit.split('/')[0] ?? '';
  if (yieldUnit.length === 0 || yieldUnit !== basePrice.unit) {
    return null;
  }

  return Math.round(yieldCeiling.quantity * basePrice.amount_cents);
}

/**
 * Computes seed cost per acre from the catalog seeding rate and seed SKU price.
 *
 * Per-seed SKUs whose price sits on the one-cent ledger floor are evaluated on
 * the provisional 10%-of-gross seed-cost basis instead, so the reported margin
 * is not dominated by an artefact of integer-cent pricing.
 */
export function seedCostCentsPerAcre(
  crop: CropDefinition,
  products: ProductCatalog | readonly InputProduct[],
): number | null {
  const product = findSeedProduct(crop.id, products);
  if (product === undefined) {
    return null;
  }
  const usesFloorPrice =
    product.base_price.unit === 'seeds' &&
    product.base_price.amount_cents <= 1 &&
    crop.planting.seed_rates.some(
      (rate) => rate.unit.split('/')[0] === 'seeds',
    );
  if (usesFloorPrice) {
    const gross = grossRevenueCentsPerAcre(crop);
    if (gross !== null) {
      return Math.round(gross * FLOOR_PRICED_SEED_COST_SHARE);
    }
  }
  let total = 0;
  for (const rate of crop.planting.seed_rates) {
    // split() always yields at least one element; the fallback keeps the
    // historical unpriceable-unit contract (null) instead of throwing.
    const rateUnit = rate.unit.split('/')[0] ?? '';
    if (rateUnit.length === 0 || rateUnit !== product.base_price.unit) {
      return null;
    }
    total += rate.quantity * product.base_price.amount_cents;
  }
  return Math.round(total);
}

/** Computes nitrogen cost per acre from the reference N rate and fertilizer price. */
export function nitrogenCostCentsPerAcre(
  crop: CropDefinition,
  products: ProductCatalog | readonly InputProduct[],
): number | null {
  if (crop.nitrogen_reference_lb_ac === null) {
    return 0;
  }
  const product = findProduct(NITROGEN_PRODUCT_ID, products);
  if (product === undefined || product.base_price.unit !== 'lb') {
    return null;
  }
  return Math.round(
    crop.nitrogen_reference_lb_ac * product.base_price.amount_cents,
  );
}

/**
 * Seed cost per acre after the paired supplier's published bulk tier at the
 * one-acre seed quantity. `null` when the catalog carries no supplier policy,
 * no bulk tier, or the crop has no matching seed unit. The list-price
 * `seedCostCentsPerAcre` stays the authoritative indicator; this exposes the
 * discount the order path applies so planning margins are not pessimistic-by-blind.
 */
export function seedCostBulkCentsPerAcre(
  crop: CropDefinition,
  products: ProductCatalog | readonly InputProduct[],
): number | null {
  if (Array.isArray(products)) return null;
  const list = seedCostCentsPerAcre(crop, products);
  if (list === null) return null;
  const product = findSeedProduct(crop.id, products);
  if (product === undefined || product.supplier_id === null) return null;
  const supplier = products.supplier_policies.find(
    (candidate) => candidate.id === product.supplier_id,
  );
  if (supplier === undefined || supplier.bulk_discounts.length === 0) {
    return null;
  }
  const unitsPerAcre = crop.planting.seed_rates.reduce(
    (total, rate) =>
      (rate.unit.split('/')[0] ?? '') === product.base_price.unit
        ? total + rate.quantity
        : total,
    0,
  );
  const tier = [...supplier.bulk_discounts]
    .reverse()
    .find((discount) => unitsPerAcre >= discount.minimum_units);
  if (tier === undefined) return null;
  return Math.round(list * (1 - tier.discount_basis_points / 10000));
}

/** Picks the fastest catalogued machine for a crop operation, if any. */
export function representativeMachineHoursPerHa(
  cropId: string,
  equipment: EquipmentCatalog,
  operation: 'plant' | 'harvest' = 'plant',
): number | null {
  const candidates = equipment.machines.filter(
    (machine) =>
      machine.capabilities.includes(operation) &&
      machine.acres_per_hour !== null &&
      (machine.crop_scope.length === 0 ||
        (machine.crop_scope as readonly string[]).includes(cropId)),
  );
  const fastest = candidates.reduce<Machine | undefined>(
    (best, machine) =>
      best === undefined ||
      (machine.acres_per_hour ?? 0) > (best.acres_per_hour ?? 0)
        ? machine
        : best,
    undefined,
  );
  if (fastest === undefined || fastest.acres_per_hour === null) {
    return null;
  }
  return ACRES_PER_HECTARE / fastest.acres_per_hour;
}

/** Builds the gross-margin, break-even, seed-share and machine-hours indicators. */
export function cropEconomicIndicators(
  crop: CropDefinition,
  products: ProductCatalog | readonly InputProduct[],
  equipment?: EquipmentCatalog,
): CropEconomicIndicators {
  const gross = grossRevenueCentsPerAcre(crop);
  const seed = seedCostCentsPerAcre(crop, products);
  const seedBulk = seedCostBulkCentsPerAcre(crop, products);
  const nitrogen = nitrogenCostCentsPerAcre(crop, products);
  const variableCost =
    seed === null || nitrogen === null ? null : seed + nitrogen;
  const grossMargin =
    gross === null || variableCost === null ? null : gross - variableCost;
  const breakEvenYield =
    crop.yield_ceiling === null ||
    crop.base_price === null ||
    variableCost === null
      ? null
      : breakEvenYieldFor(crop, variableCost);
  return {
    cropId: crop.id,
    grossRevenueCentsPerAcre: gross,
    seedCostCentsPerAcre: seed,
    seedCostBulkCentsPerAcre: seedBulk,
    nitrogenCostCentsPerAcre: nitrogen,
    variableCostCentsPerAcre: variableCost,
    grossMarginCentsPerAcre: grossMargin,
    breakEvenYield,
    seedCostShare:
      gross === null || seed === null || gross <= 0 ? null : seed / gross,
    machineHoursPerHa:
      equipment === undefined
        ? null
        : representativeMachineHoursPerHa(crop.id, equipment),
  };
}

/**
 * Effective provenance confidence for one catalog crop field. Purpose: the
 * published confidence of a field must come from one resolver, and a field
 * that cannot be resolved must read `low` rather than silently defaulting to
 * a sourced value. Owner: catalog/economics; Sync: `provenanceGaps` and the
 * `get_crop_guide` provenance view read the same answer.
 */
export function provenanceConfidenceFor(
  crop: CropDefinition,
  field: CropProvenanceField,
): 'low' | 'medium' | 'high' {
  if (!Object.hasOwn(crop.provenance, field)) return 'low';
  const entry = crop.provenance[field];
  if (entry === undefined) return 'low';
  return entry.confidence === 'medium' || entry.confidence === 'high'
    ? entry.confidence
    : 'low';
}

/** Lists catalog provenance rows that still need sourced values. */
export function provenanceGaps(crop: CropDefinition): CropProvenanceGap[] {
  const gaps: CropProvenanceGap[] = [];
  for (const field of PROVENANCE_FIELDS) {
    const entry = crop.provenance[field];
    const confidence = provenanceConfidenceFor(crop, field);
    if (entry?.source === 'estimate' || confidence === 'low') {
      gaps.push({
        field,
        source: entry?.source ?? 'estimate',
        confidence,
      });
    }
  }
  return gaps;
}

/** Converts a per-acre cost into the yield quantity that exactly covers it. */
function breakEvenYieldFor(
  crop: CropDefinition,
  variableCostCentsPerAcre: number,
): CropQuantity | null {
  const yieldCeiling = crop.yield_ceiling;
  const basePrice = crop.base_price;
  if (yieldCeiling === null || basePrice === null) {
    return null;
  }
  const yieldUnit = yieldCeiling.unit.split('/')[0];
  if (basePrice.unit === 'acre' || basePrice.unit !== yieldUnit) {
    return null;
  }
  return {
    quantity: variableCostCentsPerAcre / basePrice.amount_cents,
    unit: yieldUnit,
  };
}

/** Resolves the seed SKU paired with a canonical crop ID. */
function findSeedProduct(
  cropId: string,
  products: ProductCatalog | readonly InputProduct[],
): InputProduct | undefined {
  return findProduct(`seed-${cropId}`, products);
}

/** Searches either a loaded product catalog or a bare product list. */
function findProduct(
  productId: string,
  products: ProductCatalog | readonly InputProduct[],
): InputProduct | undefined {
  const list: readonly InputProduct[] =
    'products' in products ? products.products : products;
  return list.find((product) => product.id === productId);
}
