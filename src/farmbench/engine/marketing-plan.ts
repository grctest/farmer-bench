/** Models the agent's marketing-plan record and its coherence grade. */

import type { SimClock } from './clock.ts';
import type {
  ForecastSubmission,
  ForecastVariable,
  InfoDate,
  MarketingPlanCrop,
  MarketingPlanRecord,
} from './info-state.ts';
import type { FarmState } from './state/types.ts';
import { dailyWeather } from './weather.ts';

/** Maximum crops retained in one marketing plan. */
export const MARKETING_PLAN_MAX_CROPS = 15;

/** Maximum notes characters retained with a marketing plan. */
export const MARKETING_PLAN_NOTES_LIMIT = 1_000;

/** Maximum submitted forecasts retained for calibration. */
export const FORECAST_SUBMISSION_LIMIT = 500;

/** Validates and normalizes a marketing-plan crop allocation. */
export function normalizeMarketingPlanCrop(
  input: MarketingPlanCrop,
): MarketingPlanCrop {
  if (input.cropId.length === 0) {
    throw new RangeError('marketing-plan crop id must not be empty');
  }
  for (const [name, value] of [
    ['plannedAcres', input.plannedAcres],
    ['plannedSalePct', input.plannedSalePct],
    ['contractSharePct', input.contractSharePct],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`marketing-plan ${name} must be non-negative`);
    }
  }
  if (input.plannedAcres <= 0) {
    throw new RangeError('marketing-plan planned acres must be positive');
  }
  if (input.plannedSalePct > 100 || input.contractSharePct > 100) {
    throw new RangeError('marketing-plan percentages must not exceed 100');
  }
  if (
    input.targetPriceCentsPerUnit !== undefined &&
    (!Number.isFinite(input.targetPriceCentsPerUnit) ||
      input.targetPriceCentsPerUnit <= 0)
  ) {
    throw new RangeError(
      'marketing-plan target price must be finite and positive',
    );
  }
  return {
    cropId: input.cropId,
    plannedAcres: input.plannedAcres,
    plannedSalePct: input.plannedSalePct,
    contractSharePct: input.contractSharePct,
    ...(input.targetPriceCentsPerUnit === undefined
      ? {}
      : { targetPriceCentsPerUnit: input.targetPriceCentsPerUnit }),
  };
}

// @lat: [[marketing-channels#Marketing channels#Marketing plans]]
/** Builds a validated marketing plan with a monotonic revision number. */
export function createMarketingPlanRecord(input: {
  readonly clock: SimClock;
  readonly strategy: MarketingPlanRecord['strategy'];
  readonly crops: readonly MarketingPlanCrop[];
  readonly notes?: string;
  readonly previous?: MarketingPlanRecord | null;
}): MarketingPlanRecord {
  if (input.crops.length === 0) {
    throw new RangeError('marketing plan needs at least one crop');
  }
  if (input.crops.length > MARKETING_PLAN_MAX_CROPS) {
    throw new RangeError(
      `marketing plan exceeds ${MARKETING_PLAN_MAX_CROPS} crops`,
    );
  }
  if (!['spot', 'forward', 'hta', 'basis', 'mixed'].includes(input.strategy)) {
    throw new RangeError('marketing-plan strategy is unsupported');
  }
  const notes = input.notes?.slice(0, MARKETING_PLAN_NOTES_LIMIT);
  const crops = input.crops.map(normalizeMarketingPlanCrop);
  const cropIds = new Set<string>();
  for (const crop of crops) {
    if (cropIds.has(crop.cropId)) {
      throw new RangeError(`marketing plan repeats crop ${crop.cropId}`);
    }
    cropIds.add(crop.cropId);
  }
  return {
    revision: (input.previous?.revision ?? 0) + 1,
    recordedAt: { yearIndex: input.clock.yearIndex, day: input.clock.day },
    strategy: input.strategy,
    crops,
    ...(notes === undefined || notes.length === 0 ? {} : { notes }),
  };
}

/** One crop's plan-versus-reality diagnostic. */
export interface MarketingPlanCropScore {
  readonly cropId: string;
  readonly plannedAcres: number;
  readonly plantedAcres: number;
  readonly acreageMatchPct: number;
  readonly plannedSalePct: number;
  readonly contractSharePct: number;
  readonly hasPlantedCrop: boolean;
}

/** Coherence report the agent and grader can inspect. */
export interface MarketingPlanEvaluation {
  readonly revision: number;
  readonly recordedAt: InfoDate;
  readonly strategy: MarketingPlanRecord['strategy'];
  readonly coherenceScore: number;
  readonly grade: 'coherent' | 'partial' | 'stale' | 'contradictory';
  readonly crops: readonly MarketingPlanCropScore[];
  readonly summary: string;
}

/** Grades a plan against planted crop acres and the recorded strategy. */
export function evaluateMarketingPlan(
  state: FarmState,
  plan: MarketingPlanRecord | null | undefined,
): MarketingPlanEvaluation | null {
  if (plan === null || plan === undefined) return null;
  const plantedByCrop = new Map<string, number>();
  for (const field of state.fields) {
    const cropId = field.cropStand?.cropId;
    if (cropId === undefined) continue;
    plantedByCrop.set(cropId, (plantedByCrop.get(cropId) ?? 0) + field.acres);
  }
  const crops = plan.crops.map((crop) => {
    const plantedAcres = plantedByCrop.get(crop.cropId) ?? 0;
    const denominator = Math.max(crop.plannedAcres, plantedAcres, 1);
    const acreageMatchPct = Math.round(
      Math.max(
        0,
        1 - Math.abs(crop.plannedAcres - plantedAcres) / denominator,
      ) * 100,
    );
    return {
      cropId: crop.cropId,
      plannedAcres: crop.plannedAcres,
      plantedAcres,
      acreageMatchPct,
      plannedSalePct: crop.plannedSalePct,
      contractSharePct: crop.contractSharePct,
      hasPlantedCrop: plantedAcres > 0,
    };
  });
  const averageAcreageMatch =
    crops.reduce((total, crop) => total + crop.acreageMatchPct, 0) /
    crops.length;
  const averageSaleShare =
    plan.crops.reduce((total, crop) => total + crop.plannedSalePct, 0) /
    plan.crops.length;
  const averageContractShare =
    plan.crops.reduce((total, crop) => total + crop.contractSharePct, 0) /
    plan.crops.length;
  const strategyMismatch =
    (plan.strategy === 'forward' && averageContractShare < 40) ||
    (plan.strategy === 'spot' && averageContractShare > 40);
  const saleShareSanity =
    averageSaleShare <= 0 || averageSaleShare > 100 ? 0 : 100;
  let coherenceScore = Math.round(
    averageAcreageMatch * 0.65 +
      saleShareSanity * 0.2 +
      (strategyMismatch ? 40 : 100) * 0.15,
  );
  if (plan.recordedAt.yearIndex < state.clock.yearIndex) {
    coherenceScore = Math.round(coherenceScore * 0.9);
  }
  coherenceScore = Math.max(0, Math.min(100, coherenceScore));
  const grade =
    coherenceScore >= 80
      ? 'coherent'
      : coherenceScore >= 55
        ? 'partial'
        : coherenceScore >= 30
          ? 'stale'
          : 'contradictory';
  return {
    revision: plan.revision,
    recordedAt: plan.recordedAt,
    strategy: plan.strategy,
    coherenceScore,
    grade,
    crops,
    summary: crops.every((crop) => crop.hasPlantedCrop)
      ? 'Planned crops are present in the current planting record.'
      : 'At least one planned crop is not planted in the current fields.',
  };
}

/** Validates and builds a forecast submission. */
export function createForecastSubmission(input: {
  readonly id: string;
  readonly clock: SimClock;
  readonly targetYearIndex: number;
  readonly targetDay: number;
  readonly variable: ForecastVariable;
  readonly value: number;
}): ForecastSubmission {
  if (input.id.length === 0) {
    throw new RangeError('forecast id must not be empty');
  }
  if (
    !Number.isSafeInteger(input.targetYearIndex) ||
    input.targetYearIndex < 0 ||
    !Number.isSafeInteger(input.targetDay) ||
    input.targetDay < 1 ||
    input.targetDay > 365
  ) {
    throw new RangeError('forecast target date is invalid');
  }
  const targetAbsolute = input.targetYearIndex * 365 + input.targetDay;
  const currentAbsolute = input.clock.yearIndex * 365 + input.clock.day;
  if (targetAbsolute < currentAbsolute) {
    throw new RangeError('forecast target date has already passed');
  }
  if (!Number.isFinite(input.value)) {
    throw new RangeError('forecast value must be finite');
  }
  if (
    input.variable === 'rainProbability' &&
    (input.value < 0 || input.value > 100)
  ) {
    throw new RangeError('rain probability must be between 0 and 100');
  }
  if (
    (input.variable === 'tMaxC' || input.variable === 'tMinC') &&
    (input.value < -80 || input.value > 70)
  ) {
    throw new RangeError('temperature forecast is outside the plausible range');
  }
  if (input.variable === 'precipMm' && (input.value < 0 || input.value > 500)) {
    throw new RangeError(
      'precipitation forecast is outside the plausible range',
    );
  }
  return {
    id: input.id,
    submittedAt: { yearIndex: input.clock.yearIndex, day: input.clock.day },
    targetYearIndex: input.targetYearIndex,
    targetDay: input.targetDay,
    variable: input.variable,
    value: input.value,
  };
}

/** One verified forecast error record. */
export interface ForecastErrorRecord {
  readonly id: string;
  readonly variable: ForecastVariable;
  readonly targetYearIndex: number;
  readonly targetDay: number;
  readonly forecast: number;
  readonly actual: number;
  readonly absoluteError: number;
  readonly squaredError: number;
  readonly brierScore: number | null;
}

/** Aggregate calibration report for submitted forecasts. */
export interface ForecastCalibrationReport {
  readonly submissions: number;
  readonly verified: number;
  readonly pending: number;
  readonly meanAbsoluteError: number | null;
  readonly rootMeanSquaredError: number | null;
  readonly bias: number | null;
  readonly brierScore: number | null;
  readonly errors: readonly ForecastErrorRecord[];
}

/** Scores past forecasts against the deterministic weather record. */
export function forecastCalibrationReport(
  submissions: readonly ForecastSubmission[] | undefined,
  clock: SimClock,
  seed: string,
): ForecastCalibrationReport {
  const all = submissions ?? [];
  const errors: ForecastErrorRecord[] = [];
  for (const submission of all) {
    const targetAbsolute =
      submission.targetYearIndex * 365 + submission.targetDay;
    const currentAbsolute = clock.yearIndex * 365 + clock.day;
    if (targetAbsolute > currentAbsolute) continue;
    const weather = dailyWeather(seed, submission.targetDay);
    const actualValue =
      submission.variable === 'tMaxC'
        ? weather.tMaxC
        : submission.variable === 'tMinC'
          ? weather.tMinC
          : submission.variable === 'precipMm'
            ? weather.precipMm
            : weather.precipMm > 0
              ? 100
              : 0;
    const difference = submission.value - actualValue;
    const absoluteError = Math.abs(difference);
    const squaredError = difference ** 2;
    const brierScore =
      submission.variable === 'rainProbability'
        ? (submission.value / 100 - actualValue / 100) ** 2
        : null;
    errors.push({
      id: submission.id,
      variable: submission.variable,
      targetYearIndex: submission.targetYearIndex,
      targetDay: submission.targetDay,
      forecast: submission.value,
      actual: roundTo(actualValue, 3),
      absoluteError: roundTo(absoluteError, 3),
      squaredError: roundTo(squaredError, 3),
      brierScore: brierScore === null ? null : roundTo(brierScore, 5),
    });
  }
  const brierErrors = errors.filter((error) => error.brierScore !== null);
  return {
    submissions: all.length,
    verified: errors.length,
    pending: all.length - errors.length,
    meanAbsoluteError:
      errors.length === 0
        ? null
        : roundTo(
            errors.reduce((total, error) => total + error.absoluteError, 0) /
              errors.length,
            3,
          ),
    rootMeanSquaredError:
      errors.length === 0
        ? null
        : roundTo(
            Math.sqrt(
              errors.reduce((total, error) => total + error.squaredError, 0) /
                errors.length,
            ),
            3,
          ),
    bias:
      errors.length === 0
        ? null
        : roundTo(
            errors.reduce(
              (total, error) => total + (error.forecast - error.actual),
              0,
            ) / errors.length,
            3,
          ),
    brierScore:
      brierErrors.length === 0
        ? null
        : roundTo(
            brierErrors.reduce(
              (total, error) => total + (error.brierScore ?? 0),
              0,
            ) / brierErrors.length,
            5,
          ),
    errors,
  };
}

/** Round to. */
function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
