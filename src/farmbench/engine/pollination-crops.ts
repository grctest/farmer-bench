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
  // Provisional perennial orchard mappings (estimate). Purpose: orchard blocks
  // are pollination-dependent fruit crops and receive contract offers and a
  // harvest pollination factor through this same table. Owner: bees
  // pollination; Sync: kept aligned with `PERENNIAL_PROFILES` crop ids;
  // strawberry is the provisional first-year-bearing profile.
  grape: [1, 0.8],
  peach: [1, 0.85],
  cherry: [1.5, 0.9],
  strawberry: [1, 0.7],
};

/**
 * Inclusive bloom windows for the perennial orchard profiles. Purpose: a block
 * has no annual cropStand to project a GDD bloom window, so the apiary overlap
 * and offer seams read these published provisional days instead. Owner:
 * pollination/bees; Sync: one entry per `PERENNIAL_PROFILES` crop id.
 */
export const PERENNIAL_BLOOM_WINDOWS = {
  apple: { startDay: 115, endDay: 145 },
  grape: { startDay: 120, endDay: 145 },
  peach: { startDay: 95, endDay: 120 },
  cherry: { startDay: 105, endDay: 130 },
  strawberry: { startDay: 90, endDay: 120 },
} as const satisfies Readonly<
  Record<string, { readonly startDay: number; readonly endDay: number }>
>;

/** Inclusive bloom window for a perennial crop id, when published. */
function perennialBloomWindow(
  cropId: string,
): { readonly startDay: number; readonly endDay: number } | undefined {
  if (!Object.hasOwn(PERENNIAL_BLOOM_WINDOWS, cropId)) return undefined;
  const window =
    PERENNIAL_BLOOM_WINDOWS[cropId as keyof typeof PERENNIAL_BLOOM_WINDOWS];
  return { startDay: window.startDay, endDay: window.endDay };
}

/** True while the crop id is inside its published bloom window on a day. */
export function inPerennialBloomWindow(cropId: string, day: number): boolean {
  const window = perennialBloomWindow(cropId);
  return window !== undefined && day >= window.startDay && day <= window.endDay;
}

/**
 * Bloom crops whose acreage pays hive placement and nectar forage. Trimmed to
 * the planted annual crop ids (`CROP_IDS`) so the apiary's field-stand reader
 * can actually reach every member: pollination-table entries that are neither
 * planted annual crops nor read by the apiary (almond, cucumber, melon, berry,
 * buckwheat) are excluded. Perennial orchard blocks are not `cropStand` crops
 * in this build; their bloom is read from `PERENNIAL_PROFILES` bloom windows
 * instead of this stand list. Potato blooms without a pollination requirement
 * and stays explicit.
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
