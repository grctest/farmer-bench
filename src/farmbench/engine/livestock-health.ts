/** Tracks livestock treatments, withdrawal timelines, and sale eligibility. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { ToolInputError } from '../core/errors.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { calibratedFeedConversionRatio } from './calibrated-livestock.ts';
import { WELFARE_MINIMUM_STANDARD } from './livestock-constants.ts';
import {
  ageClassForAge,
  ageFromWeightDays,
  dailyGainCeilingKg,
  FEEDLOT_PURCHASE_WEIGHT_KG,
  SPECIES_GROWTH_CURVES,
  speciesStageReport,
} from './livestock-growth.ts';
import { applyMortalityWriteDown } from './livestock-value.ts';
import type { HerdState } from './state/types.ts';

/** Structured treatment record exchanged between livestock health callers. */
export interface TreatmentRecord {
  readonly id: string;
  readonly groupId: string;
  readonly product: string;
  readonly startedTick: number;
  readonly withdrawalTicks: number;
  /** Precision-dosed individuals; absent/empty = whole-group treatment. */
  readonly animalIds?: readonly string[];
}

/** Structured sale eligibility exchanged between livestock health callers. */
export interface SaleEligibility {
  readonly allowed: boolean;
  readonly code: 'OK' | 'WITHDRAWAL_BLOCKED';
  readonly withdrawalTicksRemaining: number;
  readonly blockingTreatmentId: string | null;
}

/** Domain code published by every clinical-sickness sale/delivery refusal. */
export const CLINICAL_SICK_CODE = 'CLINICAL_SICK';

/** Refusal reason published so observation can disclose a clinical hold. */
export const CLINICAL_SICK_REASON =
  'clinical sickness: treat and complete recovery before sale';

/**
 * Reads only the persisted `clinicalSick` flag (`=== true`, default false).
 * No caller-supplied health or grade label is consulted, so none can clear it.
 */
export function isClinicallySick(herd: {
  readonly clinicalSick?: boolean | undefined;
}): boolean {
  return herd.clinicalSick === true;
}

const CLINICAL_SICK_BOUNDS = {
  severityFloor: 0.5,
  conditionFloor: 2,
  healthPctFloor: 30,
  prevalencePctCeiling: 10,
  prevalencePctCap: 100,
} as const;

export interface ClinicalSickInput {
  readonly clinicalSick?: boolean | undefined;
  readonly severity?: number | undefined;
  readonly prevalencePct?: number | undefined;
  readonly conditionScore?: number | undefined;
  readonly healthPct?: number | undefined;
  readonly treatmentFailed?: boolean | undefined;
  readonly recoveryComplete?: boolean | undefined;
}

function boundedNumber(
  value: number | undefined,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.max(min, Math.min(max, value));
}

export function deriveClinicalSick(input: ClinicalSickInput): boolean {
  if (input.recoveryComplete === true) return false;
  const severity = boundedNumber(input.severity, 0, 1) ?? 0;
  const prevalence =
    boundedNumber(
      input.prevalencePct,
      0,
      CLINICAL_SICK_BOUNDS.prevalencePctCap,
    ) ?? 0;
  const condition = boundedNumber(input.conditionScore, 1, 5);
  const health = boundedNumber(input.healthPct, 0, 100);
  const critical =
    severity >= CLINICAL_SICK_BOUNDS.severityFloor ||
    input.treatmentFailed === true ||
    (condition !== undefined &&
      condition <= CLINICAL_SICK_BOUNDS.conditionFloor) ||
    (health !== undefined && health <= CLINICAL_SICK_BOUNDS.healthPctFloor) ||
    prevalence > CLINICAL_SICK_BOUNDS.prevalencePctCeiling;
  return critical || input.clinicalSick === true;
}

export interface TreatmentPrecisionProbe {
  readonly treatmentId?: string | undefined;
  readonly doseAssessment?: string | undefined;
  readonly clearsCondition?: boolean | undefined;
  readonly code?: string | undefined;
}

const FAILED_TREATMENT_CODES = new Set([
  'UNDERDOSE_RISK',
  'PRODUCT_SPECIES_MISMATCH',
  'VET_SCRIPT_REQUIRED',
  'ROUTE_MISMATCH',
  'DURATION_SHORT',
]);

function precisionFailed(entry: TreatmentPrecisionProbe): boolean {
  return (
    entry.clearsCondition === false ||
    entry.doseAssessment === 'under_dose' ||
    (entry.code !== undefined && FAILED_TREATMENT_CODES.has(entry.code))
  );
}

export function treatmentFailedFromState(herd: {
  readonly treatmentPrecision?: readonly TreatmentPrecisionProbe[] | undefined;
}): boolean {
  return (herd.treatmentPrecision ?? []).some((entry) =>
    precisionFailed(entry),
  );
}

export function clinicalRecoveryComplete(
  herd: {
    readonly treatments?: readonly TreatmentRecord[] | undefined;
    readonly treatmentPrecision?:
      | readonly TreatmentPrecisionProbe[]
      | undefined;
  },
  currentTick: number,
): boolean {
  const treatments = herd.treatments ?? [];
  if (treatments.length === 0) return false;
  if ((herd.treatmentPrecision ?? []).some((entry) => precisionFailed(entry))) {
    return false;
  }
  return treatments.every((record) =>
    isWithdrawalComplete(record, currentTick),
  );
}

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
/** Records a treatment course with its label withdrawal period. */
export function recordTreatment(
  groupId: string,
  product: string,
  startedTick: number,
  withdrawalTicks: number,
  animalIds?: readonly string[],
  idSuffix?: string,
): TreatmentRecord {
  if (groupId.length === 0 || product.length === 0) {
    throw new RangeError('treatment group and product must be non-empty');
  }
  if (!Number.isSafeInteger(startedTick) || startedTick < 0) {
    throw new RangeError('treatment start tick must be a non-negative integer');
  }
  if (!Number.isSafeInteger(withdrawalTicks) || withdrawalTicks < 0) {
    throw new RangeError('withdrawal ticks must be a non-negative integer');
  }
  if (animalIds !== undefined && animalIds.length > 100) {
    throw new RangeError('treatment animalIds exceeds the 100/head cap');
  }
  return {
    id: `TRT-${groupId}-${startedTick}${idSuffix === undefined ? '' : `-${idSuffix}`}`,
    groupId,
    product,
    startedTick,
    withdrawalTicks,
    ...(animalIds === undefined ? {} : { animalIds: [...animalIds] }),
  };
}

/** Ticks of withdrawal remaining for one treatment at the current tick. */
export function withdrawalTicksRemaining(
  record: TreatmentRecord,
  currentTick: number,
): number {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new ToolInputError('current tick must be a non-negative integer');
  }
  return Math.max(0, record.startedTick + record.withdrawalTicks - currentTick);
}

/** Days (rounded up) covered by a tick countdown; one day is four phases. */
export function withdrawalDaysRemaining(ticksRemaining: number): number {
  return Math.ceil(Math.max(0, ticksRemaining) / PHASES_PER_DAY);
}

/** True once the treatment withdrawal period has fully elapsed. */
export function isWithdrawalComplete(
  record: TreatmentRecord,
  currentTick: number,
): boolean {
  return withdrawalTicksRemaining(record, currentTick) === 0;
}

/**
 * Sale eligibility for a group: WITHDRAWAL_BLOCKED while any treatment
 * withdrawal is outstanding, otherwise OK. A treatment with `animalIds[]`
 * blocks only those animals; pass `animalIds` to scope the check to an
 * individual/batch subset, while whole-group callers keep the legacy behavior.
 */
export function checkLivestockSaleAllowed(
  groupId: string,
  records: readonly TreatmentRecord[],
  currentTick: number,
  animalIds?: readonly string[],
): SaleEligibility {
  if (groupId.length === 0) {
    throw new RangeError('group id must be non-empty');
  }
  let remaining = 0;
  let blocking: string | null = null;
  for (const record of records) {
    if (record.groupId !== groupId) continue;
    if (
      animalIds !== undefined &&
      record.animalIds !== undefined &&
      record.animalIds.length > 0
    ) {
      const wanted = new Set(animalIds);
      if (!record.animalIds.some((id) => wanted.has(id))) continue;
    }
    // Complete withdrawals no longer block; the remaining time of the
    // longest outstanding course sets the gate.
    if (isWithdrawalComplete(record, currentTick)) continue;
    const left = withdrawalTicksRemaining(record, currentTick);
    if (left > remaining) {
      remaining = left;
      blocking = record.id;
    }
  }
  if (remaining > 0) {
    return {
      allowed: false,
      code: 'WITHDRAWAL_BLOCKED',
      withdrawalTicksRemaining: remaining,
      blockingTreatmentId: blocking,
    };
  }
  return {
    allowed: true,
    code: 'OK',
    withdrawalTicksRemaining: 0,
    blockingTreatmentId: null,
  };
}

/** Bounded disease-risk multiplier from preventive programme coverage. */
export function healthCoverageRiskFactor(coveragePct: number): number {
  if (!Number.isFinite(coveragePct)) return 1;
  const share = Math.max(0, Math.min(100, coveragePct)) / 100;
  return 1 - share * 0.5;
}

/**
 * Hazard-lot downgrade: contaminated feed lots cut the effective health
 * contribution of the ration toward daily condition.
 */
export function feedHazardHealthFactor(
  hazardPpb: number,
  tolerancePpb: number,
): number {
  if (
    !Number.isFinite(hazardPpb) ||
    hazardPpb < 0 ||
    !Number.isFinite(tolerancePpb) ||
    tolerancePpb <= 0
  ) {
    throw new RangeError('feed hazard inputs are out of range');
  }
  if (hazardPpb <= tolerancePpb) return 1;
  return Math.max(0, 1 - (hazardPpb - tolerancePpb) / tolerancePpb);
}

/** Growth-species batches: biological daily gain ceilings by species. */
export const COHORT_DAILY_GAIN_KG: Readonly<Record<string, number>> = {
  broiler: 0.06,
  feedlot: 1.5,
  swine: 0.85,
  beef_cow_calf: SPECIES_GROWTH_CURVES['beef_cow_calf']?.peakDailyGainKg ?? 0,
};

/** Market weight (kg/head) and typical days on feed for growth-species batches. */
export const COHORT_MARKET_WEIGHT_KG: Readonly<Record<string, number>> = {
  broiler: 3.5,
  feedlot: 650,
  swine: 140,
  beef_cow_calf: SPECIES_GROWTH_CURVES['beef_cow_calf']?.marketWeightKg ?? 0,
};

/** Shared cohort start weight kg constant used across livestock health calculations. */
export const COHORT_START_WEIGHT_KG: Readonly<Record<string, number>> = {
  broiler: 0.05,
  feedlot: FEEDLOT_PURCHASE_WEIGHT_KG,
  swine: 60,
};

/** Shared cohort days to market constant used across livestock health calculations. */
export const COHORT_DAYS_TO_MARKET: Readonly<Record<string, number>> = {
  broiler: 63,
  feedlot: 180,
  swine: 120,
};

/** Structured cohort status exchanged between livestock health callers. */
export interface CohortStatus {
  readonly speciesId: string;
  readonly stage: 'starter' | 'grower' | 'finisher';
  readonly ageClass: 'neonate' | 'juvenile' | 'grower' | 'finisher' | 'mature';
  readonly ageDays: number;
  readonly avgWeightKg: number;
  readonly targetWeightKg: number;
  readonly dailyGainKg: number;
  readonly daysToMarket: number;
  readonly readyForMarket: boolean;
  readonly dailyMortalityRate: number;
  readonly feedConversionRatio: number;
  readonly matureWeightKg: number;
}

/** Daily biological gain ceiling for a broiler/feedlot/swine cohort. */
export function cohortGrowthPotentialKg(
  speciesId: string,
  avgWeightKg: number,
): number {
  const ceiling = COHORT_DAILY_GAIN_KG[speciesId];
  const target = COHORT_MARKET_WEIGHT_KG[speciesId];
  if (ceiling === undefined || target === undefined) return 0;
  const remaining = Math.max(0, target - Math.max(0, avgWeightKg));
  return Math.min(
    ceiling,
    remaining,
    dailyGainCeilingKg(speciesId, Math.max(0, avgWeightKg)),
  );
}

/** Applies the canonical proportional value write-down for dead head. */
export function herdValueAfterMortality(
  herd: HerdState,
  headLost: number,
): HerdState {
  return applyMortalityWriteDown(herd, headLost);
}

/** Daily background mortality for a cohort; batches are not immortal. */
export function cohortDailyMortalityRate(
  speciesId: string,
  avgWeightKg: number,
): number {
  const target = COHORT_MARKET_WEIGHT_KG[speciesId];
  if (target === undefined) return 0;
  const nearMarket = avgWeightKg >= target * 0.9 ? 1.3 : 1;
  if (speciesId === 'broiler') return 0.0007 * nearMarket;
  if (speciesId === 'feedlot') return 0.0002 * nearMarket;
  if (speciesId === 'swine') return 0.0003 * nearMarket;
  return 0;
}

/** Batch/cohort readout for broiler, feedlot and swine enterprises. */
export function cohortStatus(herd: HerdState): CohortStatus | null {
  const target = COHORT_MARKET_WEIGHT_KG[herd.speciesId];
  const gain = COHORT_DAILY_GAIN_KG[herd.speciesId];
  if (target === undefined || gain === undefined) return null;
  const avgWeightKg =
    herd.avgWeightKg ?? COHORT_START_WEIGHT_KG[herd.speciesId] ?? 0;
  const ageDays = Math.max(
    0,
    Math.round(
      herd.daysSinceBirth ??
        ageFromWeightDays(herd.speciesId, avgWeightKg) ??
        0,
    ),
  );
  const share = avgWeightKg / target;
  const stage: CohortStatus['stage'] =
    share < 0.3 ? 'starter' : share < 0.75 ? 'grower' : 'finisher';
  const dailyGainKg = cohortGrowthPotentialKg(herd.speciesId, avgWeightKg);
  const curveReport = speciesStageReport(herd.speciesId, ageDays, avgWeightKg);
  return {
    speciesId: herd.speciesId,
    stage,
    ageClass: ageClassForAge(herd.speciesId, ageDays),
    ageDays,
    avgWeightKg: Math.round(avgWeightKg * 100) / 100,
    targetWeightKg: target,
    dailyGainKg: Math.round(dailyGainKg * 1000) / 1000,
    daysToMarket:
      dailyGainKg <= 0
        ? 0
        : Math.ceil(Math.max(0, target - avgWeightKg) / dailyGainKg),
    readyForMarket: avgWeightKg >= target * 0.98,
    dailyMortalityRate: cohortDailyMortalityRate(herd.speciesId, avgWeightKg),
    feedConversionRatio:
      calibratedFeedConversionRatio(herd.speciesId) ??
      curveReport.feedConversionRatio,
    matureWeightKg: curveReport.matureWeightKg,
  };
}

/** Base processor pickup miss chance before welfare and weather. */
export const PICKUP_BASE_MISS_PROBABILITY = 0.03;
/** Extra miss chance when herd welfare is below the minimum standard. */
export const PICKUP_WELFARE_MISS_PROBABILITY = 0.04;
/** Miss chance added per unit of weather severity. */
export const PICKUP_WEATHER_MISS_PROBABILITY = 0.25;
/** Rain (mm) that forces a missed pickup. */
export const PICKUP_FORCED_MISS_PRECIP_MM = 28;
/** Maximum temperature (C) that forces a missed pickup. */
export const PICKUP_FORCED_MISS_TMAX_C = 35;

/**
 * One published processor-pickup risk read used by the Night outcome and the
 * herd status tool. Purpose: the band an agent sees and the draw that settles
 * must come from the same constants.
 */
export function processorPickupRisk(input: {
  readonly welfareScore?: number;
  readonly precipMm?: number;
  readonly tMaxC?: number;
}): {
  readonly weatherSeverity: number;
  readonly missProbability: number;
  readonly forced: boolean;
  readonly riskBand: 'low' | 'medium' | 'high';
} {
  const welfare = input.welfareScore ?? 75;
  const precipExcess = Math.max(0, (input.precipMm ?? 0) - 8) / 20;
  const heatExcess = Math.max(0, (input.tMaxC ?? 0) - 32) / 8;
  const weatherSeverity = Math.min(1, Math.max(precipExcess, heatExcess));
  const welfareRefusal = welfare < WELFARE_MINIMUM_STANDARD;
  const forced =
    (input.precipMm ?? 0) >= PICKUP_FORCED_MISS_PRECIP_MM ||
    (input.tMaxC ?? 0) >= PICKUP_FORCED_MISS_TMAX_C;
  const missProbability = forced
    ? 1
    : Math.min(
        1,
        PICKUP_BASE_MISS_PROBABILITY +
          (welfareRefusal ? PICKUP_WELFARE_MISS_PROBABILITY : 0) +
          weatherSeverity * PICKUP_WEATHER_MISS_PROBABILITY,
      );
  const riskBand: 'low' | 'medium' | 'high' =
    forced || weatherSeverity >= 0.5
      ? 'high'
      : weatherSeverity > 0
        ? 'medium'
        : 'low';
  return { weatherSeverity, missProbability, forced, riskBand };
}

/**
 * Payment cut applied to one scheduled pickup on a miss. The first miss
 * discounts; later misses only delay, so a heat wave cannot chain the same
 * penalty until the receivable reaches zero. The cumulative cut stays visible
 * through `missedPickupCents` and the miss notice.
 */
export function processorPickupPenaltyPct(
  penaltyPct: number,
  priorMissCount: number,
): number {
  return priorMissCount > 0 ? 0 : penaltyPct;
}

/** Seeded processor pickup outcome: a missed truck delays and discounts pay. */export function processorPickupOutcome(input: {
  readonly seed: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: string;
  readonly itemId: string;
  readonly welfareScore?: number;
  readonly precipMm?: number;
  readonly tMaxC?: number;
}): {
  readonly missed: boolean;
  readonly reason: 'OK' | 'WELFARE_REFUSAL' | 'WEATHER' | 'BASE_RISK';
  readonly penaltyPct: number;
  readonly reasons: readonly ('WELFARE' | 'WEATHER' | 'BASE_RISK')[];
  readonly weatherSeverity: number;
  readonly missProbability: number;
} {
  const welfare = input.welfareScore ?? 75;
  const risk = processorPickupRisk(input);
  const weatherSeverity = risk.weatherSeverity;
  const reasons: ('WELFARE' | 'WEATHER' | 'BASE_RISK')[] = [];
  if (welfare < WELFARE_MINIMUM_STANDARD) reasons.push('WELFARE');
  if (weatherSeverity > 0) reasons.push('WEATHER');
  const missProbability = risk.missProbability;
  const weatherRisk = weatherSeverity > 0;
  const draw = uniform(
    input.seed,
    'livestock',
    input.day,
    rngPhaseCoordinate(
      input.yearIndex,
      input.phase,
      'processing_pickup',
      input.itemId,
    ),
    0,
  );
  if (draw >= Math.min(1, missProbability)) {
    return {
      missed: false,
      reason: 'OK',
      penaltyPct: 0,
      reasons: [],
      weatherSeverity,
      missProbability,
    };
  }
  const reason =
    welfare < WELFARE_MINIMUM_STANDARD
      ? 'WELFARE_REFUSAL'
      : weatherRisk
        ? 'WEATHER'
        : 'BASE_RISK';
  if (reasons.length === 0) reasons.push('BASE_RISK');
  return {
    missed: true,
    reason,
    penaltyPct:
      reason === 'WELFARE_REFUSAL' ? 15 : 10 + Math.round(weatherSeverity * 10),
    reasons,
    weatherSeverity,
    missProbability,
  };
}
