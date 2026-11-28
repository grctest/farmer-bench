/** Constants shared by forage storage writers and readers, kept dependency-free to avoid engine import cycles. */

// @lat: [[livestock-systems#Forage test turnaround]]
export const FORAGE_TEST_TURNAROUND_DAYS = 3;

/** Published storage kinds with monthly spoilage bands. */
export const FORAGE_STORAGE = {
  barn: { label: 'Under roof', monthlyLossPct: 0.5, costCentsPerKg: 0 },
  field: { label: 'Field stack', monthlyLossPct: 4, costCentsPerKg: 0 },
  bag: { label: 'Wrapped bag', monthlyLossPct: 1.5, costCentsPerKg: 2 },
  bunker: { label: 'Silage bunker', monthlyLossPct: 2.5, costCentsPerKg: 1 },
} as const;

/**
 * Provisional bale-storage capacity per forage storage kind, in kilograms.
 * Purpose: gives `baleForage` a real intake gate instead of only a lot-count
 * cap, so a full barn visibly refuses a bale and leaves the windrow intact.
 * Owner: engine/forage-constants. Sync: units are kg and must match
 * `ForageLotRecord` quantities; these are uncalibrated `estimate`/`low` figures
 * pending M2-14.
 */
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
