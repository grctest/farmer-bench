// @lat: [[crops#Crops and soil#Forage enterprise]]
/** Constants shared by forage storage writers and readers, kept dependency-free to avoid engine import cycles. */
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};

export const FORAGE_TEST_TURNAROUND_DAYS = 3;

/** Catalog severe-moisture gate above which baling risks combustion. */
export const WET_BALING_SEVERE_MOISTURE_PCT =
  grainHandlingCatalog.profiles.find((profile) => profile.crop_id === 'alfalfa')
    ?.elevator_severe_moisture_pct ?? 22;

/** Published storage kinds with monthly spoilage bands. */
export const FORAGE_STORAGE = {
  barn: { label: 'Under roof', monthlyLossPct: 0.5, costCentsPerKg: 1 },
  field: { label: 'Field stack', monthlyLossPct: 4, costCentsPerKg: 0 },
  bag: { label: 'Wrapped bag', monthlyLossPct: 1.5, costCentsPerKg: 2 },
  bunker: { label: 'Silage bunker', monthlyLossPct: 2.5, costCentsPerKg: 1 },
} as const;

/** Safe-storage moisture ceiling per forage crop, from the catalog handling row. */
export function forageSafeMoistureMaxPct(cropId: string): number {
  return (
    grainHandlingCatalog.profiles.find((profile) => profile.crop_id === cropId)
      ?.safe_storage_moisture_pct?.max ?? 18
  );
}

/**
 * Spoilage multiplier for a stored lot's moisture. Purpose: a bale accepted
 * above the safe band spoils faster than a dry one, scaling monotonically up
 * to the catalog severe gate instead of jumping only at an unreachable
 * threshold. Owner: engine/forage-constants. Sync: shared by the Night
 * provenance writer and `advanceStoredCropQuality`.
 */
export function forageMoistureSpoilageMultiplier(
  moisturePct: number,
  safeMaxMoisturePct: number,
): number {
  if (moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT) return 1.6;
  return moisturePct > safeMaxMoisturePct ? 1.25 : 1;
}

/** Provisional bale-storage capacity per forage storage kind, in kilograms:
 * a real intake gate beyond the lot-count cap. Units must match
 * `ForageLotRecord` quantities; figures are uncalibrated `estimate`/`low`. */
export const FORAGE_STORAGE_CAPACITY_KG: Readonly<
  Record<ForageStorageId, number>
> = {
  barn: 60_000,
  field: 25_000,
  bag: 35_000,
  bunker: 80_000,
};

/** One storage kind id. */
export type ForageStorageId = keyof typeof FORAGE_STORAGE;

/** True when a string names a published storage kind. */
export function isForageStorageId(value: string): value is ForageStorageId {
  return Object.hasOwn(FORAGE_STORAGE, value);
}
