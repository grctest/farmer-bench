/** Provides provisional, source-bounded crop nitrogen recommendations. */

export interface CornMRTNNitrogenBand {
  readonly cropId: 'corn';
  readonly previousCropId: 'corn' | 'soybean';
  readonly minimumRateLbNPerAcre: number;
  readonly maximumRateLbNPerAcre: number;
  readonly source: 'Plan 04 §2';
  readonly evidenceStatus: 'provisional';
}

export interface SoybeanNitrogenGuidance {
  readonly cropId: 'soybean';
  readonly recommendation: 'no_routine_n';
  readonly routineNitrogenRateLbNPerAcre: null;
  readonly source: 'Plan 04 §2';
  readonly evidenceStatus: 'provisional';
  readonly limitation: string;
}

const CORN_MRTN_BANDS = {
  soybean: { minimumRateLbNPerAcre: 140, maximumRateLbNPerAcre: 150 },
  corn: { minimumRateLbNPerAcre: 190, maximumRateLbNPerAcre: 200 },
} as const;

/** Returns the plan's no-routine-N guidance without implying a calibrated zero rate. */
export function soybeanNitrogenGuidance(): SoybeanNitrogenGuidance {
  return {
    cropId: 'soybean',
    recommendation: 'no_routine_n',
    routineNitrogenRateLbNPerAcre: null,
    source: 'Plan 04 §2',
    evidenceStatus: 'provisional',
    limitation:
      'Exceptional soybean nitrogen needs are not modeled. This guidance does not cover P/K/pH recommendations or inoculant needs on new ground.',
  };
}

/** Returns the documented corn MRTN band, or null for unsupported rotations. */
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
    source: 'Plan 04 §2',
    evidenceStatus: 'provisional',
  };
}
