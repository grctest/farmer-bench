// @lat: [[enterprise-economics#Enterprise economics#Apiary quality]]
/**
 * Pollination crop tables: one authority for hive density, yield sensitivity and
 * the bloom-crop set used by placement geography and forage bonuses.
 *
 * Dependency-free on purpose: the apiary quality readouts and the bee engine
 * both import it, so it must not import either of them.
 */

/**
 * Yield sensitivity bands keyed by the catalog `pollination_effect` flag.
 * Purpose: one authority for what "light"/"strong"/"fs25_boosted" mean, so a
 * catalog flag change moves the engine factor through the cross-reference test.
 * Owner: bees pollination; Sync: keep these bands aligned with the catalog row.
 */
export const POLLINATION_EFFECT_SENSITIVITY: Readonly<
  Record<'light' | 'strong' | 'fs25_boosted', number>
> = {
  light: 0.25,
  strong: 1,
  fs25_boosted: 0.5,
};

/** Hive density and yield sensitivity by crop, as [hives/acre, sensitivity]. */
export const CROP_POLLINATION: Readonly<
  Record<string, readonly [number, number]>
> = {
  pumpkin: [1, POLLINATION_EFFECT_SENSITIVITY['strong']],
  canola: [0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']],
  sunflower: [0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']],
  soybean: [0.25, POLLINATION_EFFECT_SENSITIVITY['light']],
  apple: [1, 0.9],
  almond: [2, 1],
  buckwheat: [0.5, 0.8],
  cucumber: [1, 0.9],
  melon: [1, 0.9],
  berry: [1, 0.9],
  alfalfa: [0.5, 0.5],
  dry_bean: [0.5, 0.6],
  sugar_beet: [0.25, 0.35],
  cover_mix: [0.25, 0.3],
  // Provisional ornamental mappings (estimate/low). Purpose: repeat-cut flowers
  // are pollination-dependent ornamentals, so they must receive a sensitivity
  // rather than the zero a grain crop gets. Owner: bees pollination; Sync: uses
  // the catalog `pollination_effect` flags `light` and `fs25_boosted`.
  cut_flowers: [0.5, POLLINATION_EFFECT_SENSITIVITY['light']],
  sunflower_flowers: [0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']],
};

/**
 * Bloom crops whose acreage pays hive placement and nectar forage. Trimmed to
 * the planted annual crop ids (`CROP_IDS`) so the apiary's field-stand reader
 * can actually reach every member: pollination-table entries that are neither
 * planted annual crops nor read by the apiary (almond, cucumber, melon, berry,
 * buckwheat) are excluded. Perennial orchard blocks are not nectar sources in
 * this build. Potato blooms without a pollination requirement and stays
 * explicit.
 */
export const BLOOM_CROPS: readonly string[] = [
  'potato',
  'pumpkin',
  'canola',
  'sunflower',
  'soybean',
  'alfalfa',
  'dry_bean',
  'sugar_beet',
  'cover_mix',
  'cut_flowers',
  'sunflower_flowers',
];
