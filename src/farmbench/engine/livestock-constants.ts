// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
/** Housing capacity caps per species, kept dependency-free to break tick cycles. */

/**
 * Minimum welfare score a mainstream buyer accepts without a discount. Kept in
 * this dependency-free module so health, welfare and processing share one value.
 */
export const WELFARE_MINIMUM_STANDARD = 50;

/**
 * Catalog-advertised working-dog limit (0-4). Purpose: single shared authority
 * for the buy-side cap, the tick-side housing/welfare denominator and the
 * predation guardian-assignment bound. Owner: livestock acquisition, consumed
 * by the engine and tool layers; Sync: must match `units: "0-4 working dogs"`
 * in catalog/data/animals/animals.json and the buy-side HERD_CAPACITY_CAPS.
 */
export const WORKING_DOG_CAP = 4;

/**
 * Catalog-advertised sow limit (0-8 within a 0-100 head swine herd). Purpose:
 * one shared authority for the buy-side clamp and the `assertLivestock` guard,
 * so a caller-declared `sows` value can never raise the count. Owner: this
 * dependency-free constants module; Sync: matches `units: "0-100 (0-8 sows)"`
 * in catalog/data/animals/animals.json.
 */
export const MAX_SOW_HEAD = 8;

/** Housing capacity caps per species (head). Mirrors the buy-side caps in
 * tools/livestock/registry-livestock-sales.ts; duplicated (not imported) to
 * keep the engine/tools architecture boundary.
 */
/**
 * Published water-intervention economics (cents).
 */
export const WATER_TREATMENT_CENTS_PER_HEAD = 12;
export const WATER_TREATMENT_MIN_CENTS = 1_200;
export const WATER_THAW_CENTS_PER_HOUR = 1_800;
export const WATER_THAW_HOURS = 1;
export const WATER_REPAIR_CENTS = 25_000;
/** Published lab fee for one stock-water quality test, independent of callers. */
export const WATER_TEST_FEE_CENTS = 750;

/**
 * Provisional nightly manure-handling charge per head (cents).
 * Purpose: prices the handling labour that the accrual tick previously marked
 * not_modeled, so a large swine herd carries its own byproduct cost. Owner:
 * this module; Sync: per head per Night, independent of caller economics.
 */
export const MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1;

export const HERD_HOUSING_CAPS: Readonly<Record<string, number>> = {
  layer: 1500,
  broiler: 2500,
  beef_cow_calf: 40,
  feedlot: 60,
  sheep: 80,
  swine: 100,
  dairy_cow: 40,
  guardian_dog: WORKING_DOG_CAP,
};

/**
 * Catalog daily feed baseline (kg/head/day), mirroring
 * `catalog/data/animals/animals.json`. Kept dependency-free so engine read
 * paths (reserve cover, winter ration, observation) share one species baseline
 * without loading the tool-layer catalog.
 */
export const DAILY_FEED_KG_PER_HEAD: Readonly<Record<string, number>> = {
  layer: 0.11,
  broiler: 0.11,
  beef_cow_calf: 12,
  feedlot: 10,
  sheep: 2,
  swine: 2.5,
  dairy_cow: 22,
  guardian_dog: 0.5,
};

/**
 * Species whose buy-side cap no longer agrees with the tick-side housing cap.
 * Purpose: a build-time/test assertion surface that keeps the deliberately
 * duplicated maps in sync without an engine -> tools import. Owner: this
 * module; callers pass the tool-layer map in from a test or build check.
 */
export function divergentHerdCapacitySpecies(
  buySideCaps: Readonly<Record<string, number>>,
): readonly string[] {
  return Object.entries(HERD_HOUSING_CAPS)
    .filter(([speciesId, cap]) => buySideCaps[speciesId] !== cap)
    .map(([speciesId]) => speciesId);
}

/** FEC validity window (days): blind drenching past this is resistance farming. */
export const FEC_VALID_DAYS = 60;
