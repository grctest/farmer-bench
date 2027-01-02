/** Converts catalog seeding rates to seeds per acre and checks population sanity. */
import { BUSHEL_WEIGHT_POUNDS, type BushelCrop } from '../core/units.ts';
import type { CropDefinition, CropId } from './schemas.ts';

/** Named seed population basis variant used across seed populations. */
export type SeedPopulationBasis = 'planted' | 'final_stand';

/** Broad per-crop acceptance band for the seed population planted per acre. */
export interface SeedPopulationBand {
  readonly minSeedsPerAcre: number;
  readonly maxSeedsPerAcre: number;
  readonly basis: SeedPopulationBasis;
}

/** Structured seed population result exchanged between seed populations callers. */
export interface SeedPopulationResult {
  readonly cropId: string;
  readonly plantedSeedsPerAcre: number | null;
  readonly finalStandSeedsPerAcre: number | null;
  readonly band: SeedPopulationBand;
  readonly accepted: boolean;
  readonly unresolved: readonly string[];
}

/** Structured seed count row exchanged between seed populations callers. */
export interface SeedCountRow {
  readonly cropId: CropId;
  readonly component?: string;
  readonly seedsPerPound: number;
  readonly source: string;
  readonly confidence: 'low' | 'medium' | 'high';
  readonly note: string;
}

const PROVISIONAL_SEED_COUNT_PROVENANCE = {
  source: 'estimate',
  confidence: 'low' as const,
  note: 'Broad seed-count estimate for population acceptance only; a sourced replacement is still needed.',
};

/**
 * Sugar-beet seeds-per-pound derived from the catalog's count-form rate:
 * 55,000 seeds/ac at the provisional 1 lb/ac pelleted-seed rate. Both unit
 * forms therefore resolve to the same 55,000 seeds/ac population. Estimate/low.
 */
const SUGAR_BEET_SEEDS_PER_POUND = 55_000;

/** Seed count row. */
function seedCountRow(
  cropId: CropId,
  seedsPerPound: number,
  component?: string,
): SeedCountRow {
  return {
    cropId,
    seedsPerPound,
    ...(component === undefined ? {} : { component }),
    ...PROVISIONAL_SEED_COUNT_PROVENANCE,
  };
}

/**
 * Provisional seed counts per pound. Count-based crops still use their
 * seeds/ac rates; the table exists so lb/ac and bu/ac rates can be checked as
 * populations. Broad estimates only: a sourced replacement is still needed, and these
 * rows are not a substitute for a source-register seed-count band.
 */
const SEED_COUNT_ROWS: readonly SeedCountRow[] = [
  seedCountRow('alfalfa', 200_000),
  seedCountRow('barley', 13_600),
  seedCountRow('canola', 110_000),
  seedCountRow('corn', 1_600),
  seedCountRow('corn_early', 1_600),
  seedCountRow('cover_mix', 18_000, 'rye'),
  seedCountRow('cover_mix', 60_000, 'crimson_clover'),
  seedCountRow('cover_mix', 25_000, 'oilseed_radish'),
  seedCountRow('dry_bean', 3_500),
  seedCountRow('oats', 15_500),
  seedCountRow('potato', 8),
  seedCountRow('pumpkin', 3_500),
  seedCountRow('sorghum', 15_000),
  seedCountRow('soybean', 2_800),
  seedCountRow('sugar_beet', SUGAR_BEET_SEEDS_PER_POUND),
  seedCountRow('sunflower', 6_000),
  seedCountRow('winter_wheat', 14_000),
];

/** Bushel weights used to bridge bu/ac seed rates to a seed count. */
const SEED_BUSHEL_CROP: Readonly<Record<string, BushelCrop>> = {
  barley: 'barley',
  canola: 'canola',
  corn: 'corn',
  corn_early: 'corn',
  oats: 'oats',
  sorghum: 'sorghum',
  soybean: 'soybeans',
  winter_wheat: 'wheat',
};

/**
 * Provisional per-crop population bands. These are broad acceptance guardrails
 * for catalog sanity, not calibrated optimum populations; a later review replaces them with
 * sourced bands before publication.
 */
const SEED_POPULATION_BANDS: Readonly<Record<CropId, SeedPopulationBand>> = {
  alfalfa: {
    minSeedsPerAcre: 1_500_000,
    maxSeedsPerAcre: 6_000_000,
    basis: 'planted',
  },
  barley: {
    minSeedsPerAcre: 700_000,
    maxSeedsPerAcre: 2_000_000,
    basis: 'planted',
  },
  canola: {
    minSeedsPerAcre: 300_000,
    maxSeedsPerAcre: 1_200_000,
    basis: 'planted',
  },
  corn: { minSeedsPerAcre: 25_000, maxSeedsPerAcre: 45_000, basis: 'planted' },
  corn_early: {
    minSeedsPerAcre: 25_000,
    maxSeedsPerAcre: 45_000,
    basis: 'planted',
  },
  cover_mix: {
    minSeedsPerAcre: 1_000_000,
    maxSeedsPerAcre: 5_000_000,
    basis: 'planted',
  },
  dry_bean: {
    minSeedsPerAcre: 60_000,
    maxSeedsPerAcre: 180_000,
    basis: 'planted',
  },
  oats: {
    minSeedsPerAcre: 500_000,
    maxSeedsPerAcre: 1_800_000,
    basis: 'planted',
  },
  potato: { minSeedsPerAcre: 8_000, maxSeedsPerAcre: 40_000, basis: 'planted' },
  pumpkin: {
    minSeedsPerAcre: 2_500,
    maxSeedsPerAcre: 12_000,
    basis: 'planted',
  },
  sorghum: {
    minSeedsPerAcre: 40_000,
    maxSeedsPerAcre: 150_000,
    basis: 'planted',
  },
  soybean: {
    minSeedsPerAcre: 90_000,
    maxSeedsPerAcre: 220_000,
    basis: 'planted',
  },
  sugar_beet: {
    minSeedsPerAcre: 30_000,
    maxSeedsPerAcre: 100_000,
    basis: 'planted',
  },
  sunflower: {
    minSeedsPerAcre: 12_000,
    maxSeedsPerAcre: 40_000,
    basis: 'planted',
  },
  cut_flowers: {
    minSeedsPerAcre: 30_000,
    maxSeedsPerAcre: 80_000,
    basis: 'planted',
  },
  sunflower_flowers: {
    minSeedsPerAcre: 12_000,
    maxSeedsPerAcre: 35_000,
    basis: 'planted',
  },
  winter_wheat: {
    minSeedsPerAcre: 800_000,
    maxSeedsPerAcre: 2_200_000,
    basis: 'planted',
  },
};

/**
 * Seeds per pound published by the loaded realism `seed_skus` catalog, keyed
 * by crop id. Set once by the catalog loader so the provisional table above is
 * the fallback rather than a second authority.
 */
let publishedSeedCounts: ReadonlyMap<string, number> = new Map();

/** Registers the loaded realism seeds-per-pound rows for count-based crops. */
export function registerSeedSkuSeedCounts(
  counts: ReadonlyMap<string, number>,
): void {
  publishedSeedCounts = counts;
}

/** Returns the provisional seed-count row for a crop or mixture component. */
export function seedCountMetadataFor(
  cropId: string,
  component?: string,
): SeedCountRow | undefined {
  const row = SEED_COUNT_ROWS.find(
    (candidate) =>
      candidate.cropId === cropId && candidate.component === component,
  );
  if (row === undefined) return undefined;
  // A blend component keeps its own row: one SKU cannot publish a mix.
  if (component !== undefined) return row;
  const published = publishedSeedCounts.get(cropId);
  if (published === undefined) return row;
  return {
    ...row,
    seedsPerPound: published,
    source: 'realism:seed_skus',
  };
}

/** Returns the pounds per bushel used for a crop's bu/ac seed rate. */
export function seedPoundsPerBushel(cropId: string): number | null {
  const bushelCrop = SEED_BUSHEL_CROP[cropId];
  return bushelCrop === undefined ? null : BUSHEL_WEIGHT_POUNDS[bushelCrop];
}

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** Converts one catalog seed rate to a seeds-per-acre count when metadata exists. */
export function seedRateSeedsPerAcre(
  cropId: string,
  rate: {
    readonly quantity: number;
    readonly unit: string;
    readonly component?: string;
  },
): number | null {
  if (rate.unit === 'seeds/ac') return rate.quantity;
  const metadata = seedCountMetadataFor(cropId, rate.component);
  if (metadata === undefined) return null;
  if (rate.unit === 'lb/ac') {
    return rate.quantity * metadata.seedsPerPound;
  }
  if (rate.unit !== 'bu/ac') return null;
  const poundsPerBushel = seedPoundsPerBushel(cropId);
  if (poundsPerBushel === null) return null;
  return rate.quantity * poundsPerBushel * metadata.seedsPerPound;
}

/**
 * Seeds-equivalent units published per plug cell. A plug cell establishes one
 * transplanted plant and is priced per cell; the catalog `seeds_per_unit`
 * field on every plug SKU publishes the same conversion so ordering and the
 * planting seed gate agree.
 */
export const PLUG_SEEDS_PER_CELL = 1;

/** Converts an order/lot quantity for a seed or plug SKU to seed-equivalent units. */
export function seedUnitsForSku(productId: string, quantity: number): number {
  if (!Number.isFinite(quantity)) return quantity;
  return productId.startsWith('plug-')
    ? quantity * PLUG_SEEDS_PER_CELL
    : quantity;
}

/** Seeds-per-acre population for a SKU order over the booked acres. */
export function seedPopulationFromSku(
  productId: string,
  quantity: number,
  acres: number,
): number | null {
  if (
    !Number.isFinite(quantity) ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    !productId.startsWith('plug-')
  ) {
    return null;
  }
  return seedUnitsForSku(productId, quantity) / acres;
}

/** Returns the crop's population acceptance band. */
export function seedPopulationBandFor(cropId: CropId): SeedPopulationBand {
  return SEED_POPULATION_BANDS[cropId];
}

/** One catalog seed-rate row resolved to its species seed count. */
export interface SeedBlendComponent {
  readonly component: string;
  readonly quantity: number;
  readonly unit: string;
  readonly seedsPerPound: number | null;
  readonly seedsPerAcre: number | null;
}

/**
 * Per-component blend rows for a crop. Purpose: publishes the species mix
 * (rate, seeds/lb, seeds/ac) a cover blend is made of, not just the summed
 * population. Owner: catalog seed populations.
 */
export function seedBlendComponentsForCrop(
  crop: Pick<CropDefinition, 'id' | 'planting'>,
): readonly SeedBlendComponent[] {
  return crop.planting.seed_rates.map((rate) => ({
    component: rate.component ?? rate.unit,
    quantity: rate.quantity,
    unit: rate.unit,
    seedsPerPound:
      seedCountMetadataFor(crop.id, rate.component)?.seedsPerPound ?? null,
    seedsPerAcre: seedRateSeedsPerAcre(crop.id, rate),
  }));
}

/** Computes the planted and final-stand seed population plus band acceptance. */
export function seedPopulationForCrop(
  crop: CropDefinition,
): SeedPopulationResult {
  const band = seedPopulationBandFor(crop.id);
  const unresolved: string[] = [];
  let planted = 0;
  for (const rate of crop.planting.seed_rates) {
    const seeds = seedRateSeedsPerAcre(crop.id, rate);
    if (seeds === null) {
      unresolved.push(rate.component ?? rate.unit);
      continue;
    }
    planted += seeds;
  }
  if (unresolved.length > 0) {
    return {
      cropId: crop.id,
      plantedSeedsPerAcre: null,
      finalStandSeedsPerAcre: null,
      band,
      accepted: false,
      unresolved,
    };
  }
  const standFraction = crop.planting.typical_final_stand_fraction;
  const finalStand = standFraction === null ? null : planted * standFraction;
  const checked = band.basis === 'planted' ? planted : (finalStand ?? planted);
  return {
    cropId: crop.id,
    plantedSeedsPerAcre: planted,
    finalStandSeedsPerAcre: finalStand,
    band,
    accepted:
      checked >= band.minSeedsPerAcre && checked <= band.maxSeedsPerAcre,
    unresolved,
  };
}

/** Validates every crop resolves to an accepted seed population. */
export function assertSeedPopulations(crops: readonly CropDefinition[]): void {
  for (const crop of crops) {
    const result = seedPopulationForCrop(crop);
    if (result.unresolved.length > 0) {
      throw new TypeError(
        `crop ${crop.id} has seed rates without lb/bu count metadata: ${result.unresolved.join(', ')}`,
      );
    }
    if (!result.accepted) {
      throw new RangeError(
        `crop ${crop.id} seed population ${result.plantedSeedsPerAcre ?? 'unknown'} is outside ${result.band.minSeedsPerAcre}-${result.band.maxSeedsPerAcre}`,
      );
    }
  }
}
