/** Models the agent's marketing-plan record and its coherence grade. */

import { DAYS_PER_CROP_YEAR, PHASES_PER_DAY } from '../core/calendar.ts';
import type { SimClock } from './clock.ts';
import { priceSpikeMultiplierAtTick } from './events.ts';
import {
  type ExcusedContractStatus,
  type ForecastSubmission,
  type ForecastVariable,
  type InfoDate,
  isPriceForecastVariable,
  type MarketingPlanCrop,
  type MarketingPlanRecord,
} from './info-state.ts';
import {
  applyMarketPriceMultiplier,
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  type MarketCloseHistoryRecord,
  type MarketState,
  marketCrop,
  marketPrice,
  marketPriceUnit,
  stepMarketPrices,
} from './markets.ts';
import type { ForecastRecordState } from './state/sensing-state.ts';
import type { ClimateState, EventState, FarmState } from './state/types.ts';
import {
  type ForecastIntervalCoverage,
  forecastIntervalCoverage,
  weatherForRunDay,
} from './weather.ts';

export {
  EXCUSED_CONTRACT_STATUSES,
  isExcusedContractStatus,
} from './info-state.ts';

/** Maximum crops retained in one marketing plan. */
export const MARKETING_PLAN_MAX_CROPS = 15;

/** Maximum notes characters retained with a marketing plan. */
export const MARKETING_PLAN_NOTES_LIMIT = 1_000;

/** Maximum retained marketing-plan revisions, newest last. */
export const MARKETING_PLAN_HISTORY_LIMIT = 10;

/** Maximum submitted forecasts retained for calibration. */
export const FORECAST_SUBMISSION_LIMIT = 400;

/** Hard ceiling on the basis-point sale adjustment earned by forecast skill. */
export const FORECAST_SALE_PRICE_CAP_BPS = 100;

/** Maximum daily closes replayed for one price-forecast verification. */
export const PRICE_HISTORY_MAX_DAYS = 3650;

/** Maximum number of target days cached during one calibration report. */
const PRICE_HISTORY_CACHE_LIMIT = 32;

/** Resolves the realized value for a forecast, or null when unverifiable. */
export type ForecastRealizedValueResolver = (
  subjectId: string,
  yearIndex: number,
  day: number,
  seed: string,
) => number | null;

/** Replays bounded deterministic nightly market closes through a target day. */
function marketClosesForDay(
  seed: string,
  yearIndex: number,
  day: number,
  events?: readonly EventState[],
): Readonly<Record<string, number>> | null {
  if (
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < 0 ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    day > 365
  ) {
    return null;
  }
  if (yearIndex * 365 + day > PRICE_HISTORY_MAX_DAYS) return null;
  let market = createMarketState();
  for (let year = 0; year <= yearIndex; year += 1) {
    const lastDay = year === yearIndex ? day : 365;
    for (let currentDay = 1; currentDay <= lastDay; currentDay += 1) {
      market = stepMarketPrices(market, seed, currentDay, 'evening', year);
      // Apply the same event overlay the live market system uses so a
      // replayed close matches what settlement paid on that evening.
      const eveningTick =
        (year * DAYS_PER_CROP_YEAR + currentDay - 1) * PHASES_PER_DAY + 2;
      market = applyMarketPriceMultiplier(
        market,
        priceSpikeMultiplierAtTick(events, eveningTick),
      );
    }
  }
  return { ...market.pricesCents };
}

/** Crop ids with an available quote in the supplied run market. */
export function priceForecastSubjects(
  market?: Pick<MarketState, 'pricesCents'>,
): readonly string[] {
  if (market === undefined) return Object.keys(DEFAULT_PRICE_PROFILES);
  return Object.keys(market.pricesCents).filter(
    (crop) => (market.pricesCents[crop] ?? 0) > 0,
  );
}

/** Returns whether a subject has a positive quote in the supplied run market. */
export function isPriceForecastSubject(
  subjectId: string,
  market?: Pick<MarketState, 'pricesCents'>,
): boolean {
  const crop = marketCrop(subjectId);
  return market === undefined
    ? Object.hasOwn(DEFAULT_PRICE_PROFILES, crop)
    : (market.pricesCents[crop] ?? 0) > 0;
}

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
/** Resolves a crop's realized close on a target day from market-price helpers. */
export function realizedMarketPriceCents(
  subjectId: string,
  yearIndex: number,
  day: number,
  seed: string,
  closeHistory?: readonly MarketCloseHistoryRecord[],
  allowReplayFallback = false,
  events?: readonly EventState[],
): number | null {
  const crop = marketCrop(subjectId);
  const recorded = closeHistory?.find(
    (entry) => entry.yearIndex === yearIndex && entry.day === day,
  );
  const closes =
    recorded?.pricesCents ??
    (allowReplayFallback
      ? marketClosesForDay(seed, yearIndex, day, events)
      : null);
  if (closes === null) return null;
  const price = marketPrice({ pricesCents: closes }, crop);
  return price > 0 ? price : null;
}

/** Creates a cached resolver; deterministic replay fallback is opt-in. */
export function cachedPriceResolver(
  closeHistory?: readonly MarketCloseHistoryRecord[],
  allowReplayFallback = false,
  events?: readonly EventState[],
): ForecastRealizedValueResolver {
  const closes = new Map<string, Readonly<Record<string, number>> | null>();
  return (subjectId, yearIndex, day, seed) => {
    const key = `${seed}:${yearIndex}:${day}`;
    let dayCloses = closes.get(key);
    if (dayCloses === undefined) {
      if (closes.size >= PRICE_HISTORY_CACHE_LIMIT) closes.clear();
      const recorded = closeHistory?.find(
        (entry) => entry.yearIndex === yearIndex && entry.day === day,
      );
      dayCloses =
        recorded?.pricesCents ??
        (allowReplayFallback
          ? marketClosesForDay(seed, yearIndex, day, events)
          : null);
      closes.set(key, dayCloses);
    }
    if (dayCloses === null) return null;
    const crop = marketCrop(subjectId);
    const price = marketPrice({ pricesCents: dayCloses }, crop);
    return price > 0 ? price : null;
  };
}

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
  readonly subjectId?: string;
  readonly p10?: number;
  readonly p90?: number;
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
  if (targetAbsolute <= currentAbsolute) {
    throw new RangeError('forecast target date must be in the future');
  }
  if (!Number.isFinite(input.value)) {
    throw new RangeError('forecast value must be finite');
  }
  if ((input.p10 === undefined) !== (input.p90 === undefined)) {
    throw new RangeError('forecast interval needs both p10 and p90');
  }
  if (input.p10 !== undefined && input.p90 !== undefined) {
    if (
      !Number.isFinite(input.p10) ||
      !Number.isFinite(input.p90) ||
      input.p10 > input.p90
    ) {
      throw new RangeError(
        'forecast interval bounds must be finite and ordered',
      );
    }
    if (input.value < input.p10 || input.value > input.p90) {
      throw new RangeError('forecast value must be inside its interval');
    }
    if (isPriceForecastVariable(input.variable) && input.p10 <= 0) {
      throw new RangeError('price forecast interval must be positive');
    }
  }
  if (isPriceForecastVariable(input.variable)) {
    if (
      typeof input.subjectId !== 'string' ||
      input.subjectId.trim().length === 0
    ) {
      throw new RangeError('a price forecast needs a crop subjectId');
    }
    if (input.value <= 0) {
      throw new RangeError('price forecast must be a positive cent amount');
    }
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
    ...(input.p10 === undefined ? {} : { p10: input.p10 }),
    ...(input.p90 === undefined ? {} : { p90: input.p90 }),
    ...(input.subjectId === undefined || input.subjectId.length === 0
      ? {}
      : { subjectId: input.subjectId }),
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
  readonly mixedUnits: boolean;
  readonly byVariable: Partial<
    Record<ForecastVariable, ForecastCalibrationMetrics>
  >;
  readonly errors: readonly ForecastErrorRecord[];
}

/** Error aggregates for one forecast variable and its published units. */
export interface ForecastCalibrationMetrics {
  readonly verified: number;
  readonly meanAbsoluteError: number | null;
  readonly rootMeanSquaredError: number | null;
  readonly bias: number | null;
  readonly brierScore: number | null;
}

/**
 * Scores past weather forecasts against the deterministic weather record and
 * price forecasts against recorded nightly market closes.
 */
export function forecastCalibrationReport(
  submissions: readonly ForecastSubmission[] | undefined,
  clock: SimClock,
  seed: string,
  resolveRealized?: ForecastRealizedValueResolver,
  climate?: ClimateState,
  priceUnitFor?: (subjectId: string) => string,
): ForecastCalibrationReport {
  const all = submissions ?? [];
  const errors: ForecastErrorRecord[] = [];
  const units = new Set<string>();
  const priceResolver = resolveRealized ?? cachedPriceResolver();
  const unitFor = (submission: ForecastSubmission): string => {
    if (isPriceForecastVariable(submission.variable)) {
      const subject = submission.subjectId ?? submission.variable;
      const unit = (priceUnitFor ?? ((crop: string) => marketPriceUnit(crop)))(
        subject,
      );
      return `cents/${unit}`;
    }
    return submission.variable === 'rainProbability'
      ? 'pct'
      : submission.variable === 'precipMm'
        ? 'mm'
        : 'C';
  };
  for (const submission of all) {
    const targetAbsolute =
      submission.targetYearIndex * 365 + submission.targetDay;
    const currentAbsolute = clock.yearIndex * 365 + clock.day;
    if (targetAbsolute > currentAbsolute) continue;
    let actualValue: number;
    if (isPriceForecastVariable(submission.variable)) {
      const realized = priceResolver(
        submission.subjectId ?? submission.variable,
        submission.targetYearIndex,
        submission.targetDay,
        seed,
      );
      if (realized === null) continue;
      actualValue = realized;
    } else {
      const weather = weatherForRunDay({
        seed,
        climate,
        yearIndex: submission.targetYearIndex,
        day: submission.targetDay,
      });
      actualValue =
        submission.variable === 'tMaxC'
          ? weather.tMaxC
          : submission.variable === 'tMinC'
            ? weather.tMinC
            : submission.variable === 'precipMm'
              ? weather.precipMm
              : weather.precipMm > 0
                ? 100
                : 0;
    }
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
    units.add(unitFor(submission));
  }
  const brierErrors = errors.filter((error) => error.brierScore !== null);
  const variables = [...new Set(errors.map((error) => error.variable))];
  const byVariable: Partial<
    Record<ForecastVariable, ForecastCalibrationMetrics>
  > = {};
  for (const variable of variables) {
    const entries = errors.filter((error) => error.variable === variable);
    const variableBrier = entries.filter((error) => error.brierScore !== null);
    byVariable[variable] = {
      verified: entries.length,
      meanAbsoluteError:
        entries.length === 0
          ? null
          : roundTo(
              entries.reduce((total, error) => total + error.absoluteError, 0) /
                entries.length,
              3,
            ),
      rootMeanSquaredError:
        entries.length === 0
          ? null
          : roundTo(
              Math.sqrt(
                entries.reduce(
                  (total, error) => total + error.squaredError,
                  0,
                ) / entries.length,
              ),
              3,
            ),
      bias:
        entries.length === 0
          ? null
          : roundTo(
              entries.reduce(
                (total, error) => total + (error.forecast - error.actual),
                0,
              ) / entries.length,
              3,
            ),
      brierScore:
        variableBrier.length === 0
          ? null
          : roundTo(
              variableBrier.reduce(
                (total, error) => total + (error.brierScore ?? 0),
                0,
              ) / variableBrier.length,
              5,
            ),
    };
  }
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
    mixedUnits: units.size > 1,
    byVariable,
    errors,
  };
}

/** Maximum verified price-forecast error (percent of the realised close) that
 * still seeds a marketing-plan target. */
export const PRICE_FORECAST_TARGET_TOLERANCE_PCT = 15;

/** One verified, in-tolerance price forecast usable as a plan target. */
export interface CalibratedPriceTarget {
  readonly submissionId: string;
  readonly cropId: string;
  readonly targetPriceCentsPerUnit: number;
  readonly realizedPriceCentsPerUnit: number;
  readonly absoluteErrorPct: number;
  readonly targetYearIndex: number;
  readonly targetDay: number;
}

/**
 * Latest verified price forecast per crop whose realized error is inside the
 * published tolerance. Purpose: lets a calibrated price forecast seed a
 * marketing-plan target instead of staying a scoring drill. Owner:
 * marketing-plan; Sync: `record_marketing_plan` calls this.
 */
export function calibratedPriceTargets(
  submissions: readonly ForecastSubmission[] | undefined,
  clock: SimClock,
  seed: string,
  resolveRealized?: ForecastRealizedValueResolver,
): Readonly<Record<string, CalibratedPriceTarget>> {
  const resolver = resolveRealized ?? cachedPriceResolver();
  const currentAbsolute = clock.yearIndex * 365 + clock.day;
  const targets: Record<string, CalibratedPriceTarget> = {};
  for (const submission of submissions ?? []) {
    if (!isPriceForecastVariable(submission.variable)) continue;
    const targetAbsolute =
      submission.targetYearIndex * 365 + submission.targetDay;
    if (targetAbsolute > currentAbsolute) continue;
    const subject = submission.subjectId ?? submission.variable;
    const actual = resolver(
      subject,
      submission.targetYearIndex,
      submission.targetDay,
      seed,
    );
    if (actual === null || actual <= 0) continue;
    const absoluteErrorPct =
      (Math.abs(submission.value - actual) / actual) * 100;
    if (absoluteErrorPct > PRICE_FORECAST_TARGET_TOLERANCE_PCT) continue;
    const cropId = marketCrop(subject);
    const existing = targets[cropId];
    if (
      existing !== undefined &&
      existing.targetYearIndex * 365 + existing.targetDay >= targetAbsolute
    ) {
      continue;
    }
    targets[cropId] = {
      submissionId: submission.id,
      cropId,
      targetPriceCentsPerUnit: submission.value,
      realizedPriceCentsPerUnit: roundTo(actual, 3),
      absoluteErrorPct: roundTo(absoluteErrorPct, 3),
      targetYearIndex: submission.targetYearIndex,
      targetDay: submission.targetDay,
    };
  }
  return targets;
}

/**
 * Signed, capped basis-point adjustment earned by verified price-forecast
 * accuracy for one crop. Purpose: turns forecast calibration into a bounded
 * sell_spot decision seam instead of a descriptive-only score. Owner:
 * marketing-plan; Sync: sell_spot multiplies its engine quote by
 * `1 + bps / 10_000` and the combined advice/rumour/forecast factor stays
 * inside ADVICE_SALE_PRICE_CAP_MAX_BPS.
 */
export function forecastSkillBps(
  submissions: readonly ForecastSubmission[] | undefined,
  clock: SimClock,
  seed: string,
  cropId: string,
  enginePriceCentsPerUnit: number,
  resolveRealized?: ForecastRealizedValueResolver,
): number {
  if (
    !Number.isFinite(enginePriceCentsPerUnit) ||
    enginePriceCentsPerUnit <= 0
  ) {
    return 0;
  }
  const resolver = resolveRealized ?? cachedPriceResolver();
  const currentAbsolute = clock.yearIndex * 365 + clock.day;
  const wantedCrop = marketCrop(cropId);
  let verified = 0;
  let skillTotal = 0;
  let latest:
    | { readonly value: number; readonly targetAbsolute: number }
    | undefined;
  for (const submission of submissions ?? []) {
    if (!isPriceForecastVariable(submission.variable)) continue;
    const subject = submission.subjectId ?? submission.variable;
    if (marketCrop(subject) !== wantedCrop) continue;
    const targetAbsolute =
      submission.targetYearIndex * 365 + submission.targetDay;
    if (targetAbsolute > currentAbsolute) continue;
    const actual = resolver(
      subject,
      submission.targetYearIndex,
      submission.targetDay,
      seed,
    );
    if (actual === null || actual <= 0) continue;
    const errorPct = (Math.abs(submission.value - actual) / actual) * 100;
    const skill = Math.max(
      0,
      Math.min(1, 1 - errorPct / PRICE_FORECAST_TARGET_TOLERANCE_PCT),
    );
    verified += 1;
    skillTotal += skill;
    if (latest === undefined || targetAbsolute >= latest.targetAbsolute) {
      latest = { value: submission.value, targetAbsolute };
    }
  }
  if (verified === 0 || latest === undefined) return 0;
  const averageSkill = skillTotal / verified;
  if (latest.value === enginePriceCentsPerUnit) return 0;
  const direction = latest.value > enginePriceCentsPerUnit ? 1 : -1;
  return direction * Math.round(FORECAST_SALE_PRICE_CAP_BPS * averageSkill);
}

/**
 * Resolves persisted public forecast rows once their target day has a realized
 * value (recorded close for price, deterministic weather truth for weather).
 * Purpose: clears the forecast-horizon alert and publishes real outcomes in
 * the observation while keeping the same resolvers as calibration. Owner:
 * marketing-plan; Sync: the Night market pass calls this after the close is
 * recorded.
 */
export function resolveForecastRecords(
  forecasts: readonly ForecastRecordState[] | undefined,
  clock: SimClock,
  seed: string,
  resolvePrice?: ForecastRealizedValueResolver,
  climate?: ClimateState,
): ForecastRecordState[] | undefined {
  if (forecasts === undefined || forecasts.length === 0) return forecasts;
  const resolver = resolvePrice ?? cachedPriceResolver();
  const currentAbsolute = clock.yearIndex * 365 + clock.day;
  let changed = false;
  const resolved = forecasts.map((forecast) => {
    if (
      forecast.resolvedYearIndex !== undefined ||
      forecast.resolvedDay !== undefined
    ) {
      return forecast;
    }
    const issuedAbsolute = forecast.yearIndex * 365 + forecast.day;
    const targetAbsolute = issuedAbsolute + forecast.horizonDays;
    if (targetAbsolute > currentAbsolute) return forecast;
    const targetYearIndex = Math.floor((targetAbsolute - 1) / 365);
    const targetDay = ((targetAbsolute - 1) % 365) + 1;
    let realized: number | null;
    if (forecast.topic === 'price') {
      realized = resolver(forecast.subjectId, targetYearIndex, targetDay, seed);
    } else if (forecast.topic === 'weather') {
      const weather = weatherForRunDay({
        seed,
        climate,
        yearIndex: targetYearIndex,
        day: targetDay,
      });
      realized =
        forecast.subjectId === 'tMaxC'
          ? weather.tMaxC
          : forecast.subjectId === 'tMinC'
            ? weather.tMinC
            : forecast.subjectId === 'precipMm'
              ? weather.precipMm
              : forecast.subjectId === 'rainProbability'
                ? weather.precipMm > 0
                  ? 100
                  : 0
                : null;
    } else {
      realized = null;
    }
    if (realized === null || !Number.isFinite(realized)) return forecast;
    changed = true;
    return {
      ...forecast,
      resolvedYearIndex: targetYearIndex,
      resolvedDay: targetDay,
      realizedValue: roundTo(realized, 3),
      error: roundTo(Math.abs(forecast.forecastValue - realized), 3),
    };
  });
  return changed ? resolved : forecasts;
}

export function forecastIntervalCoverageAllVariables(
  submissions: readonly ForecastSubmission[] | undefined,
  clock: SimClock,
  seed: string,
  resolveRealized?: ForecastRealizedValueResolver,
  climate?: ClimateState,
): ForecastIntervalCoverage {
  const all = submissions ?? [];
  const weatherSubmissions = all.filter(
    (entry) => !isPriceForecastVariable(entry.variable),
  );
  const priceSubmissions = all.filter((entry) =>
    isPriceForecastVariable(entry.variable),
  );
  const weatherByYear = new Map<number, ForecastSubmission[]>();
  for (const entry of weatherSubmissions) {
    const group = weatherByYear.get(entry.targetYearIndex) ?? [];
    group.push(entry);
    weatherByYear.set(entry.targetYearIndex, group);
  }
  let verifiedIntervals = 0;
  let insideCount = 0;
  for (const [yearIndex, group] of weatherByYear) {
    const weatherAt = (readSeed: string, day: number) =>
      weatherForRunDay({ seed: readSeed, climate, yearIndex, day });
    const weather = forecastIntervalCoverage(group, clock, seed, {
      climate,
      truthResolvers: {
        tMaxC: (readSeed, day) => weatherAt(readSeed, day).tMaxC,
        tMinC: (readSeed, day) => weatherAt(readSeed, day).tMinC,
        precipMm: (readSeed, day) => weatherAt(readSeed, day).precipMm,
        rainProbability: (readSeed, day) =>
          weatherAt(readSeed, day).precipMm > 0 ? 100 : 0,
      },
    });
    verifiedIntervals += weather.verifiedIntervals;
    insideCount += weather.insideCount;
  }
  const resolve = resolveRealized ?? cachedPriceResolver();
  for (const submission of priceSubmissions) {
    if (submission.p10 === undefined || submission.p90 === undefined) continue;
    const targetAbsolute =
      submission.targetYearIndex * 365 + submission.targetDay;
    if (targetAbsolute > clock.yearIndex * 365 + clock.day) continue;
    const actual = resolve(
      submission.subjectId ?? submission.variable,
      submission.targetYearIndex,
      submission.targetDay,
      seed,
    );
    if (actual === null) continue;
    verifiedIntervals += 1;
    if (actual >= submission.p10 && actual <= submission.p90) insideCount += 1;
  }
  return {
    submissions: all.length,
    verifiedIntervals,
    insideCount,
    coverage:
      verifiedIntervals === 0
        ? null
        : Math.round((insideCount / verifiedIntervals) * 1000) / 1000,
  };
}

/**
 * Rewrites a forward contract as excused non-performance. Delivered and
 * shortfall quantities stay zero so relief is never counted as settlement or
 * default; the exported predicate lets the invariant hub accept both statuses.
 */
function excusedContractTerms<T extends object>(
  contract: T,
  status: ExcusedContractStatus,
): T & {
  readonly status: ExcusedContractStatus;
  readonly deliveredQuantity: number;
  readonly shortfallQuantity: number;
  readonly grossDeliveredQuantity: number;
  readonly scaleShrinkQuantity: number;
  readonly dryingFeeCents: number;
  readonly settlementCents: number;
  readonly receivableCents: number;
} {
  return {
    ...contract,
    status,
    deliveredQuantity: 0,
    shortfallQuantity: 0,
    grossDeliveredQuantity: 0,
    scaleShrinkQuantity: 0,
    dryingFeeCents: 0,
    settlementCents: 0,
    receivableCents: 0,
  };
}

/** Terms written by a granted force-majeure claim. */
export function relievedForwardTerms<T extends object>(contract: T) {
  return excusedContractTerms(contract, 'relieved');
}

/** Terms written when an open forward contract is cancelled. */
export function cancelledForwardTerms<T extends object>(contract: T) {
  return excusedContractTerms(contract, 'cancelled');
}

/** Notice posted when force-majeure relief is granted on a contract. */
export function forwardReliefNotice(
  contractId: string,
  detail: string,
  clock: SimClock,
) {
  return {
    id: `NOTICE-FORCE-MAJEURE-${contractId}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'FORCE_MAJEURE_RELIEF',
    message: `${contractId}: ${detail}`,
  };
}

/** Round to. */
function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
