/** Provides provisional, source-bounded crop nitrogen recommendations. */

export interface CornMRTNNitrogenBand {
  readonly cropId: 'corn';
  readonly previousCropId: 'corn' | 'soybean';
  readonly minimumRateLbNPerAcre: number;
  readonly maximumRateLbNPerAcre: number;
  readonly source: 'agronomy nutrient guidance';
  readonly evidenceStatus: 'provisional';
}

/** Structured soybean nitrogen guidance exchanged between nutrient recommendations callers. */
export interface SoybeanNitrogenGuidance {
  readonly cropId: 'soybean';
  readonly recommendation: 'no_routine_n';
  readonly routineNitrogenRateLbNPerAcre: null;
  readonly source: 'agronomy nutrient guidance';
  readonly evidenceStatus: 'provisional';
  readonly limitation: string;
}

const CORN_MRTN_BANDS = {
  soybean: { minimumRateLbNPerAcre: 140, maximumRateLbNPerAcre: 150 },
  corn: { minimumRateLbNPerAcre: 190, maximumRateLbNPerAcre: 200 },
} as const;

/** Returns soybean no-routine nitrogen guidance without implying a calibrated zero rate. */
export function soybeanNitrogenGuidance(): SoybeanNitrogenGuidance {
  return {
    cropId: 'soybean',
    recommendation: 'no_routine_n',
    routineNitrogenRateLbNPerAcre: null,
    source: 'agronomy nutrient guidance',
    evidenceStatus: 'provisional',
    limitation:
      'Exceptional soybean nitrogen needs are not modeled. This guidance does not cover P/K/pH recommendations or inoculant needs on new ground.',
  };
}

/** Returns the corn MRTN band for the rotation, or null for unsupported rotations. */
export function cornMRTNNitrogenBand(
  previousCropId: string,
): CornMRTNNitrogenBand | null {
  const supportedPreviousCropId =
    previousCropId === 'corn' || previousCropId === 'soybean'
      ? previousCropId
      : null;
  if (supportedPreviousCropId === null) {
    return null;
  }
  const rates =
    supportedPreviousCropId === 'soybean'
      ? CORN_MRTN_BANDS.soybean
      : CORN_MRTN_BANDS.corn;
  return {
    cropId: 'corn',
    previousCropId: supportedPreviousCropId,
    ...rates,
    source: 'agronomy nutrient guidance',
    evidenceStatus: 'provisional',
  };
}

/** Soybean nitrogen credit carried to the next corn crop (lb N/ac). */
export const SOYBEAN_NITROGEN_CREDIT_LB_AC = 23;

/** Preceding-cover nitrogen credit for oilseed-radish and cover mixes (lb N/ac). */
export const COVER_CROP_NITROGEN_CREDIT_LB_AC = 38;

/**
 * Corn-after-corn N uplift over the corn-after-soy band midpoint (lb N/ac).
 * The corn bands (190-200 vs 140-150) differ by 50 lb; the uplift keeps
 * corn-after-soy and corn-after-corn recommendations distinct at order time.
 */
export const CORN_ON_CORN_N_UPLIFT_LB_AC = 50;

/** One-time residue credit vs multi-year pool supply, kept distinct for the ledger. */
export type NitrogenCreditKind = 'residue_one_time' | 'soil_pool';

/** Rotation N credits from last-crop residue and preceding cover. */
export function rotationNitrogenCredits(input: {
  readonly lastCropId?: string;
  readonly coverCropId?: string;
}): {
  readonly totalLbNPerAcre: number;
  readonly residueLbNPerAcre: number;
  readonly coverLbNPerAcre: number;
  readonly kinds: readonly NitrogenCreditKind[];
} {
  const residueLbNPerAcre =
    input.lastCropId === 'soybean' ? SOYBEAN_NITROGEN_CREDIT_LB_AC : 0;
  const coverLbNPerAcre =
    input.coverCropId === 'cover_mix' ||
    input.coverCropId === 'oilseed_radish' ||
    input.coverCropId === 'cover'
      ? COVER_CROP_NITROGEN_CREDIT_LB_AC
      : 0;
  return {
    totalLbNPerAcre: residueLbNPerAcre + coverLbNPerAcre,
    residueLbNPerAcre,
    coverLbNPerAcre,
    kinds: residueLbNPerAcre + coverLbNPerAcre > 0 ? ['residue_one_time'] : [],
  };
}

/** Structured corn nitrogen recommendation exchanged between nutrient recommendations callers. */
export interface CornNitrogenRecommendation {
  readonly cropId: 'corn';
  readonly previousCropId: 'corn' | 'soybean';
  readonly bandMinimumLbNPerAcre: number;
  readonly bandMaximumLbNPerAcre: number;
  readonly creditLbNPerAcre: number;
  readonly recommendedLbNPerAcre: number;
  readonly cornOnCornUpliftApplied: boolean;
  readonly source: 'agronomy nutrient guidance';
  readonly evidenceStatus: 'provisional';
}

/**
 * Corn N recommendation: documented MRTN band for the rotation, minus
 * soybean/cover residue credits, with the corn-on-corn uplift explicit so the
 * second corn is never starved at the corn-after-soy rate.
 */
export function cornNitrogenRecommendation(input: {
  readonly previousCropId: string;
  readonly coverCropId?: string;
}): CornNitrogenRecommendation | null {
  const band = cornMRTNNitrogenBand(input.previousCropId);
  if (band === null) return null;
  const credits = rotationNitrogenCredits({
    lastCropId: input.previousCropId,
    ...(input.coverCropId === undefined
      ? {}
      : { coverCropId: input.coverCropId }),
  });
  const midpoint =
    (band.minimumRateLbNPerAcre + band.maximumRateLbNPerAcre) / 2;
  const recommendedLbNPerAcre = Math.max(
    0,
    Math.round((midpoint - credits.totalLbNPerAcre) * 10) / 10,
  );
  return {
    cropId: 'corn',
    previousCropId: band.previousCropId,
    bandMinimumLbNPerAcre: band.minimumRateLbNPerAcre,
    bandMaximumLbNPerAcre: band.maximumRateLbNPerAcre,
    creditLbNPerAcre: credits.totalLbNPerAcre,
    recommendedLbNPerAcre,
    cornOnCornUpliftApplied: band.previousCropId === 'corn',
    source: 'agronomy nutrient guidance',
    evidenceStatus: 'provisional',
  };
}
