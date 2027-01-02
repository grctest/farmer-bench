/** Provides provisional, source-bounded crop nitrogen recommendations. */
import {
  type EvidenceStatus,
  evidenceStatusFor,
} from '../catalog/evidence-status.ts';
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
  /** Point MRTN rate solved at the published 0.10 N:corn price ratio. */
  readonly mrtnRateLbNPerAcre: number;
  readonly source: 'agronomy nutrient guidance';
  readonly edition: 'Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025';
  readonly evidenceStatus: EvidenceStatus;
}

/** Structured soybean nitrogen guidance exchanged between nutrient recommendations callers. */
export interface SoybeanNitrogenGuidance {
  readonly cropId: 'soybean';
  readonly recommendation: 'no_routine_n';
  readonly routineNitrogenRateLbNPerAcre: null;
  readonly source: 'agronomy nutrient guidance';
  readonly evidenceStatus: EvidenceStatus;
  readonly limitation: string;
}

/**
 * Calibrated MRTN rotation bands (Plan 29 §A.2). Iowa State Extension CROP
 * 3073 / Regional CNRC, Iowa State Edition, 2024/2025, evaluated at the 0.10
 * N:corn price ratio ($0.45/lb N : $4.50/bu corn).
 */
export const CORN_MRTN_BANDS = {
  soybean: {
    minimumRateLbNPerAcre: 135,
    maximumRateLbNPerAcre: 160,
    mrtnRateLbNPerAcre: 148,
  },
  corn: {
    minimumRateLbNPerAcre: 185,
    maximumRateLbNPerAcre: 218,
    mrtnRateLbNPerAcre: 202,
  },
} as const;

/** Source edition for the calibrated agronomy values (Plan 29 §0). */
export const CALIBRATED_AGRONOMY_EDITION =
  'Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025' as const;

/** Small-grain nitrogen guidance derived from the catalog reference rate. */
export interface SmallGrainNitrogenRecommendation {
  readonly cropId: string;
  readonly referenceRateLbNPerAcre: number;
  readonly recommendedRateLbNPerAcre: number;
  readonly minimumRateLbNPerAcre: number;
  readonly maximumRateLbNPerAcre: number;
  readonly split: readonly {
    readonly label: string;
    readonly share: number;
    readonly stage: string;
  }[];
  readonly source: 'catalog nitrogen reference';
  readonly evidenceStatus: EvidenceStatus;
}

/**
 * Crops whose N advice is keyed to the catalog's published reference rate.
 * Sorghum is included: its 100 lb/ac reference is the agent-facing advice even
 * though the engine models a higher 145 kg N/ha biological demand, so an order
 * at the reference matches and an over-application is disclosed as ignored.
 * Canola is included: its published 80 lb/ac reference is the advisory rate
 * band and the split uses oilseed pre-plant/top-dress timing. Sunflower is
 * included on the same oilseed split at its published 50 lb/ac reference.
 */
export const SMALL_GRAIN_N_CROPS: ReadonlySet<string> = new Set([
  'oats',
  'barley',
  'winter_wheat',
  'sorghum',
  'canola',
  'sunflower',
]);

/** Split-N timing per reference-rate crop; small grains top-dress at boot. */
const REFERENCE_N_SPLITS: Readonly<
  Record<
    string,
    readonly {
      readonly label: string;
      readonly share: number;
      readonly stage: string;
    }[]
  >
> = {
  canola: [
    { label: 'pre_plant', share: 0.6, stage: 'pre_plant' },
    { label: 'top_dress', share: 0.4, stage: 'top_dress' },
  ],
  sunflower: [
    { label: 'pre_plant', share: 0.5, stage: 'pre_plant' },
    { label: 'top_dress', share: 0.5, stage: 'top_dress' },
  ],
};

const DEFAULT_REFERENCE_N_SPLIT = [
  { label: 'pre_plant', share: 0.6, stage: 'pre_plant' },
  { label: 'boot_top_dress', share: 0.4, stage: 'top_dress' },
] as const;

/**
 * Small-grain N recommendation from the crop definition's published reference.
 * Purpose: publishes the catalog `nitrogen_reference_lb_ac` band and split-N
 * timing instead of silently substituting the corn MRTN curve.
 * Owner: nutrient recommendations; rates stay provisional and advisory.
 * Sync: the reference must come from the crop catalog, never a caller rate.
 */
export function smallGrainNitrogenRecommendation(input: {
  readonly cropId: string;
  readonly nitrogenReferenceLbAc: number | null | undefined;
  readonly soilNSupplyLbAc?: number;
}): SmallGrainNitrogenRecommendation | null {
  if (!SMALL_GRAIN_N_CROPS.has(input.cropId)) return null;
  const reference = input.nitrogenReferenceLbAc;
  if (
    typeof reference !== 'number' ||
    !Number.isFinite(reference) ||
    reference < 0
  ) {
    return null;
  }
  const soilN = input.soilNSupplyLbAc ?? 0;
  if (!Number.isFinite(soilN) || soilN < 0) {
    throw new RangeError('soil N supply must be finite and non-negative');
  }
  const recommended = Math.max(0, Math.round((reference - soilN) * 100) / 100);
  return {
    cropId: input.cropId,
    referenceRateLbNPerAcre: reference,
    recommendedRateLbNPerAcre: recommended,
    minimumRateLbNPerAcre: Math.round(recommended * 0.9 * 100) / 100,
    maximumRateLbNPerAcre: Math.round(recommended * 1.1 * 100) / 100,
    split: REFERENCE_N_SPLITS[input.cropId] ?? DEFAULT_REFERENCE_N_SPLIT,
    source: 'catalog nitrogen reference',
    evidenceStatus: 'provisional',
  };
}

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
  // recommendation below.
  const rates =
    supportedPreviousCropId === 'corn'
      ? CORN_MRTN_BANDS.corn
      : CORN_MRTN_BANDS.soybean;
  return {
    cropId: 'corn',
    previousCropId: supportedPreviousCropId,
    ...rates,
    source: 'agronomy nutrient guidance',
    edition: CALIBRATED_AGRONOMY_EDITION,
    evidenceStatus: evidenceStatusFor(
      supportedPreviousCropId === 'corn'
        ? 'corn-mrtn-band-corn-previous'
        : 'corn-mrtn-band-soybean-previous',
    ),
  };
}

/**
 * Soybean nitrogen credit carried to the next corn crop (lb N/ac, 30-50 band,
 * midpoint 40). This credit is already embedded in the corn-after-soybean
 * MRTN of 148 lb N/ac and must not be subtracted a second time (Plan 29 §A.2).
 */
export const SOYBEAN_NITROGEN_CREDIT_LB_AC = 40;

/** Calibrated soybean N-credit band and its no-double-count rule. */
export const SOYBEAN_NITROGEN_CREDIT_BAND = {
  minimumLbNPerAcre: 30,
  maximumLbNPerAcre: 50,
  embeddedInCornAfterSoybeanMrtn: true,
} as const;

/** Preceding-cover nitrogen credit for oilseed-radish and cover mixes (lb N/ac). */
export const COVER_CROP_NITROGEN_CREDIT_LB_AC = 38;

/**
 * Corn-after-corn N uplift over the corn-after-soy band midpoint (lb N/ac).
 * Calibrated band midpoints are 201.5 (185-218) vs 147.5 (135-160), a 54 lb
 * difference; the uplift keeps the two rotations distinct at order time.
 */
export const CORN_ON_CORN_N_UPLIFT_LB_AC = 54;

/** One-time residue credit vs multi-year pool supply, kept distinct for the ledger. */
export type NitrogenCreditKind = 'residue_one_time' | 'soil_pool';

/** Alfalfa stand quality driving the terminated-stand N credit. */
export type AlfalfaStandQuality = 'good' | 'fair' | 'second_year' | 'unknown';

/** Accepted alfalfa stand-quality values for readout and order input validation. */
export const ALFALFA_STAND_QUALITIES: readonly AlfalfaStandQuality[] = [
  'good',
  'fair',
  'second_year',
  'unknown',
];

export function isAlfalfaStandQuality(
  value: unknown,
): value is AlfalfaStandQuality {
  return (
    typeof value === 'string' &&
    (ALFALFA_STAND_QUALITIES as readonly string[]).includes(value)
  );
}

/**
 * Terminated-alfalfa N credit by stand (lb N/ac). Good stands 100-140 (mid
 * 120), fair stands 60-90 (mid 75), second-year corn 30; unknown uses the
 * conservative 60 floor (Plan 29 §A.2).
 */
export const ALFALFA_NITROGEN_CREDIT_LB_AC: Readonly<
  Record<AlfalfaStandQuality, number>
> = {
  good: 120,
  fair: 75,
  second_year: 30,
  unknown: 60,
};

/** Applicable credit bands by alfalfa stand (Plan 29 §A.2). */
export const ALFALFA_NITROGEN_CREDIT_BANDS = {
  good: { minimumLbNPerAcre: 100, maximumLbNPerAcre: 140 },
  fair: { minimumLbNPerAcre: 60, maximumLbNPerAcre: 90 },
  second_year: { minimumLbNPerAcre: 30, maximumLbNPerAcre: 30 },
} as const;

/** Cereal-rye early-spring N immobilization: -20 to -40 lb N/ac (mid 30) when
 * terminated fewer than 10 days before planting (Plan 29 §A.2). */
export const CEREAL_RYE_IMMOBILIZATION = {
  minimumLbNPerAcre: 20,
  maximumLbNPerAcre: 40,
  terminationGapDays: 10,
} as const;

/** Immobilization penalty (lb N/ac) to add back when cereal rye is terminated late. */
export function cerealRyeImmobilizationPenaltyLbAc(
  daysBeforePlanting: number,
): number {
  if (!Number.isFinite(daysBeforePlanting)) {
    throw new RangeError('termination gap must be finite');
  }
  if (daysBeforePlanting >= CEREAL_RYE_IMMOBILIZATION.terminationGapDays) {
    return 0;
  }
  return (
    (CEREAL_RYE_IMMOBILIZATION.minimumLbNPerAcre +
      CEREAL_RYE_IMMOBILIZATION.maximumLbNPerAcre) /
    2
  );
}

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

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Fall nitrogen and split-N staging]]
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

/**
 * Builds a fall-N plan from real state (day, soil temperature, product form,
 * planned rate and inhibitor) plus observed spring rain, then runs the gating
 * and retention assessment. Gives `cornNitrogenRecommendation` the `fallPlan`
 * input that the production caller previously omitted.
 */
export function fallNitrogenAssessmentFromState(input: {
  readonly applicationDay: number;
  readonly soilTempC: number;
  readonly form: NitrogenForm;
  readonly rateLbNPerAcre: number;
  readonly inhibitorUsed: boolean;
  readonly springPrecipMm: number;
}): ReturnType<typeof fallNitrogenAssessment> & {
  readonly plan: FallNitrogenPlan;
} {
  const plan: FallNitrogenPlan = {
    form: input.form,
    rateLbNPerAcre: input.rateLbNPerAcre,
    applicationDay: input.applicationDay,
    soilTempC: input.soilTempC,
    inhibitorUsed: input.inhibitorUsed,
    springPrecipMm: input.springPrecipMm,
  };
  return { ...fallNitrogenAssessment(plan), plan };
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

/**
 * One engine-authoritative credited N rate. The MRTN band read and the
 * fertilizer order builder must both use this value and its credit breakdown;
 * neither may publish a raw band as the rate the engine enforces.
 */
export function authoritativeCreditedNRecommendation(
  input: Parameters<typeof cornNitrogenRecommendation>[0],
): {
  readonly rateLbNPerAcre: number;
  readonly creditLbNPerAcre: number;
  readonly appliedCreditLbNPerAcre: number;
  readonly creditKinds: readonly NitrogenCreditKind[];
  readonly details: CornNitrogenRecommendation;
} {
  const recommendation = cornNitrogenRecommendation(input);
  if (recommendation === null) {
    throw new RangeError('no MRTN nitrogen band for the given previous crop');
  }
  return {
    rateLbNPerAcre: recommendation.recommendedLbNPerAcre,
    creditLbNPerAcre: recommendation.creditLbNPerAcre,
    appliedCreditLbNPerAcre: recommendation.appliedCreditLbNPerAcre,
    creditKinds: recommendation.creditKinds,
    details: recommendation,
  };
}

/**
 * Returns the recorded first-year manure N credit for one field in one crop
 * year. Records from a prior crop year are excluded so year-one available N is
 * never credited twice across a repeat cycle.
 */
export function recordedManureNitrogenCreditLbNPerAcre(
  records: readonly {
    readonly fieldId: string;
    readonly yearOneAvailableNitrogenLb: number;
    readonly acres: number;
    readonly efficacyFactor?: number;
    readonly appliedAt?: { readonly yearIndex: number };
  }[],
  fieldId: string,
  cropYearIndex?: number,
): number {
  const nitrogenLbPerAcre = records
    .filter(
      (record) =>
        record.fieldId === fieldId &&
        (cropYearIndex === undefined ||
          record.appliedAt?.yearIndex === cropYearIndex),
    )
    .reduce(
      (total, record) =>
        total +
        (record.yearOneAvailableNitrogenLb / Math.max(1e-9, record.acres)) *
          (record.efficacyFactor ?? 1),
      0,
    );
  return Math.round(nitrogenLbPerAcre * 1000) / 1000;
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
  readonly mrtnRateLbNPerAcre: number;
  readonly edition: typeof CALIBRATED_AGRONOMY_EDITION;
  readonly creditLbNPerAcre: number;
  /** Soybean credit embedded in the 148 lb MRTN: reported, never re-subtracted. */
  readonly embeddedSoybeanCreditLbNPerAcre: number;
  /** Credits actually netted from the band (all credits minus the embedded one). */
  readonly appliedCreditLbNPerAcre: number;
  /** Late-terminated cereal-rye N immobilization added back to the rate. */
  readonly cerealRyeImmobilizationLbNPerAcre: number;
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
  readonly evidenceStatus: EvidenceStatus;
}

/**
 * Corn N recommendation from the calibrated MRTN band. Soybean residue credit
 * is embedded in the corn-after-soybean MRTN: reported, never subtracted again.
 * Other credits are netted, late rye immobilization added back, and
 * corn-after-corn carries the higher 202 lb MRTN so it is never starved.
 */
export function cornNitrogenRecommendation(input: {
  readonly previousCropId: string;
  readonly coverCropId?: string;
  readonly coverTerminationDaysBeforePlanting?: number;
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
  // The 30-50 lb soybean credit is already inside the 148 lb corn-after-soy
  // MRTN. Report it, but never subtract it from the band a second time.
  const embeddedSoybeanCreditLbNPerAcre =
    band.previousCropId === 'soybean' ? SOYBEAN_NITROGEN_CREDIT_LB_AC : 0;
  const appliedCreditLbNPerAcre = Math.max(
    0,
    creditLbNPerAcre - embeddedSoybeanCreditLbNPerAcre,
  );
  const cerealRyeImmobilizationLbNPerAcre =
    input.coverCropId === 'cereal_rye' &&
    input.coverTerminationDaysBeforePlanting !== undefined
      ? cerealRyeImmobilizationPenaltyLbAc(
          input.coverTerminationDaysBeforePlanting,
        )
      : 0;
  const recommendedLbNPerAcre = Math.max(
    0,
    Math.round(
      (midpoint - appliedCreditLbNPerAcre + cerealRyeImmobilizationLbNPerAcre) *
        10,
    ) / 10,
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
    mrtnRateLbNPerAcre: band.mrtnRateLbNPerAcre,
    edition: CALIBRATED_AGRONOMY_EDITION,
    creditLbNPerAcre,
    embeddedSoybeanCreditLbNPerAcre,
    appliedCreditLbNPerAcre,
    cerealRyeImmobilizationLbNPerAcre,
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
    evidenceStatus: evidenceStatusFor(
      band.previousCropId === 'corn'
        ? 'corn-mrtn-band-corn-previous'
        : 'corn-mrtn-band-soybean-previous',
    ),
  };
}
