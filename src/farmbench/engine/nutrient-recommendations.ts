/** Provides provisional, source-bounded crop nitrogen recommendations. */
import {
  type DeferredNutrient,
  deferredNutrientGuidance,
  fallAnhydrousAllowed,
  type NitrogenForm,
  sideDressRescueFactor,
  wetSpringRetention,
} from './nutrient-timing.ts';

export interface CornMRTNNitrogenBand {
  readonly cropId: 'corn';
  readonly previousCropId: 'corn' | 'soybean' | 'alfalfa';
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

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]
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
    previousCropId === 'corn' ||
    previousCropId === 'soybean' ||
    previousCropId === 'alfalfa'
      ? previousCropId
      : null;
  if (supportedPreviousCropId === null) {
    return null;
  }
  // Corn after alfalfa has no separate published band: the corn-after-soybean
  // legume-base band applies, with the terminated-stand credit netted in the
  // recommendation below (provisional, pending M13-10 review).
  const rates =
    supportedPreviousCropId === 'corn'
      ? CORN_MRTN_BANDS.corn
      : CORN_MRTN_BANDS.soybean;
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

/** Alfalfa stand quality driving the terminated-stand N credit (packet bands). */
export type AlfalfaStandQuality = 'good' | 'fair' | 'unknown';

/** Terminated-alfalfa N credit by stand (lb N/ac, provisional packet midpoints). */
export const ALFALFA_NITROGEN_CREDIT_LB_AC: Readonly<
  Record<AlfalfaStandQuality, number>
> = {
  good: 120,
  fair: 75,
  unknown: 60,
};

/** Dry-bean residue N credit (lb N/ac, provisional). */
export const DRY_BEAN_NITROGEN_CREDIT_LB_AC = 15;

/**
 * Legume N credit carried to the following corn crop (lb N/ac). Soybean and
 * cover-mix credits already live in the residue/cover budget above and are
 * excluded here so no credit is counted twice.
 */
export function legumeNitrogenCreditLbAc(
  previousCropId: string,
  standQuality: AlfalfaStandQuality = 'unknown',
): number {
  if (previousCropId === 'alfalfa') {
    return ALFALFA_NITROGEN_CREDIT_LB_AC[standQuality] ?? 60;
  }
  if (previousCropId === 'dry_bean') return DRY_BEAN_NITROGEN_CREDIT_LB_AC;
  return 0;
}

/** Mineralization credit per organic-matter point above the 3% baseline (provisional). */
export const ORGANIC_MATTER_N_CREDIT_LB_AC_PER_POINT = 15;

/** Cap on the organic-matter N credit (lb N/ac, provisional). */
export const ORGANIC_MATTER_N_CREDIT_CAP_LB_AC = 45;

/**
 * Provisional organic-matter N credit (lb N/ac): each point above the 3%
 * baseline mineralizes creditable N, capped. No calibrated OM-to-N rate
 * table is modeled — reported, provisional, pending M13-10 review.
 */
export function organicMatterNitrogenCreditLbAc(
  organicMatterPct: number,
): number {
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  return Math.min(
    ORGANIC_MATTER_N_CREDIT_CAP_LB_AC,
    Math.max(0, organicMatterPct - 3) * ORGANIC_MATTER_N_CREDIT_LB_AC_PER_POINT,
  );
}

/** N:corn price ratio the published MRTN bands were solved at. */
export const MRTN_PUBLISHED_PRICE_RATIO = 0.1;

/** Tolerance around the published ratio before the band needs re-solving. */
export const MRTN_PRICE_RATIO_TOLERANCE = 0.02;

/**
 * Price-ratio validation for the MRTN band: the published corn bands assume
 * $0.45/lb N against $4.50/bu corn (ratio 0.10). Ratios outside tolerance do
 * not shift the band here — no calibrated shift table is modeled — they flag
 * that the band needs re-solving.
 */
export function mrtnPriceRatioCheck(input: {
  readonly nitrogenPriceCentsPerLb: number;
  readonly cornPriceCentsPerBu: number;
}): {
  readonly ratio: number;
  readonly withinPublishedRange: boolean;
  readonly note: string;
} {
  if (
    !Number.isFinite(input.nitrogenPriceCentsPerLb) ||
    input.nitrogenPriceCentsPerLb < 0 ||
    !Number.isFinite(input.cornPriceCentsPerBu) ||
    input.cornPriceCentsPerBu <= 0
  ) {
    throw new RangeError(
      'MRTN price inputs must be finite with positive corn price',
    );
  }
  const ratio =
    Math.round(
      (input.nitrogenPriceCentsPerLb / input.cornPriceCentsPerBu) * 1000,
    ) / 1000;
  const withinPublishedRange =
    Math.abs(ratio - MRTN_PUBLISHED_PRICE_RATIO) <= MRTN_PRICE_RATIO_TOLERANCE;
  return {
    ratio,
    withinPublishedRange,
    note: withinPublishedRange
      ? 'price ratio within the published 0.10 band basis'
      : 'price ratio outside the published 0.10 basis: re-solve the MRTN band, do not shift it by rule of thumb',
  };
}

/** Structured fall-N plan exchanged between nutrient recommendation callers. */
export interface FallNitrogenPlan {
  readonly form: NitrogenForm;
  readonly rateLbNPerAcre: number;
  readonly applicationDay: number;
  readonly soilTempC: number;
  readonly inhibitorUsed: boolean;
  /** Typical spring precipitation driving wet-spring loss (mm). */
  readonly springPrecipMm: number;
}

/** Fall-N gating + wet-spring retention for a planned fall application. */
export function fallNitrogenAssessment(plan: FallNitrogenPlan): {
  readonly allowed: boolean;
  readonly retentionFactor: number;
  readonly warnings: readonly string[];
} {
  const allowed = fallAnhydrousAllowed({
    form: plan.form,
    rateLbNPerAcre: plan.rateLbNPerAcre,
    applicationDay: plan.applicationDay,
    soilTempC: plan.soilTempC,
    inhibitorUsed: plan.inhibitorUsed,
  });
  const retentionFactor = wetSpringRetention(
    {
      form: plan.form,
      rateLbNPerAcre: plan.rateLbNPerAcre,
      applicationDay: plan.applicationDay,
      soilTempC: plan.soilTempC,
      inhibitorUsed: plan.inhibitorUsed,
    },
    plan.springPrecipMm,
  );
  const warnings: string[] = [];
  if (!allowed) {
    warnings.push(
      'fall_n_gated:anhydrous_needs_sub_10C_soil_on_or_after_day_274',
    );
  }
  if (retentionFactor < 0.9) {
    warnings.push(
      'wet_spring_loss:fall_applied_N_partially_lost gross_up_or_move_to_spring',
    );
  }
  return { allowed, retentionFactor, warnings };
}

/** P/K/lime status: soil-test values reported, rate guidance deferred. */
export function phosphorusPotassiumLimeGuidance(input: {
  readonly soilTestPpm?: number;
  readonly soilTestKppm?: number;
  readonly soilPh?: number;
}): {
  readonly phosphorus: ReturnType<typeof deferredNutrientGuidance>;
  readonly potassium: ReturnType<typeof deferredNutrientGuidance>;
  readonly lime: ReturnType<typeof deferredNutrientGuidance>;
  readonly soilTestPpm: number | null;
  readonly soilTestKppm: number | null;
  readonly soilPh: number | null;
} {
  const nutrients: readonly DeferredNutrient[] = [
    'phosphorus',
    'potassium',
    'lime',
  ];
  const [phosphorus, potassium, lime] = nutrients.map((nutrient) =>
    deferredNutrientGuidance(nutrient),
  ) as [
    ReturnType<typeof deferredNutrientGuidance>,
    ReturnType<typeof deferredNutrientGuidance>,
    ReturnType<typeof deferredNutrientGuidance>,
  ];
  if (
    phosphorus === undefined ||
    potassium === undefined ||
    lime === undefined
  ) {
    throw new TypeError('P/K/lime guidance markers are unavailable');
  }
  return {
    phosphorus,
    potassium,
    lime,
    soilTestPpm: input.soilTestPpm ?? null,
    soilTestKppm: input.soilTestKppm ?? null,
    soilPh: input.soilPh ?? null,
  };
}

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
  readonly previousCropId: 'corn' | 'soybean' | 'alfalfa';
  readonly bandMinimumLbNPerAcre: number;
  readonly bandMaximumLbNPerAcre: number;
  readonly creditLbNPerAcre: number;
  readonly residueLbNPerAcre: number;
  readonly coverLbNPerAcre: number;
  /** Terminated-legume (alfalfa/dry-bean) credit; soybean/cover stay in residue/cover. */
  readonly legumeLbNPerAcre: number;
  /** Year-one available manure N (multi-year soil pool). */
  readonly manureLbNPerAcre: number;
  /** Provisional mineralization credit from organic matter above 3%. */
  readonly organicMatterLbNPerAcre: number;
  /** Latest valid nitrate soil-test credit. */
  readonly soilNitrateLbNPerAcre: number;
  readonly creditKinds: readonly NitrogenCreditKind[];
  readonly recommendedLbNPerAcre: number;
  /** As-applied fall rate compensating wet-spring loss (null unless fall-planned). */
  readonly fallAdjustedLbNPerAcre: number | null;
  readonly fallAssessment: ReturnType<typeof fallNitrogenAssessment> | null;
  /** Recoverable-yield share of a late-spring/rescue pass (null unless requested). */
  readonly rescueFactor: number | null;
  readonly priceRatio: ReturnType<typeof mrtnPriceRatioCheck> | null;
  readonly pkLime: ReturnType<typeof phosphorusPotassiumLimeGuidance> | null;
  readonly warnings: readonly string[];
  readonly cornOnCornUpliftApplied: boolean;
  readonly source: 'agronomy nutrient guidance';
  readonly evidenceStatus: 'provisional';
}

/**
 * Corn N recommendation: documented MRTN band for the rotation, minus
 * residue/cover/legume/manure/organic-matter/nitrate credits, with the
 * corn-on-corn uplift explicit so the second corn is never starved at the
 * corn-after-soy rate. Optional fall gating grosses the as-applied rate up
 * for wet-spring loss; rescue timing, price-ratio validity and P/K/lime are
 * reported alongside rather than folded into the rate. All magnitudes stay
 * provisional pending the M13-10 domain review.
 */
export function cornNitrogenRecommendation(input: {
  readonly previousCropId: string;
  readonly coverCropId?: string;
  readonly alfalfaStandQuality?: AlfalfaStandQuality;
  readonly manureLbNPerAcre?: number;
  readonly organicMatterPct?: number;
  readonly soilNitrateLbNPerAcre?: number;
  readonly fallPlan?: FallNitrogenPlan;
  readonly rescue?: {
    readonly deficiencySeverity: number;
    readonly daysBeforeFlowering: number;
  };
  readonly priceCheck?: {
    readonly nitrogenPriceCentsPerLb: number;
    readonly cornPriceCentsPerBu: number;
  };
  readonly pkLime?: {
    readonly soilTestPpm?: number;
    readonly soilTestKppm?: number;
    readonly soilPh?: number;
  };
}): CornNitrogenRecommendation | null {
  const band = cornMRTNNitrogenBand(input.previousCropId);
  if (band === null) return null;
  for (const [label, value] of [
    ['manure credit', input.manureLbNPerAcre ?? 0],
    ['soil nitrate credit', input.soilNitrateLbNPerAcre ?? 0],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const credits = rotationNitrogenCredits({
    lastCropId: input.previousCropId,
    ...(input.coverCropId === undefined
      ? {}
      : { coverCropId: input.coverCropId }),
  });
  const legumeLbNPerAcre = legumeNitrogenCreditLbAc(
    input.previousCropId,
    input.alfalfaStandQuality,
  );
  const manureLbNPerAcre = input.manureLbNPerAcre ?? 0;
  const organicMatterLbNPerAcre =
    input.organicMatterPct === undefined
      ? 0
      : organicMatterNitrogenCreditLbAc(input.organicMatterPct);
  const soilNitrateLbNPerAcre = input.soilNitrateLbNPerAcre ?? 0;
  const creditLbNPerAcre =
    credits.totalLbNPerAcre +
    legumeLbNPerAcre +
    manureLbNPerAcre +
    organicMatterLbNPerAcre +
    soilNitrateLbNPerAcre;
  const creditKinds: NitrogenCreditKind[] = [];
  if (credits.totalLbNPerAcre + legumeLbNPerAcre > 0) {
    creditKinds.push('residue_one_time');
  }
  if (manureLbNPerAcre + organicMatterLbNPerAcre > 0) {
    creditKinds.push('soil_pool');
  }
  const midpoint =
    (band.minimumRateLbNPerAcre + band.maximumRateLbNPerAcre) / 2;
  const recommendedLbNPerAcre = Math.max(
    0,
    Math.round((midpoint - creditLbNPerAcre) * 10) / 10,
  );
  const fallAssessment =
    input.fallPlan === undefined
      ? null
      : fallNitrogenAssessment(input.fallPlan);
  const fallAdjustedLbNPerAcre =
    fallAssessment === null
      ? null
      : Math.round(
          (recommendedLbNPerAcre /
            Math.max(0.5, fallAssessment.retentionFactor)) *
            10,
        ) / 10;
  const rescueFactor =
    input.rescue === undefined
      ? null
      : sideDressRescueFactor(
          input.rescue.deficiencySeverity,
          input.rescue.daysBeforeFlowering,
        );
  const priceRatio =
    input.priceCheck === undefined
      ? null
      : mrtnPriceRatioCheck(input.priceCheck);
  const pkLime =
    input.pkLime === undefined
      ? null
      : phosphorusPotassiumLimeGuidance(input.pkLime);
  const warnings = [
    ...(fallAssessment?.warnings ?? []),
    ...(priceRatio !== null && !priceRatio.withinPublishedRange
      ? [priceRatio.note]
      : []),
  ];
  return {
    cropId: 'corn',
    previousCropId: band.previousCropId,
    bandMinimumLbNPerAcre: band.minimumRateLbNPerAcre,
    bandMaximumLbNPerAcre: band.maximumRateLbNPerAcre,
    creditLbNPerAcre,
    residueLbNPerAcre: credits.residueLbNPerAcre,
    coverLbNPerAcre: credits.coverLbNPerAcre,
    legumeLbNPerAcre,
    manureLbNPerAcre,
    organicMatterLbNPerAcre,
    soilNitrateLbNPerAcre,
    creditKinds,
    recommendedLbNPerAcre,
    fallAdjustedLbNPerAcre,
    fallAssessment,
    rescueFactor,
    priceRatio,
    pkLime,
    warnings,
    cornOnCornUpliftApplied: band.previousCropId === 'corn',
    source: 'agronomy nutrient guidance',
    evidenceStatus: 'provisional',
  };
}
