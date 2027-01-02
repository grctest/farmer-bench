// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
/**
 * Single frost-hardiness authority (°C) for every crop. Purpose: the literal
 * lives in a leaf module so `weather` (which re-exports it) and `water-rights`
 * (which re-exports it with the tender list and provisional flags) both read
 * one table without closing an import cycle through `weather ← water-rights`.
 * Owner: engine/frost-hardiness. Sync: extend the table instead of adding a
 * per-crop switch.
 */
export const FROST_CROP_HARDINESS_C: Readonly<Record<string, number>> = {
  pumpkin: 2,
  dry_bean: 2,
  potato: 2,
  // Field corn and the early hybrid share one hardiness: the frost-escape
  // hybrid must not be more tender than full-season corn (the former inversion
  // killed `corn_early` at -1 C while `corn` survived a graded hit).
  corn: 2,
  corn_early: 2,
  // Sorghum is a frost-tender tropical grass like corn; it must not silently
  // fall back to the 0 C default and escape the kill/harvest frost gates.
  sorghum: 2,
  // Soybean is a tender row crop; an explicit 0 C row keeps the previous
  // default kill threshold while wiring it into the planting, harvest and
  // protection gates (it was the only catalog crop missing from this table).
  soybean: 0,
  sugar_beet: 2,
  // Oilseed sunflower: its ornamental sibling is listed, so the oilseed crop
  // shares the same audit row; 0 C keeps the stand-kill default it had before
  // this table owned it.
  sunflower: 0,
  // Hardy small grains and winter-hardy forages, carried unchanged from the
  // former kill-path switch so consolidating changes no threshold.
  winter_wheat: -5,
  canola: -5,
  oats: -5,
  barley: -5,
  alfalfa: -8,
  cover_mix: -8,
  // Provisional frost-bloom entries (estimate/low): annual ornamentals share the
  // tender-annual +2 C gate; orchard, vineyard and strawberry bloom sit between
  // tender annuals and hardy grains until variety trials calibrate them. Listed in water-rights' FROST_HARDINESS_PROVISIONAL_CROP_IDS, never as catalog.
  cut_flowers: 2,
  sunflower_flowers: 2,
  apple: -2,
  grape: -2,
  peach: -2,
  cherry: -2,
  strawberry: -1,
};

/** Hardiness (°C) assumed for a crop the published table does not list. */
export const DEFAULT_FROST_HARDINESS_C = 0;

/**
 * Hardiness (°C) for one crop from the single published table. This is the
 * shared read every frost gate uses; a crop missing from the table keeps the
 * documented `DEFAULT_FROST_HARDINESS_C` (0 C) instead of a per-caller guess.
 */
export function frostHardinessForCrop(cropId: string): number {
  return FROST_CROP_HARDINESS_C[cropId] ?? DEFAULT_FROST_HARDINESS_C;
}

/** True when the published table carries a hardiness entry for the crop. */
export function isFrostTenderCrop(cropId: string): boolean {
  return Object.hasOwn(FROST_CROP_HARDINESS_C, cropId);
}
