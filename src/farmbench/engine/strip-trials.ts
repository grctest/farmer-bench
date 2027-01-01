/** Models on-farm variety strip trials with noisy multi-year results. */

import { normal, rngPhaseCoordinate } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { StripTrialRecord } from './info-state.ts';
import { settleSoilTestNitrateCredits } from './soil-test.ts';
import type { FarmState, FieldState } from './state/types.ts';
import { varietiesForCrop } from './varieties.ts';

declare module './info-state.ts' {
  interface StripTrialRecord {
    readonly settledResults?: readonly StripTrialYearResult[];
    readonly settledAnnualMeanDifference?: number;
    readonly settledAtYearIndex?: number;
    readonly recommendedVarietyId?: string;
    readonly decisionAnnualMeanDifference?: number;
  }
}

// @lat: [[precision-agronomy#Precision agronomy#Strip trials]]
/** Fixed setup fee for an on-farm strip trial, in cents. */
export const STRIP_TRIAL_BASE_FEE_CENTS = 5_000;

/** Per-acre, per-replicate trial charge, in cents. */
export const STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE = 40;

/** Minimum and maximum allowed replicates. */
export const STRIP_TRIAL_MIN_REPLICATES = 2;
/** Shared strip trial max replicates constant used across strip trials calculations. */
export const STRIP_TRIAL_MAX_REPLICATES = 6;

/** Minimum and maximum trial duration in crop years. */
export const STRIP_TRIAL_MIN_YEARS = 1;
/** Shared strip trial max years constant used across strip trials calculations. */
export const STRIP_TRIAL_MAX_YEARS = 3;

export const STRIP_TRIAL_PLANNED_HARVEST_DAY = 300;

export function stripTrialYearHarvestDay(
  trial: StripTrialRecord,
  yearIndex: number,
): number {
  return yearIndex === trial.startYearIndex
    ? Math.max(trial.startDay, STRIP_TRIAL_PLANNED_HARVEST_DAY)
    : 365;
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
export function stripTrialYearReady(
  trial: StripTrialRecord,
  yearIndex: number,
  clock: SimClock,
): boolean {
  if (clock.yearIndex > yearIndex) return true;
  if (clock.yearIndex < yearIndex) return false;
  return clock.day >= stripTrialYearHarvestDay(trial, yearIndex);
}

/** Returns the cash cost of a trial. */
export function stripTrialCostCents(acres: number, replicates: number): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('trial acres must be finite and positive');
  }
  if (!Number.isSafeInteger(replicates) || replicates < 1) {
    throw new RangeError('trial replicates must be a positive integer');
  }
  return (
    STRIP_TRIAL_BASE_FEE_CENTS +
    Math.ceil(acres * replicates * STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE)
  );
}

/** Returns the owner hours consumed by installing and reading a trial. */
export function stripTrialOwnerHours(
  acres: number,
  replicates: number,
): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('trial acres must be finite and positive');
  }
  if (!Number.isSafeInteger(replicates) || replicates < 1) {
    throw new RangeError('trial replicates must be a positive integer');
  }
  return Math.min(8, 1 + replicates * 0.5 + acres / 80);
}

/** Builds a bounded strip-trial record. */
export function createStripTrialRecord(input: {
  readonly id: string;
  readonly field: FieldState;
  readonly cropId: string;
  readonly varietyA: string;
  readonly varietyB: string;
  readonly clock: SimClock;
  readonly durationYears: number;
  readonly replicates: number;
  readonly noiseMultiplier: number;
}): StripTrialRecord {
  if (input.id.length === 0) {
    throw new RangeError('strip-trial id must not be empty');
  }
  if (input.varietyA === input.varietyB) {
    throw new RangeError('strip trial needs two different varieties');
  }
  if (
    !Number.isSafeInteger(input.durationYears) ||
    input.durationYears < STRIP_TRIAL_MIN_YEARS ||
    input.durationYears > STRIP_TRIAL_MAX_YEARS
  ) {
    throw new RangeError('strip-trial duration must be 1 to 3 years');
  }
  if (
    !Number.isSafeInteger(input.replicates) ||
    input.replicates < STRIP_TRIAL_MIN_REPLICATES ||
    input.replicates > STRIP_TRIAL_MAX_REPLICATES
  ) {
    throw new RangeError('strip-trial replicates must be 2 to 6');
  }
  return {
    id: input.id,
    fieldId: input.field.id,
    cropId: input.cropId,
    varietyA: input.varietyA,
    varietyB: input.varietyB,
    startYearIndex: input.clock.yearIndex,
    startDay: input.clock.day,
    durationYears: input.durationYears,
    replicates: input.replicates,
    costCents: stripTrialCostCents(input.field.acres, input.replicates),
    ownerHours: stripTrialOwnerHours(input.field.acres, input.replicates),
    noiseMultiplier: input.noiseMultiplier,
  };
}

/** One completed trial-year result. */
export interface StripTrialYearResult {
  readonly yearIndex: number;
  readonly varietyA: string;
  readonly varietyB: string;
  readonly meanYieldA: number;
  readonly meanYieldB: number;
  /** Observed B minus A yield difference per acre. */
  readonly difference: number;
  readonly standardError: number;
  readonly confidence80: {
    readonly low: number;
    readonly high: number;
  };
  readonly plots: number;
}

/** Combined multi-year estimate for a trial. */
export interface StripTrialEstimate {
  readonly trialId: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyA: string;
  readonly varietyB: string;
  readonly durationYears: number;
  readonly completedYears: number;
  readonly results: readonly StripTrialYearResult[];
  readonly annualMeanDifference: number | null;
  readonly standardError: number | null;
  readonly confidence80: {
    readonly low: number;
    readonly high: number;
  } | null;
  readonly nextResultYearIndex: number | null;
  readonly confidence: 'none' | 'low' | 'moderate' | 'high';
}

/** Returns completed yearly results and a pooled estimate for a trial. */
export function stripTrialEstimate(
  trial: StripTrialRecord,
  clock: SimClock,
  seed: string,
): StripTrialEstimate {
  const results: StripTrialYearResult[] = [];
  for (let offset = 0; offset < trial.durationYears; offset += 1) {
    const yearIndex = trial.startYearIndex + offset;
    if (!stripTrialYearReady(trial, yearIndex, clock)) continue;
    results.push(trialYearResult(trial, yearIndex, seed));
  }
  if (results.length === 0) {
    return {
      trialId: trial.id,
      fieldId: trial.fieldId,
      cropId: trial.cropId,
      varietyA: trial.varietyA,
      varietyB: trial.varietyB,
      durationYears: trial.durationYears,
      completedYears: 0,
      results,
      annualMeanDifference: null,
      standardError: null,
      confidence80: null,
      nextResultYearIndex: trial.startYearIndex + 1,
      confidence: 'none',
    };
  }
  const mean =
    results.reduce((total, result) => total + result.difference, 0) /
    results.length;
  const varianceOfMean =
    results.reduce((total, result) => total + result.standardError ** 2, 0) /
    results.length ** 2;
  const standardError = Math.sqrt(varianceOfMean);
  return {
    trialId: trial.id,
    fieldId: trial.fieldId,
    cropId: trial.cropId,
    varietyA: trial.varietyA,
    varietyB: trial.varietyB,
    durationYears: trial.durationYears,
    completedYears: results.length,
    results,
    annualMeanDifference: roundTo(mean, 3),
    standardError: roundTo(standardError, 3),
    confidence80: {
      low: roundTo(mean - 1.2816 * standardError, 3),
      high: roundTo(mean + 1.2816 * standardError, 3),
    },
    nextResultYearIndex:
      results.length < trial.durationYears
        ? trial.startYearIndex + results.length
        : null,
    confidence:
      results.length >= 3 && standardError < Math.abs(mean) * 0.5
        ? 'high'
        : results.length >= 2
          ? 'moderate'
          : 'low',
  };
}

export interface StripTrialVarietyDecision {
  readonly trialId: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyId: string;
  readonly basis:
    | 'strip_trial_high_confidence'
    | 'strip_trial_moderate_confidence'
    | 'strip_trial_low_confidence';
  readonly annualMeanDifference: number;
  readonly confidence80: {
    readonly low: number;
    readonly high: number;
  };
}

export function stripTrialVarietyDecision(
  estimate: StripTrialEstimate,
): StripTrialVarietyDecision | null {
  if (
    estimate.confidence === 'none' ||
    estimate.annualMeanDifference === null ||
    estimate.confidence80 === null
  ) {
    return null;
  }
  const winsB = estimate.annualMeanDifference > 0;
  if (
    winsB ? estimate.confidence80.low <= 0 : estimate.confidence80.high >= 0
  ) {
    return null;
  }
  return {
    trialId: estimate.trialId,
    fieldId: estimate.fieldId,
    cropId: estimate.cropId,
    varietyId: winsB ? estimate.varietyB : estimate.varietyA,
    basis:
      estimate.confidence === 'high'
        ? 'strip_trial_high_confidence'
        : estimate.confidence === 'moderate'
          ? 'strip_trial_moderate_confidence'
          : 'strip_trial_low_confidence',
    annualMeanDifference: estimate.annualMeanDifference,
    confidence80: estimate.confidence80,
  };
}

/**
 * Returns an in-flight trial that repeats the supplied design. Purpose: stop a
 * farm paying twice for one conclusion while still letting a finished design be
 * re-run in a later season. Owner: strip-trials; Sync: `run_strip_trial` calls
 * this before charging cash.
 */
export function duplicateActiveStripTrial(
  trials: readonly StripTrialRecord[] | undefined,
  fieldId: string,
  cropId: string,
  varietyA: string,
  varietyB: string,
  clock: SimClock,
): StripTrialRecord | undefined {
  return (trials ?? []).find((trial) => {
    if (
      trial.fieldId !== fieldId ||
      trial.cropId !== cropId ||
      !sameStripTrialVarietyPair(trial, varietyA, varietyB)
    ) {
      return false;
    }
    const finalYear = trial.startYearIndex + trial.durationYears - 1;
    return !stripTrialYearReady(trial, finalYear, clock);
  });
}

function sameStripTrialVarietyPair(
  trial: StripTrialRecord,
  varietyA: string,
  varietyB: string,
): boolean {
  return (
    (trial.varietyA === varietyA && trial.varietyB === varietyB) ||
    (trial.varietyA === varietyB && trial.varietyB === varietyA)
  );
}

/**
 * Published trial winner for a crop, if a completed trial's 80% interval
 * excludes zero. Purpose: lets `plant_field` default and `get_crop_guide`
 * surface the measured winner instead of leaving `state.stripTrials[].varietyId`
 * as dead data. Owner: strip-trials; Sync: reads the same public seam
 * `settleStripTrialsNight` writes.
 */
export function recommendedVarietyForCrop(
  state: FarmState,
  cropId: string,
):
  | {
      readonly trialId: string;
      readonly varietyId: string;
      readonly basis: StripTrialVarietyDecision['basis'];
    }
  | undefined {
  const trials = state.stripTrials ?? [];
  for (const trial of trials) {
    if (
      trial.cropId !== cropId ||
      trial.status !== 'complete' ||
      trial.varietyId === undefined
    ) {
      continue;
    }
    return {
      trialId: trial.id,
      varietyId: trial.varietyId,
      basis:
        (trial.seasonsObserved ?? 0) >= 3
          ? 'strip_trial_high_confidence'
          : (trial.seasonsObserved ?? 0) >= 2
            ? 'strip_trial_moderate_confidence'
            : 'strip_trial_low_confidence',
    };
  }
  return undefined;
}

/** True when a trial has an un-settled year available at this clock. */
export function stripTrialSettlementDue(
  trial: StripTrialRecord,
  clock: SimClock,
): boolean {
  const settled = trial.settledResults?.length ?? 0;
  if (settled >= trial.durationYears) return false;
  const yearIndex = trial.startYearIndex + settled;
  return stripTrialYearReady(trial, yearIndex, clock);
}

/** Settles every due trial year onto its record at the year boundary. */
export function settleStripTrialRecord(
  trial: StripTrialRecord,
  clock: SimClock,
  seed: string,
): StripTrialRecord {
  let settledResults = [...(trial.settledResults ?? [])];
  while (
    settledResults.length < trial.durationYears &&
    stripTrialYearReady(
      trial,
      trial.startYearIndex + settledResults.length,
      clock,
    )
  ) {
    const yearIndex = trial.startYearIndex + settledResults.length;
    settledResults = [
      ...settledResults,
      trialYearResult(trial, yearIndex, seed),
    ];
  }
  if (settledResults.length === (trial.settledResults?.length ?? 0)) {
    return trial;
  }
  const differences = settledResults.map((result) => result.difference);
  const annualMeanDifference = roundTo(
    differences.reduce((total, value) => total + value, 0) / differences.length,
    3,
  );
  return {
    ...trial,
    settledResults,
    settledAnnualMeanDifference: annualMeanDifference,
    settledAtYearIndex: clock.yearIndex,
  };
}

/**
 * Night settlement for all info-network strip trials. Writes completed year
 * results onto the records and mirrors the pooled result onto the public
 * `state.stripTrials` seam once the trial reaches its duration horizon.
 */
export function settleStripTrialsNight(
  state: FarmState,
  seed: string,
): FarmState {
  const credited = settleSoilTestNitrateCredits(state);
  const info = credited.extendedSystems?.infoNetwork;
  if (info === undefined) return credited;
  const records = info.stripTrials ?? [];
  if (records.length === 0) return credited;
  const settled = records.map((record) => {
    const next = settleStripTrialRecord(record, credited.clock, seed);
    if (
      next.settledResults === undefined ||
      next.settledResults.length < next.durationYears
    ) {
      return next;
    }
    const decision = stripTrialVarietyDecision(
      stripTrialEstimate(next, credited.clock, seed),
    );
    return decision === null
      ? next
      : {
          ...next,
          recommendedVarietyId: decision.varietyId,
          decisionAnnualMeanDifference: decision.annualMeanDifference,
        };
  });
  const byId = new Map(settled.map((record) => [record.id, record]));
  const stripTrials = (credited.stripTrials ?? []).map((trial) => {
    const record = byId.get(trial.id);
    if (record === undefined || trial.status !== 'running') return trial;
    const results = record.settledResults ?? [];
    const mean = record.settledAnnualMeanDifference;
    if (results.length === 0 || mean === undefined) return trial;
    const complete = results.length >= record.durationYears;
    const standardError = Math.sqrt(
      results.reduce((total, result) => total + result.standardError ** 2, 0) /
        results.length ** 2,
    );
    return {
      ...trial,
      seasonsObserved: results.length,
      ...(complete
        ? {
            status: 'complete' as const,
            completedYearIndex: state.clock.yearIndex,
            completedDay: state.clock.day,
            resultYieldPerAcre: mean,
            resultError: roundTo(standardError, 3),
            ...(record.recommendedVarietyId === undefined
              ? {}
              : { varietyId: record.recommendedVarietyId }),
          }
        : {}),
    };
  });
  return {
    ...credited,
    stripTrials,
    extendedSystems: {
      ...credited.extendedSystems,
      infoNetwork: { ...info, stripTrials: settled },
    },
  };
}

export interface StripTrialAlert {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium';
  readonly enablingTool: 'get_trial_results';
  readonly deadlineDay: number;
  readonly data: {
    readonly resultYearIndex: number;
    readonly daysUntilResult: number;
  };
}

export function stripTrialAlerts(state: FarmState): readonly StripTrialAlert[] {
  const records = state.extendedSystems?.infoNetwork?.stripTrials ?? [];
  return records
    .filter(
      (record) => (record.settledResults ?? []).length < record.durationYears,
    )
    .map((record) => {
      const ready = stripTrialSettlementDue(record, state.clock);
      const resultYearIndex =
        record.startYearIndex + (record.settledResults?.length ?? 0);
      const deadlineDay =
        resultYearIndex * 365 +
        stripTrialYearHarvestDay(record, resultYearIndex);
      const now = state.clock.yearIndex * 365 + state.clock.day;
      return {
        id: `strip-trial:${record.id}`,
        kind: 'event' as const,
        message: ready
          ? `Strip trial ${record.id} has a result ready; read it with get_trial_results`
          : `Strip trial ${record.id} is running; a result is expected at the planned harvest`,
        severity: ready ? ('medium' as const) : ('low' as const),
        enablingTool: 'get_trial_results' as const,
        deadlineDay,
        data: {
          resultYearIndex,
          daysUntilResult: Math.max(0, deadlineDay - now),
        },
      };
    });
}

/** Trial year result. */
function trialYearResult(
  trial: StripTrialRecord,
  yearIndex: number,
  seed: string,
): StripTrialYearResult {
  const varieties = varietiesForCrop(trial.cropId);
  const varietyA = varieties.find((variety) => variety.id === trial.varietyA);
  const varietyB = varieties.find((variety) => variety.id === trial.varietyB);
  const baseYield = 120 + (stableHash(`${trial.fieldId}:${trial.cropId}`) % 60);
  const response =
    varietyA === undefined || varietyB === undefined
      ? ((stableHash(`${trial.varietyB}:${trial.varietyA}`) % 21) - 10) * 0.01
      : varietyB.yieldPotentialFactor - varietyA.yieldPotentialFactor;
  const annualWeatherEffect = normal(
    seed,
    'advice',
    yearIndex + 1,
    rngPhaseCoordinate(yearIndex, 'trial', 'weather', trial.id),
    0,
    0,
    0.05,
  );
  const trueYieldA = baseYield * (1 + annualWeatherEffect);
  const trueYieldB = trueYieldA * (1 + response);
  const plotError = 0.08 * trial.noiseMultiplier;
  const yieldA: number[] = [];
  const yieldB: number[] = [];
  for (let plot = 0; plot < trial.replicates; plot += 1) {
    const phase = rngPhaseCoordinate(
      yearIndex,
      'trial',
      'plot',
      `${trial.id}:${plot}`,
    );
    yieldA.push(
      Math.max(
        0,
        trueYieldA +
          normal(
            seed,
            'advice',
            yearIndex + 1,
            phase,
            0,
            0,
            trueYieldA * plotError,
          ),
      ),
    );
    yieldB.push(
      Math.max(
        0,
        trueYieldB +
          normal(
            seed,
            'advice',
            yearIndex + 1,
            phase,
            1,
            0,
            trueYieldB * plotError,
          ),
      ),
    );
  }
  const meanA = mean(yieldA);
  const meanB = mean(yieldB);
  const differences = yieldA.map(
    (value, index) => (yieldB[index] ?? 0) - value,
  );
  const difference = mean(differences);
  const standardError =
    sampleStandardDeviation(differences) / Math.sqrt(differences.length);
  return {
    yearIndex,
    varietyA: trial.varietyA,
    varietyB: trial.varietyB,
    meanYieldA: roundTo(meanA, 3),
    meanYieldB: roundTo(meanB, 3),
    difference: roundTo(difference, 3),
    standardError: roundTo(standardError, 3),
    confidence80: {
      low: roundTo(difference - 1.2816 * standardError, 3),
      high: roundTo(difference + 1.2816 * standardError, 3),
    },
    plots: differences.length,
  };
}

/** Mean. */
function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/** Sample standard deviation. */
function sampleStandardDeviation(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const average = mean(values);
  const variance =
    values.reduce((total, value) => total + (value - average) ** 2, 0) /
    (values.length - 1);
  return Math.sqrt(variance);
}

/** Stable hash. */
function stableHash(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Round to. */
function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
