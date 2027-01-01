// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
/** Housing capacity caps per species, kept dependency-free to break tick cycles. */

import { housingCapForLivestockRole } from './calibrated-livestock.ts';

/** Wool yield (lb) per shearing for one ewe. */
export const WOOL_LB_PER_SHEEP_SHEARING = 8;

/**
 * Minimum welfare score a mainstream buyer accepts without a discount. Kept in
 * this dependency-free module so health, welfare and processing share one value.
 */
export const WELFARE_MINIMUM_STANDARD = 50;

/**
 * Share of the heat-intake loss a shorn fleece recovers. Single shared
 * authority for the published husbandry constant and the ration-side
 * `SPECIES_HEAT_RECOVERY_SHARE['sheep']` entry so the two cannot drift.
 */
export const SHEAR_HEAT_RECOVERY_SHARE = 0.5;

/**
 * Catalog-advertised working-dog limit (0-4). Purpose: single shared authority
 * for the buy-side cap, the tick-side housing/welfare denominator and the
 * predation guardian-assignment bound. Owner: livestock acquisition, consumed
 * by the engine and tool layers; Sync: must match `units: "0-4 working dogs"`
 * in catalog/data/animals/animals.json and the buy-side HERD_CAPACITY_CAPS.
 */
export const WORKING_DOG_CAP = 4;

/**
 * Canonical cattle thermal-band thresholds shared through the dependency-free
 * constants module so `livestock-depth` and `livestock-ration` cannot drift or
 * create a module initialization cycle.
 */
export const HEAT_BANDS = {
  intakeOnsetC: 32,
  intakeFloorC: 38,
  healthOnsetC: 32,
  mortalityOnsetC: 35,
  humidityOnsetPct: 55,
  fertilityOnsetC: 27,
  fertilityFloorC: 38,
  heatDangerThi: 80,
} as const;

/** Humidity at which the temperature-only published bands are anchored. */
export const HEAT_REFERENCE_HUMIDITY_PCT = 50;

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

/**
 * Sow breeding-stock purchase price (cents/head). The catalog
 * `purchase_price_cents_per_head` is the weaned feeder-pig contract; a sow
 * purchase (`sowCount` > 0) is priced separately at this breeding-stock value
 * so a 1000-head finishing pen cannot be stocked at sow prices and a bred
 * sow still carries her published acquisition cost.
 */
export const SWINE_SOW_PURCHASE_PRICE_CENTS_PER_HEAD = 30_000;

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
 * State-integrity ceiling per species (head). Purpose: keeps an absurd
 * projected or foreign head count out of persisted state (the audit injected
 * `head = 1e9` on an un-housed layer herd) without constraining legitimate
 * herd growth: the buy-side cap and density denominator stay in
 * `HERD_HOUSING_CAPS`, and live births may push a herd past that cap, so the
 * invariant ceiling sits well above it (20x, minimum 100). Owner: this module;
 * Sync: derived from `HERD_HOUSING_CAPS`.
 */
export const HERD_HEAD_INVARIANT_CEILING: Readonly<Record<string, number>> =
  Object.fromEntries(
    Object.entries(HERD_HOUSING_CAPS).map(([speciesId, cap]) => [
      speciesId,
      Math.max(100, cap * 20),
    ]),
  );

/**
 * Catalog confinement-facility design capacities (head), mirroring
 * `catalog/data/animals/animals.json#manure_facilities`. Kept dependency-free
 * so tick density and welfare can resolve a herd's assigned `facilityId` to
 * its published design capacity without loading the tool-layer catalog.
 */
export const FACILITY_DESIGN_HEAD_CAPS: Readonly<Record<string, number>> = {
  facility_swine_finisher_small: 1000,
  facility_swine_finisher_commercial: 2400,
  facility_swine_nursery_standard: 3500,
  facility_dairy_freestall_medium: 300,
  facility_dairy_freestall_large: 600,
  facility_beef_confinement_barn: 600,
  facility_beef_open_lot: 1000,
  facility_layer_cagefree_barn: 60000,
  facility_broiler_confinement_barn: 120000,
  facility_sheep_shed: 1500,
  facility_apiary_yard: 0,
};

/**
 * Density denominator (head) for a herd. A catalog facility the herd is bound
 * to owns its design capacity, then an assigned housing structure's capacity,
 * then the species stocking cap. Kept dependency-free and shared by the tick
 * and `herdWelfare` so the two readouts cannot disagree on density.
 */
export function herdHousingCapacityHead(
  herd: {
    readonly speciesId: string;
    readonly facilityId?: string;
    readonly housingId?: string;
  },
  housings?: readonly { readonly id: string; readonly capacityHead: number }[],
): number {
  const facilityCap =
    herd.facilityId === undefined
      ? undefined
      : FACILITY_DESIGN_HEAD_CAPS[herd.facilityId];
  if (facilityCap !== undefined && facilityCap > 0) return facilityCap;
  const housingCap =
    herd.housingId === undefined
      ? undefined
      : housings?.find((housing) => housing.id === herd.housingId)
          ?.capacityHead;
  if (housingCap !== undefined && housingCap > 0) return housingCap;
  return housingCapForLivestockRole(herd.speciesId, HERD_HOUSING_CAPS, 100);
}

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
 * Catalog daily water baseline (L/head/day), mirroring
 * `catalog/data/animals/animals.json` so reserve cover alerts and chore
 * credits use the herd's own species need instead of a generic default.
 */
export const DAILY_WATER_L_PER_HEAD: Readonly<Record<string, number>> = {
  layer: 0.25,
  broiler: 0.22,
  beef_cow_calf: 50,
  feedlot: 40,
  sheep: 5,
  swine: 8,
  dairy_cow: 80,
  guardian_dog: 4,
};

/** Daily manure output by species (mirrors `animals.json`; kg/head/day). */
export const DAILY_MANURE_KG_PER_HEAD: Readonly<Record<string, number>> = {
  layer: 0.025,
  broiler: 0.03,
  beef_cow_calf: 25,
  feedlot: 20,
  sheep: 1,
  swine: 1.5,
  dairy_cow: 25,
};

/** Share of daily manure captured to storage (rest drops on pasture/range). */
export const MANURE_CAPTURE_SHARE = {
  confined: 0.95,
  range: 0.3,
} as const;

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

/**
 * Published preventive-health programme task vocabulary. Kept dependency-free
 * so the coverage denominator and the diagnostic gate share one list without a
 * herd-health <-> livestock-disease import cycle.
 */
export const PUBLISHED_HEALTH_TASK_KINDS = [
  'vaccinate',
  'preg_check',
  'lameness_score',
  'fec',
  'scc',
] as const;

/** True when a published preventive-health task applies to a species. */
export function healthTaskApplicableToSpecies(
  kind: string,
  speciesId: string,
): boolean {
  if (kind === 'scc') return speciesId === 'dairy_cow';
  if (kind === 'preg_check') {
    return (
      speciesId === 'beef_cow_calf' ||
      speciesId === 'dairy_cow' ||
      speciesId === 'sheep' ||
      speciesId === 'swine'
    );
  }
  if (kind === 'lameness_score') {
    return (
      speciesId === 'sheep' ||
      speciesId === 'beef_cow_calf' ||
      speciesId === 'dairy_cow'
    );
  }
  return true;
}

/** The published programme tasks that apply to one species. */
export function applicableHealthTaskKinds(
  speciesId: string,
): readonly string[] {
  return PUBLISHED_HEALTH_TASK_KINDS.filter((kind) =>
    healthTaskApplicableToSpecies(kind, speciesId),
  );
}

/** Share-of-price premium a processor pays for a fully covered preventive programme. */
export const PREVENTIVE_HEALTH_PREMIUM_PCT = 3;

/** Price multiplier for livestock products from covered herds. */
export function preventiveProgrammePremiumMultiplier(
  coveragePct: number | null,
): number {
  if (coveragePct === null || !Number.isFinite(coveragePct) || coveragePct <= 0)
    return 1;
  return (
    1 +
    (Math.min(100, coveragePct) / 100) * (PREVENTIVE_HEALTH_PREMIUM_PCT / 100)
  );
}

/**
 * Days beyond the broiler grow-out window after which a sale is flagged late.
 * Kept dependency-free so the poultry alert and the sale gate share one value
 * without a poultry <-> sale-gate import cycle.
 */
export const BROILER_LATE_SALE_AFTER_DAYS = 14;

/**
 * Days beyond the swine finishing cycle after which a hog is flagged late,
 * and the market-weight shares above which a hog is too heavy: 110% triggers
 * the shared late-sale feed-waste dock and 115% demotes the carcass grade.
 */
export const SWINE_LATE_SALE_AFTER_DAYS = 14;
export const SWINE_OVERWEIGHT_SALE_SHARE = 1.1;
export const SWINE_OVERWEIGHT_GRADE_SHARE = 1.15;

/** Cold uplift on ruminant ration below 0 C (plan 05: +8–15%; midpoint). */
export const RUMINANT_COLD_UPLIFT = 0.12;
/** Cold uplift on poultry/pig ration below 0 C (plan 05: +15–25%; midpoint). */
export const MONOGASTRIC_COLD_UPLIFT = 0.2;
