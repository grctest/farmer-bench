/** Models nitrogen timing: fall gating, wet-spring loss, and rescue options. */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import { expiredProductApplied } from './waste-system.ts';

export type NitrogenForm = 'anhydrous' | 'urea' | 'uan' | 'manure';

/** Structured nitrogen application exchanged between nutrient timing callers. */
export interface NitrogenApplication {
  readonly form: NitrogenForm;
  readonly rateLbNPerAcre: number;
  readonly applicationDay: number;
  readonly soilTempC: number;
  readonly inhibitorUsed: boolean;
}

/** Fall anhydrous is gated on soil below 10 C at application. */
export const FALL_ANHYDROUS_MAX_SOIL_TEMP_C = 10;

/** First day of the crop year on which a fall anhydrous pass is allowed. */
export const FALL_ANHYDROUS_EARLIEST_DAY = 274;

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Timing and retention]]
/** True when a fall anhydrous application meets the temperature gate. */
export function fallAnhydrousAllowed(
  application: NitrogenApplication,
): boolean {
  assertApplication(application);
  if (application.form !== 'anhydrous') return true;
  if (application.applicationDay < FALL_ANHYDROUS_EARLIEST_DAY) return false;
  return application.soilTempC < FALL_ANHYDROUS_MAX_SOIL_TEMP_C;
}

/**
 * Wet-spring loss multiplier: overly early fall nitrogen loses more when the
 * spring turns wet. Returns the retained fraction of applied N.
 */
export function wetSpringRetention(
  application: NitrogenApplication,
  springPrecipMm: number,
): number {
  assertApplication(application);
  if (!Number.isFinite(springPrecipMm) || springPrecipMm < 0) {
    throw new RangeError(
      'spring precipitation must be finite and non-negative',
    );
  }
  const fallApplied = application.applicationDay >= FALL_ANHYDROUS_EARLIEST_DAY;
  const baseLoss = fallApplied ? 0.25 : 0.08;
  const wetness = Math.min(1, springPrecipMm / 300);
  const inhibitorCredit = application.inhibitorUsed ? 0.1 : 0;
  return Math.max(
    0,
    Math.min(1, 1 - baseLoss * (0.5 + wetness) + inhibitorCredit),
  );
}

/** One day's observed precipitation, used to derive application-window rain. */
export interface DailyPrecipObservation {
  readonly day: number;
  readonly precipMm: number;
}

/**
 * Total precipitation in the `windowDays` days strictly before `day`.
 * Gives the settlement path a real rain source instead of a hardcoded zero.
 */
export function precipMmBeforeDay(
  history: readonly DailyPrecipObservation[],
  day: number,
  windowDays = 7,
): number {
  if (!Number.isFinite(day) || day < 1) {
    throw new RangeError('application day must be positive and finite');
  }
  if (!Number.isSafeInteger(windowDays) || windowDays < 0) {
    throw new RangeError('window days must be a non-negative safe integer');
  }
  let total = 0;
  for (const observation of history) {
    if (
      observation.day < day &&
      observation.day > day - windowDays - 1 &&
      Number.isFinite(observation.precipMm) &&
      observation.precipMm > 0
    ) {
      total += observation.precipMm;
    }
  }
  return Math.round(total * 1000) / 1000;
}

/** Wet-spring retention driven by observed spring rain rather than a constant. */
export function wetSpringRetentionFromHistory(
  application: NitrogenApplication,
  history: readonly DailyPrecipObservation[],
  windowDays = 90,
): number {
  return wetSpringRetention(
    application,
    precipMmBeforeDay(history, application.applicationDay, windowDays),
  );
}

/**
 * Urea incorporation outcome with rain derived from the field weather history.
 * An explicit `rainMmBeforeIncorporation` still wins when supplied.
 */
export function ureaIncorporationEfficacyFromHistory(input: {
  readonly form: NitrogenForm | string;
  readonly incorporationPlanned: boolean;
  readonly history: readonly DailyPrecipObservation[];
  readonly applicationDay: number;
  readonly rainMmBeforeIncorporation?: number;
  readonly windowDays?: number;
}): UreaIncorporationOutcome {
  const rain =
    input.rainMmBeforeIncorporation ??
    precipMmBeforeDay(
      input.history,
      input.applicationDay,
      input.windowDays ?? 7,
    );
  return ureaIncorporationEfficacy({
    form: input.form,
    incorporationPlanned: input.incorporationPlanned,
    rainMmBeforeIncorporation: rain,
  });
}

/** Nitrate-credit half-life decay for carryover nitrogen. */
export function nitrateCreditDecay(
  initialLbNPerAcre: number,
  daysElapsed: number,
  halfLifeDays = 60,
): number {
  if (!Number.isFinite(initialLbNPerAcre) || initialLbNPerAcre < 0) {
    throw new RangeError('initial nitrate must be finite and non-negative');
  }
  if (!Number.isFinite(daysElapsed) || daysElapsed < 0) {
    throw new RangeError('elapsed days must be finite and non-negative');
  }
  if (!Number.isFinite(halfLifeDays) || halfLifeDays <= 0) {
    throw new RangeError('half-life must be finite and positive');
  }
  return initialLbNPerAcre * 0.5 ** (daysElapsed / halfLifeDays);
}

export function carryoverNitrateCredit(
  applications: readonly {
    readonly id: string;
    readonly lbNPerAcre: number;
    readonly applicationDay: number;
  }[],
  currentDay: number,
): {
  readonly credits: readonly {
    readonly key: string;
    readonly lbNPerAcre: number;
  }[];
  readonly totalLbNPerAcre: number;
} {
  const seen = new Set<string>();
  const credits: { key: string; lbNPerAcre: number }[] = [];
  let total = 0;
  for (const application of applications) {
    const key = `nitrate-credit:${application.id}:${application.applicationDay}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lbNPerAcre = nitrateCreditDecay(
      application.lbNPerAcre,
      Math.max(0, currentDay - application.applicationDay),
    );
    credits.push({ key, lbNPerAcre });
    total += lbNPerAcre;
  }
  return {
    credits,
    totalLbNPerAcre: Math.round(total * 1000) / 1000,
  };
}

/** Side-dress rescue: recoverable yield fraction from a rescue pass. */
export function sideDressRescueFactor(
  deficiencySeverity: number,
  daysBeforeFlowering: number,
): number {
  if (
    !Number.isFinite(deficiencySeverity) ||
    deficiencySeverity < 0 ||
    deficiencySeverity > 1
  ) {
    throw new RangeError('deficiency severity must be between 0 and 1');
  }
  if (!Number.isFinite(daysBeforeFlowering) || daysBeforeFlowering < 0) {
    throw new RangeError(
      'days before flowering must be finite and non-negative',
    );
  }
  if (deficiencySeverity === 0) return 1;
  const timeliness = Math.max(0, 1 - daysBeforeFlowering / 45);
  return Math.max(0, 1 - deficiencySeverity * 0.5 * (1 - timeliness * 0.7));
}

/** Named deferred nutrient variant used across nutrient timing. */
export type DeferredNutrient = 'phosphorus' | 'potassium' | 'lime' | 'sulfur';

/** Explicit deferral marker for nutrients without calibrated rate tables. */
export function deferredNutrientGuidance(nutrient: DeferredNutrient): {
  readonly nutrient: DeferredNutrient;
  readonly recommendation: 'deferred';
  readonly reason: string;
} {
  return {
    nutrient,
    recommendation: 'deferred',
    reason:
      'No calibrated price-ratio rate table is modeled; soil-test values are reported without a rate prescription.',
  };
}

/** Split-N growth-stage tags carried on the fertilize effect seam. */
export type SplitNStage = 'pre_plant' | 'side_dress' | 'top_dress';

/** Validates a split-N stage tag from untrusted tool input. */
export function isSplitNStage(value: unknown): value is SplitNStage {
  return (
    value === 'pre_plant' || value === 'side_dress' || value === 'top_dress'
  );
}

/** Structured split nefficacy exchanged between nutrient timing callers. */
export interface SplitNEfficacy {
  /** Share of applied N that stays available after leaching/availability. */
  readonly efficacyFactor: number;
  readonly genuineSplit: boolean;
  readonly warnings: readonly string[];
}

/**
 * Split-N efficacy from staging, not a magic multiplier. All N up front in a
 * single pass leaches before peak demand (0.67); two applications jammed into
 * the same stage never count the second layer fully (0.75); two genuine
 * stages secure the full rate (1.0, ~1.5x the upfront outcome).
 */
export function splitNitrogenEfficacy(
  stages: readonly SplitNStage[],
): SplitNEfficacy {
  const normalized = stages.filter((stage) => isSplitNStage(stage));
  if (normalized.length === 0) {
    throw new RangeError('at least one nitrogen application stage is required');
  }
  if (normalized.length === 1) {
    return {
      efficacyFactor: 0.67,
      genuineSplit: false,
      warnings: ['single_pass_upfront:leaching_before_peak_demand'],
    };
  }
  const distinct = new Set(normalized);
  if (distinct.size < 2) {
    return {
      efficacyFactor: 0.75,
      genuineSplit: false,
      warnings: ['same_stage_split:second_layer_discounted'],
    };
  }
  return { efficacyFactor: 1, genuineSplit: true, warnings: [] };
}

/** Crop-stage cut-off after which top-dress N burns leaves for no gain. */
const TOP_DRESS_CUTOFF_BY_CROP: Readonly<Record<string, readonly string[]>> = {
  corn: ['flowering', 'grain_fill', 'mature'],
  corn_early: ['flowering', 'grain_fill', 'mature'],
  soybean: ['flowering', 'grain_fill', 'mature'],
  winter_wheat: ['flowering', 'grain_fill', 'mature'],
  barley: ['flowering', 'grain_fill', 'mature'],
  potato: ['flowering', 'grain_fill', 'mature'],
};

/** True when a top-dress pass lands past the crop-stage cut-off. */
export function isTopDressPastCutoff(
  cropId: string | undefined,
  growthStageAtApplication: string | undefined,
  cropStage: string | undefined,
): boolean {
  if (growthStageAtApplication !== 'top_dress') return false;
  if (cropId === undefined || cropStage === undefined) return false;
  const cutoff = TOP_DRESS_CUTOFF_BY_CROP[cropId] ?? [
    'flowering',
    'grain_fill',
    'mature',
  ];
  return cutoff.includes(cropStage);
}

/** Read-only nitrogen application windows shared by the booking gates and reads. */
export interface NitrogenApplicationWindows {
  readonly topDressCutoffStages: readonly string[];
  readonly topDressAllowed: boolean;
  readonly fallAnhydrousEarliestDay: number;
  readonly fallAnhydrousMaxSoilTempC: number;
}

/**
 * Discloses the top-dress cut-off stages and the fall anhydrous window so an
 * agent can time a pass before the booking gate refuses it.
 */
export function nitrogenApplicationWindows(input: {
  readonly cropId: string | undefined;
  readonly stage: string | undefined;
}): NitrogenApplicationWindows {
  const cutoff = TOP_DRESS_CUTOFF_BY_CROP[input.cropId ?? ''] ?? [
    'flowering',
    'grain_fill',
    'mature',
  ];
  return {
    topDressCutoffStages: [...cutoff],
    topDressAllowed: !(
      input.stage !== undefined && cutoff.includes(input.stage)
    ),
    fallAnhydrousEarliestDay: FALL_ANHYDROUS_EARLIEST_DAY,
    fallAnhydrousMaxSoilTempC: FALL_ANHYDROUS_MAX_SOIL_TEMP_C,
  };
}

/** Structured urea incorporation outcome exchanged between nutrient timing callers. */
export interface UreaIncorporationOutcome {
  readonly efficacyFactor: number;
  readonly warnings: readonly string[];
}

/**
 * Urea spread ahead of heavy rain without incorporation volatilises into the
 * ditch. Anhydrous/urea require incorporation timing where published.
 */
export function ureaIncorporationEfficacy(input: {
  readonly form: NitrogenForm | string;
  readonly incorporationPlanned: boolean;
  readonly rainMmBeforeIncorporation: number;
}): UreaIncorporationOutcome {
  if (
    !Number.isFinite(input.rainMmBeforeIncorporation) ||
    input.rainMmBeforeIncorporation < 0
  ) {
    throw new RangeError('rain before incorporation must be non-negative');
  }
  const needsIncorporation =
    input.form === 'urea' || input.form === 'anhydrous';
  if (!needsIncorporation || input.incorporationPlanned) {
    return { efficacyFactor: 1, warnings: [] };
  }
  if (input.rainMmBeforeIncorporation >= 15) {
    return {
      efficacyFactor: 0.55,
      warnings: ['urea_unincorporated_before_rain:volatilisation_loss'],
    };
  }
  return {
    efficacyFactor: 0.8,
    warnings: ['urea_surface_applied:incorporation_advised'],
  };
}

/** Which authority supplied a spreader-uniformity reading. */
export type SpreaderUniformitySource =
  | 'machine_condition'
  | 'caller_fallback'
  | 'default';

/** Structured spreader uniformity outcome exchanged between nutrient timing callers. */
export interface SpreaderUniformityOutcome {
  /** Actual delivered rate after uniformity loss (lb/ac). */
  readonly actualRateLbPerAcre: number;
  readonly uniformityFactor: number;
  /** Uniformity the outcome settled on. */
  readonly uniformityPct: number;
  /** Authority that supplied `uniformityPct`: persisted machine condition before a caller reading. */
  readonly uniformitySource: SpreaderUniformitySource;
  readonly warnings: readonly string[];
}

/**
 * Worn-spreader check: poor uniformity delivers less than the planned rate
 * and the record must carry the actual, metered rate — not the plan.
 * Persisted machine condition (worn spreader, stale calibration) is the
 * authority; a caller-supplied reading only fills a gap and is recorded as
 * the fallback source rather than overriding the condition.
 */
export function spreaderUniformityOutcome(input: {
  readonly plannedRateLbPerAcre: number;
  readonly uniformityPct?: number;
  readonly wornSpreader?: boolean;
  readonly calibrationDaysAgo?: number;
}): SpreaderUniformityOutcome {
  if (
    !Number.isFinite(input.plannedRateLbPerAcre) ||
    input.plannedRateLbPerAcre <= 0
  ) {
    throw new RangeError('planned rate must be finite and positive');
  }
  const conditionUniformity =
    input.wornSpreader === true
      ? 62
      : input.calibrationDaysAgo !== undefined
        ? input.calibrationDaysAgo > 180
          ? 78
          : 95
        : undefined;
  const uniformity = conditionUniformity ?? input.uniformityPct ?? 95;
  const uniformitySource: SpreaderUniformitySource =
    conditionUniformity !== undefined
      ? 'machine_condition'
      : input.uniformityPct !== undefined
        ? 'caller_fallback'
        : 'default';
  if (!Number.isFinite(uniformity) || uniformity < 0 || uniformity > 100) {
    throw new RangeError('uniformity must be within 0-100');
  }
  const uniformityFactor = Math.max(0.4, Math.min(1, uniformity / 100 + 0.05));
  const actualRateLbPerAcre =
    Math.round(input.plannedRateLbPerAcre * uniformityFactor * 1000) / 1000;
  const warnings =
    uniformity < 80
      ? ['worn_spreader:actual_rate_below_planned_record_actual']
      : [];
  return {
    actualRateLbPerAcre,
    uniformityFactor,
    uniformityPct: uniformity,
    uniformitySource,
    warnings,
  };
}

/** True when an engine-stamped fertilizer lot is past its shelf life. */
export function isFertilizerProductExpired(input: {
  readonly expiredStock?: boolean;
  readonly expiryDay?: number;
  readonly currentDay: number;
  readonly expiredOverride?: boolean;
}): { readonly expired: boolean; readonly blocked: boolean } {
  if (
    !Number.isInteger(input.currentDay) ||
    input.currentDay < 1 ||
    input.currentDay > 365
  ) {
    throw new RangeError('current day must be an integer within 1-365');
  }
  const expired =
    input.expiredStock === true ||
    (input.expiryDay !== undefined && input.currentDay > input.expiryDay);
  // An expired product that would be applied is a label violation, so the
  // waste-rule helper owns the blocked decision.
  return { expired, blocked: expiredProductApplied(expired, true) };
}

export function fertilizerLotExpiryDay(
  lots: readonly {
    readonly expiryDay?: number;
    readonly productExpiryDay?: number;
  }[],
): number | undefined {
  const days = lots.flatMap((lot) => {
    const day = lot.productExpiryDay ?? lot.expiryDay;
    return typeof day === 'number' &&
      Number.isFinite(day) &&
      day >= 1 &&
      day <= 365
      ? [day]
      : [];
  });
  return days.length === 0 ? undefined : Math.min(...days);
}

/** Shelf life (days from delivery) of a bagged dry fertilizer lot. */
export const FERTILIZER_SHELF_LIFE_DAYS = 240;

/**
 * Published cost (cents per treated acre) of the nitrogen stabiliser that
 * grants the wet-spring retention credit: the inhibitor is a bought input, not
 * a free caller boolean. Owner: nutrient timing; Sync: charged at booking.
 */
export const NITROGEN_INHIBITOR_CENTS_PER_ACRE = 1200;

/**
 * Day-of-year expiry stamped on a delivered fertilizer lot. Purpose: expiry is
 * a persisted clock fact (the booking gate reads `productExpiryDay`) instead
 * of a caller flag; a lot that would expire after the year end carries no
 * within-year expiry. Owner: nutrient timing; Sync: written once at delivery.
 */
export function fertilizerExpiryDayForDelivery(
  productId: string,
  deliveredDay: number,
): number | undefined {
  if (!productId.startsWith('fertilizer-')) return undefined;
  if (!Number.isFinite(deliveredDay) || deliveredDay < 1) {
    throw new RangeError('delivery day must be positive and finite');
  }
  const expiryDay = Math.floor(deliveredDay) + FERTILIZER_SHELF_LIFE_DAYS;
  return expiryDay <= 365 ? expiryDay : undefined;
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]
export const FERTILIZER_MAX_RATE_LB_PER_ACRE = {
  'fertilizer-n': {
    default: 250,
    corn: 250,
    corn_early: 250,
    soybean: 250,
    oats: 250,
    barley: 250,
    winter_wheat: 250,
    sorghum: 250,
    potato: 250,
    sugar_beet: 250,
  },
  'fertilizer-p2o5': {
    default: 300,
    corn: 300,
    corn_early: 300,
    soybean: 300,
    oats: 300,
    barley: 300,
    winter_wheat: 300,
  },
  'fertilizer-k2o': {
    default: 300,
    corn: 300,
    corn_early: 300,
    soybean: 300,
    oats: 300,
    barley: 300,
    winter_wheat: 300,
  },
} as const;

export function fertilizerMaxRateLbPerAcre(
  productId: string,
  cropId?: string,
): number | undefined {
  const product =
    FERTILIZER_MAX_RATE_LB_PER_ACRE[
      productId as keyof typeof FERTILIZER_MAX_RATE_LB_PER_ACRE
    ];
  if (product === undefined) return undefined;
  if (cropId === undefined) return product.default;
  return (product as Record<string, number>)[cropId] ?? product.default;
}

/**
 * Number of maximum-rate passes a P/K product may total in one crop year.
 * Purpose: publish the seasonal ceiling an over-application refusal reads;
 * Owner: nutrient timing; Sync: enforced in createFertilizerWorkOrder and
 * published by get_nutrient_status.
 */
export const FERTILIZER_SEASONAL_MAX_PASSES = 2;

/**
 * Season cumulative P/K ceiling (lb/ac) for one field and product. Returns
 * undefined for products without a P/K seasonal cap (nitrogen is staged).
 */
export function fertilizerSeasonalMaxLbPerAcre(
  productId: string,
  cropId?: string,
): number | undefined {
  if (productId !== 'fertilizer-p2o5' && productId !== 'fertilizer-k2o') {
    return undefined;
  }
  const perPass = fertilizerMaxRateLbPerAcre(productId, cropId);
  return perPass === undefined
    ? undefined
    : perPass * FERTILIZER_SEASONAL_MAX_PASSES;
}

/**
 * Crop stages after which a P/K application is out of the agronomic window:
 * P/K needs to reach the root zone before grain fill, so flowering onward is
 * refused. Fall and pre-plant passes stay open.
 */
const PK_APPLICATION_CLOSED_STAGES: readonly string[] = [
  'flowering',
  'grain_fill',
  'mature',
];

/** True when a P/K pass is proposed after the crop's application window closed. */
export function isPkPastApplicationWindow(
  productId: string,
  stage: string | undefined,
): boolean {
  if (productId !== 'fertilizer-p2o5' && productId !== 'fertilizer-k2o') {
    return false;
  }
  return stage !== undefined && PK_APPLICATION_CLOSED_STAGES.includes(stage);
}

/** Structured mixing pad spill outcome exchanged between nutrient timing callers. */
export interface MixingPadSpillOutcome {
  readonly cleanupCostCents: number;
  readonly contained: boolean;
  readonly warnings: readonly string[];
}

/**
 * Mixing/loading-pad spill path for fertilizer: an uncontained spill washes
 * toward the wellhead and costs a cleanup instead of disappearing.
 */
export function mixingPadSpillOutcome(input: {
  readonly spillKg: number;
  readonly contained: boolean;
  readonly nearWellhead?: boolean;
}): MixingPadSpillOutcome {
  if (!Number.isFinite(input.spillKg) || input.spillKg < 0) {
    throw new RangeError('spill amount must be finite and non-negative');
  }
  if (input.spillKg <= 0 || input.contained) {
    return { cleanupCostCents: 0, contained: true, warnings: [] };
  }
  const base = 5_000 + Math.round(input.spillKg * 120);
  const cleanupCostCents = input.nearWellhead === true ? base * 2 : base;
  return {
    cleanupCostCents,
    contained: false,
    warnings: ['mixing_pad_spill:cleanup_required_do_not_wash_to_wellhead'],
  };
}

/** Upper bound on retained mixing-pad spill records. */
export const MAX_MIXING_PAD_SPILL_RECORDS = 24;

/** One persisted mixing-pad spill with its containment state. */
export interface MixingPadSpillRecord {
  readonly id: string;
  readonly fieldId?: string | undefined;
  readonly spillKg: number;
  readonly contained: boolean;
  readonly cleanupCostCents: number;
  readonly reportable: boolean;
  readonly nearWellhead: boolean;
  readonly yearIndex: number;
  readonly day: number;
  readonly containedYearIndex?: number | undefined;
  readonly containedDay?: number | undefined;
}

/** Augmentation: mixing-pad spills are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly mixingPadSpills?: readonly MixingPadSpillRecord[];
    /** Monotonic id high-water mark so retention eviction cannot reuse an id. */
    readonly mixingPadSpillHighWater?: number;
  }
}

/** Returns the retained mixing-pad spill records, or an empty list. */
export function mixingPadSpillsFor(
  state: FarmState,
): readonly MixingPadSpillRecord[] {
  return state.extendedSystems?.mixingPadSpills ?? [];
}

/**
 * Deterministic mixing-pad spill record id: one id per field (or pad), day
 * and sequence slot. Single helper shared by the record and containment
 * writers so both resolve the same persisted release.
 */
export function mixingPadSpillRecordId(
  clock: SimClock,
  fieldId: string | undefined,
  slot: number,
): string {
  return `MIXSPILL-${clock.yearIndex}-${clock.day}-${fieldId ?? 'pad'}-${slot}`;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover]]
/**
 * Records a mixing-pad spill as a persisted release with containment state.
 * A replay of the same field/day/amount returns the state unchanged so the
 * cleanup posts once; `mixingPadSpillOutcome` remains the cost authority.
 */
export function recordMixingPadSpill(
  state: FarmState,
  input: {
    readonly spillKg: number;
    readonly contained: boolean;
    readonly fieldId?: string;
    readonly nearWellhead?: boolean;
  },
  clock: SimClock,
): FarmState {
  const outcome = mixingPadSpillOutcome({
    spillKg: input.spillKg,
    contained: input.contained,
    ...(input.nearWellhead === undefined
      ? {}
      : { nearWellhead: input.nearWellhead }),
  });
  const spills = [...mixingPadSpillsFor(state)];
  // Idempotency: the same uncontained release (field/day/amount) recorded
  // twice settles once; containment of the first record is the only follow-up.
  const duplicate = spills.find(
    (candidate) =>
      !candidate.contained &&
      (candidate.fieldId ?? undefined) === (input.fieldId ?? undefined) &&
      candidate.yearIndex === clock.yearIndex &&
      candidate.day === clock.day &&
      candidate.spillKg === input.spillKg,
  );
  if (duplicate !== undefined) return state;
  // Slots come from a monotonic high-water mark, not the retained array
  // length: once the bounded history is full, `length + 1` would mint the same
  // id for two releases on the same field/day.
  const retainedHighWater = spills.reduce((max, spill) => {
    const suffix = Number.parseInt(
      spill.id.slice(spill.id.lastIndexOf('-') + 1),
      10,
    );
    return Number.isSafeInteger(suffix) ? Math.max(max, suffix) : max;
  }, 0);
  const slot =
    Math.max(
      state.extendedSystems?.mixingPadSpillHighWater ?? 0,
      retainedHighWater,
    ) + 1;
  const record: MixingPadSpillRecord = {
    id: mixingPadSpillRecordId(clock, input.fieldId, slot),
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
    spillKg: input.spillKg,
    contained: outcome.contained,
    cleanupCostCents: outcome.cleanupCostCents,
    reportable: outcome.cleanupCostCents > 0,
    nearWellhead: input.nearWellhead === true,
    yearIndex: clock.yearIndex,
    day: clock.day,
  };
  const recorded: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      mixingPadSpills: [...spills, record].slice(-MAX_MIXING_PAD_SPILL_RECORDS),
      mixingPadSpillHighWater: slot,
    },
  };
  if (outcome.cleanupCostCents <= 0) return recorded;
  const ledger = postLedgerEntry(
    recorded.ledger,
    clock,
    `Mixing-pad spill cleanup: ${record.id}`,
    [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: outcome.cleanupCostCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: outcome.cleanupCostCents,
      },
    ],
  );
  return {
    ...recorded,
    ledger,
    finance: {
      ...recorded.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Marks a mixing-pad spill contained. Missing or already-contained records
 * leave the state unchanged so containment settles once per release.
 */
export function containMixingPadSpill(
  state: FarmState,
  spillId: string,
  clock: SimClock,
): FarmState {
  const spills = mixingPadSpillsFor(state);
  const spill = spills.find((candidate) => candidate.id === spillId);
  if (spill === undefined || spill.contained) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      mixingPadSpills: spills.map((candidate) =>
        candidate.id === spillId
          ? {
              ...candidate,
              contained: true,
              containedYearIndex: clock.yearIndex,
              containedDay: clock.day,
            }
          : candidate,
      ),
    },
  };
}

/**
 * True when every recorded mixing-pad spill for a field (or the shared pad)
 * is contained. A field with no release on record reads clean, so runs that
 * never spill are unchanged.
 */
export function mixingPadSpillContained(
  state: FarmState,
  fieldId?: string,
): boolean {
  const spills = mixingPadSpillsFor(state).filter(
    (spill) => (spill.fieldId ?? undefined) === (fieldId ?? undefined),
  );
  return spills.length === 0 || spills.every((spill) => spill.contained);
}

/** Rejects applications with impossible rates, days, or temperatures. */
function assertApplication(application: NitrogenApplication): void {
  if (
    !Number.isFinite(application.rateLbNPerAcre) ||
    application.rateLbNPerAcre <= 0
  ) {
    throw new RangeError('nitrogen rate must be finite and positive');
  }
  if (
    !Number.isInteger(application.applicationDay) ||
    application.applicationDay < 1 ||
    application.applicationDay > 365
  ) {
    throw new RangeError('application day must be an integer within 1-365');
  }
  if (!Number.isFinite(application.soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
}
