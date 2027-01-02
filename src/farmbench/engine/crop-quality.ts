/** Crop-specific quality mechanics for potato, sugar beet and alfalfa. */

import type { Simplify } from 'type-fest';
import { isStorageSensitiveCrop } from '../catalog/crops.ts';
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import {
  isRootWeightLot,
  regradedRootGrade,
} from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import {
  FLOWER_GRADES,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  isFlowerCropId,
} from './flower-contract.ts';
import {
  advanceFlowerQuality,
  evaluateFlowerQuality,
  flowerPollinationFactorFromHistory,
} from './flower-quality.ts';
import {
  FORAGE_STORAGE,
  forageMoistureSpoilageMultiplier,
  forageSafeMoistureMaxPct,
} from './forage-constants.ts';
import { DEFAULT_GRADE_DISCOUNT, GRADE_DISCOUNTS } from './grade-discounts.ts';
import { harvestGrade } from './harvest.ts';
import {
  failedStorageSpoilageFactor,
  flowerCoolerSpoilageFactor,
  flowerLotCoolingGate,
} from './infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import { marketCrop } from './markets.ts';
import { PEST_PROFILES } from './pests.ts';
import type { CropStage, CropStand } from './phenology.ts';
import { stoneBruiseRiskPct } from './soil-grading.ts';
import type {
  FarmState,
  FieldCropQualityState,
  FieldHistoryEntry,
  FieldState,
  InventoryLotState,
  InventoryStorageQualityState,
  NoticeState,
  StructureState,
} from './state/types.ts';
import { rootStructureConditionFactor } from './storage-logistics.ts';
import { CONTRACT_GATED_CROPS } from './timing-curves.ts';
import { weatherForStateRead } from './weather.ts';

declare module './state/storage-state.ts' {
  interface InventoryStorageQualityState {
    /** Bounded sub-10 C chilling-injury share for produce lots (percent 0..100). */
    readonly chillingPct?: number;
    /** Bounded potato cellar rot-clock share (percent 0..100). */
    readonly cellarRotPct?: number;
    /**
     * Closed, state-derived crop-disease pressure 0..1 carried from the host /
     * pest record at harvest so settlement and observation read one value.
     * Additive: absent on legacy lots, and never regraded by a caller label.
     * Owner: crop quality; Sync: written by `fieldDiseasePressureFromState`.
     */
    readonly diseasePressure?: number;
  }
}

declare module './state/field-state.ts' {
  interface FieldCropQualityState {
    /**
     * Closed, state-derived crop-disease pressure 0..1 for the field's current
     * host crop. Additive; written from persisted history/pest truth only.
     * Owner: crop quality; Sync: `withFieldDiseasePressure`.
     */
    readonly diseasePressure?: number;
  }
}

/** Clamp. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Assert finite. */
function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be finite`);
  }
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/** Weather/history pressure for potato late blight (0..1). */
export function potatoBlightPressure(input: {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly stage: CropStage;
  readonly priorPotatoSeasons?: number;
  /** A completed fungicide inside the protection window suppresses new infection. */
  readonly recentFungicide?: boolean;
  /**
   * Variety disease-resistance rating 0..1. The catalog's standard potato is
   * the 0.5 neutral reference; a resistant variety (e.g. 0.85) suppresses the
   * weather term, while rotation memory is unaffected.
   */
  readonly varietyResistance?: number;
}): number {
  assertFinite(input.tMinC, 'minimum temperature');
  assertFinite(input.tMaxC, 'maximum temperature');
  assertFinite(input.precipMm, 'precipitation');
  const meanC = (input.tMinC + input.tMaxC) / 2;
  // Late blight favours mild, wet canopies (provisional 10-30 C envelope).
  const temperature =
    meanC < 10 || meanC > 30
      ? 0
      : meanC < 15
        ? (meanC - 10) / 5
        : meanC > 25
          ? (30 - meanC) / 5
          : 1;
  const moisture = Math.min(1, Math.max(0, input.precipMm) / 4);
  const canopy: Readonly<Record<CropStage, number>> = {
    planted: 0,
    emergence: 0.2,
    vegetative: 0.65,
    flowering: 1,
    grain_fill: 0.9,
    mature: 0.45,
    failed: 0,
  };
  const rotation = Math.min(
    0.25,
    Math.max(0, input.priorPotatoSeasons ?? 0) * 0.08,
  );
  const treatmentSuppression = input.recentFungicide === true ? 0.3 : 1;
  const resistanceFactor =
    1 - 0.6 * Math.max(0, clamp(input.varietyResistance ?? 0.5, 0, 1) - 0.5);
  return clamp(
    (0.75 * temperature * moisture * treatmentSuppression * resistanceFactor +
      rotation) *
      canopy[input.stage],
    0,
    1,
  );
}

// @lat: [[crop-operations#Crop operations#Quality grading]]
// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
/** Quality multiplier from potato late-blight pressure. */
export function potatoBlightQuality(pressure: number): number {
  assertFinite(pressure, 'blight pressure');
  return clamp(1 - 0.6 * clamp(pressure, 0, 1), 0.4, 1);
}

/**
 * Bounded hollow-heart / delayed-maturity haircut for an over-nitrogen potato
 * crop. Purpose: the catalog's 200 lb/ac N reference must cap a premium plan
 * instead of only pricing fertilizer. Owner: crop quality; Sync: the reference
 * converts to kg/ha with the canonical 1.12085 factor; only soil N far above
 * the reference is penalized so normal split-N plans stay neutral.
 */
export function potatoExcessNitrogenGradeFactor(
  soilNitrogenKgHa: number,
): number {
  if (!Number.isFinite(soilNitrogenKgHa)) return 1;
  const referenceKgHa = 200 * 1.12085;
  const excess = Math.max(0, soilNitrogenKgHa / referenceKgHa - 1.5);
  return clamp(1 - Math.min(0.08, excess * 0.05), 0.92, 1);
}

/** Structured potato cure outcome exchanged between crop quality callers. */
export interface PotatoCureOutcome {
  readonly grade: string;
  readonly curingDays: number;
  readonly storability: number;
  readonly storageLossPctPer30Days: number;
}

/** Curing/storability outcome for a potato lot at harvest. */
export function potatoCureOutcome(input: {
  readonly soilTempC: number;
  readonly daysDelayed: number;
  readonly blightPressure: number;
  readonly cumulativeQuality: number;
  readonly daysBeforeMaturity?: number;
  readonly excessNitrogenFactor?: number;
}): PotatoCureOutcome {
  assertFinite(input.soilTempC, 'soil temperature');
  const daysDelayed = Math.max(0, input.daysDelayed);
  const blight = clamp(input.blightPressure, 0, 1);
  const cumulative = clamp(input.cumulativeQuality, 0, 1);
  const curingDays =
    input.soilTempC > 25
      ? 5
      : input.soilTempC > 20
        ? 8
        : input.soilTempC >= 7
          ? 14
          : 21;
  const heatPenalty = Math.max(0, input.soilTempC - 15) * 0.012;
  const delayPenalty = Math.max(0, daysDelayed - 7) * 0.004;
  // Symmetric early-lifting penalty: thin skins and low specific gravity from
  // immature tubers cut storability. A short lead inside the harvest window is
  // neutral; a substantially early lift caps the attainable grade. The day
  // count is derived from the stand's own GDD history, never a caller price.
  const daysEarly = Math.max(0, input.daysBeforeMaturity ?? 0);
  const earlyPenalty = Math.max(0, daysEarly - 5) * 0.006;
  const blightPenalty = blight * 0.3;
  const qualityPenalty = Math.max(0, 0.8 - cumulative) * 0.3;
  const storability = clamp(
    (0.93 -
      heatPenalty -
      delayPenalty -
      earlyPenalty -
      blightPenalty -
      qualityPenalty) *
      (input.excessNitrogenFactor ?? 1),
    0.45,
    0.95,
  );
  const storageLossPctPer30Days = clamp((1 - storability) * 30, 1, 12);
  // Reachable early-lift ladder: the harvest gate opens at 95% of `gddTarget`,
  // so the first legal lift is ~5-7 days early on a normal season. The US No. 2
  // cap therefore starts at 5 days early (a 0.95 lift caps at US No. 2, full
  // maturity earns US No. 1) and sample at 10 days (a slow season). A 20-day
  // gap is unreachable through the mature gate, so it can no longer be the only
  // band that fires.
  const earlyGradeCap =
    daysEarly >= 10 ? 'sample' : daysEarly >= 5 ? 'US No. 2' : null;
  const earnedGrade =
    blight >= 0.55 || storability < 0.55
      ? 'sample'
      : storability >= 0.82 && input.soilTempC <= 20 && daysDelayed <= 14
        ? 'US No. 1'
        : 'US No. 2';
  const grade =
    earnedGrade === 'sample' || earlyGradeCap === null
      ? earnedGrade
      : earlyGradeCap === 'US No. 2'
        ? earnedGrade === 'US No. 1'
          ? 'US No. 2'
          : earnedGrade
        : 'sample';
  return {
    grade,
    curingDays,
    storability,
    storageLossPctPer30Days,
  };
}

/**
 * Structured potato curing band from the catalog handling profile. Purpose:
 * `potatoCureOutcome`, the cellar condition multiplier and the public guide
 * all read one published band (13-16 C, 90-95% RH, 10-14 days) instead of
 * restating literals in settlement code. Owner: crop quality.
 */
export interface PotatoCureBand {
  readonly temperatureC: { readonly min: number; readonly max: number };
  readonly relativeHumidityPct: { readonly min: number; readonly max: number };
  readonly days: { readonly min: number; readonly max: number };
}

export function potatoCureBand(): PotatoCureBand {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) => candidate.crop_id === 'potato',
  );
  return {
    temperatureC: profile?.cure_temperature_c ?? { min: 13, max: 16 },
    relativeHumidityPct: profile?.cure_relative_humidity_pct ?? {
      min: 90,
      max: 95,
    },
    days: profile?.cure_days ?? { min: 10, max: 14 },
  };
}

/** Potato cure phase exposed to storage views and the Night pass. */
export interface PotatoCurePhase {
  readonly phase: 'curing' | 'cured';
  readonly cureElapsedDays: number;
  readonly cureDaysRemaining: number;
  readonly temperatureInBand: boolean;
  readonly humidityInBand: boolean;
}

/**
 * Cure-clock state for a stored potato lot. Purpose: the 13-16 C cure is a
 * timed phase distinct from 4-10 C holding, so warm holding during the cure
 * must not be penalised while post-cure warm holding must be. Owner: crop
 * quality; Sync: `potatoCureBand()` supplies the band.
 */
export function potatoCurePhase(input: {
  readonly elapsedDays: number;
  readonly curingDays?: number;
  readonly temperatureC?: number;
  readonly relativeHumidityPct?: number;
}): PotatoCurePhase {
  const band = potatoCureBand();
  const curingDays = Math.max(0, input.curingDays ?? 0);
  const elapsed = Math.max(0, input.elapsedDays);
  const cureElapsedDays = Math.min(elapsed, curingDays);
  const inBand = (
    value: number | undefined,
    range: { readonly min: number; readonly max: number },
  ): boolean =>
    value === undefined || !Number.isFinite(value)
      ? true
      : value >= range.min && value <= range.max;
  return {
    phase: elapsed < curingDays ? 'curing' : 'cured',
    cureElapsedDays,
    cureDaysRemaining: Math.max(0, curingDays - elapsed),
    temperatureInBand: inBand(input.temperatureC, band.temperatureC),
    humidityInBand: inBand(input.relativeHumidityPct, band.relativeHumidityPct),
  };
}

/**
 * Forward potato grade forecast for a standing field. Purpose: lets observation
 * disclose a likely downgrade before the lift instead of grading only at
 * settlement. Owner: crop quality; Sync: reuses `potatoCureOutcome` so forecast
 * and settled grade share one storability curve, with stone load and delay
 * folded into the same inputs the settlement path reads.
 */
export interface PotatoCureForecast {
  readonly predictedGrade: string;
  readonly gradeRisk: boolean;
  readonly curingDays: number;
  readonly storability: number;
  readonly reason?: string;
}

/**
 * One shared stone adjustment to the potato cure ladder: a stony seedbed
 * delays the lift, lifts blight pressure and shaves cumulative quality. Both
 * the pre-lift forecast and the settled grade call this so the observation
 * cannot promise a downgrade that settlement never applies (STONE-01).
 */
export function potatoStoneAdjustedCure(input: {
  readonly soilTempC: number;
  readonly daysDelayed: number;
  readonly blightPressure: number;
  readonly cumulativeQuality: number;
  readonly stoneLoad?: number;
}): {
  readonly daysDelayed: number;
  readonly blightPressure: number;
  readonly cumulativeQuality: number;
} {
  const stone = Math.max(0, Math.min(3, Math.trunc(input.stoneLoad ?? 0)));
  return {
    daysDelayed: Math.max(0, input.daysDelayed) + stone * 2,
    blightPressure: clamp(input.blightPressure + stone * 0.05, 0, 1),
    cumulativeQuality: clamp(input.cumulativeQuality - stone * 0.05, 0, 1),
  };
}

/** Grade ceiling from the potato stone-bruise sample, shared by forecast and settlement. */
export function potatoBruiseCeilingFromPct(
  overlayBruisePct: number,
): 'sample' | 'US No. 2' | null {
  return overlayBruisePct >= 25
    ? 'sample'
    : overlayBruisePct >= 10
      ? 'US No. 2'
      : null;
}

/** Forecasts the potato grade a lift today would settle, from persisted field state. */
export function potatoFieldCureForecast(input: {
  readonly soilTempC: number;
  readonly daysDelayed: number;
  readonly blightPressure: number;
  readonly cumulativeQuality: number;
  readonly stoneLoad?: number;
}): PotatoCureForecast {
  const cure = potatoCureOutcome({
    soilTempC: input.soilTempC,
    ...potatoStoneAdjustedCure({
      soilTempC: input.soilTempC,
      daysDelayed: input.daysDelayed,
      blightPressure: input.blightPressure,
      cumulativeQuality: input.cumulativeQuality,
      ...(input.stoneLoad === undefined
        ? {}
        : { stoneLoad: input.stoneLoad }),
    }),
  });
  // Settlement also applies the stone-bruise grade ceiling (an overlay on the
  // cure grade); the dry-lot forecast must publish the same ceiling to agree.
  const stone = Math.max(0, Math.min(3, Math.trunc(input.stoneLoad ?? 0)));
  const bruiseCeiling = potatoBruiseCeilingFromPct(
    clamp(2 + stoneBruiseRiskPct(stone, 'potato'), 0, 40),
  );
  const grade =
    bruiseCeiling === 'sample' ||
    (bruiseCeiling === 'US No. 2' && cure.grade === 'US No. 1')
      ? bruiseCeiling
      : cure.grade;
  const gradeRisk = grade !== 'US No. 1';
  return {
    predictedGrade: grade,
    gradeRisk,
    curingDays: cure.curingDays,
    storability: cure.storability,
    ...(gradeRisk
      ? {
          reason:
            'warm soil, a delayed lift, blight pressure or stone load will downgrade this lot',
        }
      : {}),
  };
}

/**
 * Published sugar-beet sucrose/tare bands and regrade thresholds. Purpose: one
 * authority for the harvest grade path and the agent-facing schedule/guide.
 * Owner: crop quality; Sync: `sugarBeetQuality` and the clamp-condition decay
 * must read these numbers, never a caller-supplied grade or price.
 */
export const SUGAR_BEET_QUALITY_BANDS = {
  sugarContentPct: { min: 11, max: 21, base: 16.5 },
  tarePct: { min: 4, max: 20, base: 6 },
  valueFactor: { min: 0.75, max: 1.2 },
  usNo1: { minSugarPct: 16, maxTarePct: 10 },
  usNo2: { minSugarPct: 14, maxTarePct: 14 },
} as const;

/**
 * Clamp-condition multipliers on monthly root loss and sucrose/tare decay.
 * Purpose: a warm, wet or frozen clamp must rot faster than a protected one.
 * Owner: crop quality; Sync: keys match `InventoryStorageQualityState.clampCondition`.
 */
export const ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER: Readonly<
  Record<NonNullable<InventoryStorageQualityState['clampCondition']>, number>
> = {
  protected: 1,
  warm: 1.8,
  wet: 2.4,
  frozen: 3,
};

/** Grade from measured sucrose/tare percentages, without caller labels. */
export function sugarBeetGradeForMeasuredQuality(
  sugarContentPct: number,
  tarePct: number,
): string {
  const bands = SUGAR_BEET_QUALITY_BANDS;
  if (
    sugarContentPct >= bands.usNo1.minSugarPct &&
    tarePct <= bands.usNo1.maxTarePct
  ) {
    return 'US No. 1';
  }
  if (
    sugarContentPct >= bands.usNo2.minSugarPct &&
    tarePct <= bands.usNo2.maxTarePct
  ) {
    return 'US No. 2';
  }
  return 'sample';
}

/** Value factor from measured sucrose/tare percentages (no caller price). */
export function sugarBeetValueFactorForMeasuredQuality(
  sugarContentPct: number,
  tarePct: number,
): number {
  const bands = SUGAR_BEET_QUALITY_BANDS;
  return clamp(
    1 +
      (sugarContentPct - bands.sugarContentPct.base) * 0.03 -
      Math.max(0, tarePct - bands.tarePct.base) * 0.006,
    bands.valueFactor.min,
    bands.valueFactor.max,
  );
}

/** Structured sugar beet quality exchanged between crop quality callers. */
export interface SugarBeetQuality {
  readonly sugarContentPct: number;
  readonly tarePct: number;
  readonly grade: string;
  readonly valueFactor: number;
}

/** Sugar content, tare and grade for a sugar-beet lot at harvest. */
export function sugarBeetQuality(input: {
  readonly cumulativeQuality: number;
  readonly soilNitrogenKgHa: number;
  readonly soilWaterFraction: number;
  readonly daysDelayed: number;
}): SugarBeetQuality {
  const quality = clamp(input.cumulativeQuality, 0, 1);
  const nitrogen = Math.max(0, input.soilNitrogenKgHa);
  const water = clamp(input.soilWaterFraction, 0, 1);
  const delay = Math.max(0, input.daysDelayed);
  const bands = SUGAR_BEET_QUALITY_BANDS;
  // The catalog `nitrogen_reference_lb_ac` is 150 lb/ac; selectable soil N is
  // kg/ha, so convert with the canonical 1.12085 factor before comparing.
  const nitrogenReferenceKgHa = 150 * 1.12085;
  const sugarContentPct = clamp(
    bands.sugarContentPct.base +
      (quality - 0.8) * 8 -
      Math.max(0, nitrogen - nitrogenReferenceKgHa) * 0.008 -
      Math.max(0, delay - 14) * 0.05,
    bands.sugarContentPct.min,
    bands.sugarContentPct.max,
  );
  const tarePct = clamp(
    bands.tarePct.base +
      Math.max(0, water - 0.6) * 20 +
      Math.max(0, delay - 10) * 0.15,
    bands.tarePct.min,
    bands.tarePct.max,
  );
  const grade = sugarBeetGradeForMeasuredQuality(sugarContentPct, tarePct);
  const valueFactor = sugarBeetValueFactorForMeasuredQuality(
    sugarContentPct,
    tarePct,
  );
  return { sugarContentPct, tarePct, grade, valueFactor };
}

/** Code published for a root lot whose crop has no catalog holding-hours profile. */
export const UNPUBLISHED_HOLDING_WINDOW = 'UNPUBLISHED_HOLDING_WINDOW';

/** Root holding window (days) published by the catalog root profile. */
export function rootHoldingDays(cropId: string): {
  days: number;
  minDays: number;
  maxDays: number;
  unpublished: boolean;
  code?: string;
} {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === cropId && candidate.handling_class === 'root',
  );
  const hours = profile?.short_term_holding_hours;
  if (hours === null || hours === undefined) {
    return {
      days: 14,
      minDays: 14,
      maxDays: 14,
      unpublished: true,
      code: UNPUBLISHED_HOLDING_WINDOW,
    };
  }
  const minDays = Math.round(clamp(hours.min / 24, 10, 30));
  const maxDays = Math.round(clamp(hours.max / 24, 10, 30));
  return {
    days: Math.round(clamp((hours.min + hours.max) / 48, 10, 30)),
    minDays: Math.min(minDays, maxDays),
    maxDays: Math.max(minDays, maxDays),
    unpublished: false,
  };
}

/** One lot's elapsed storage time against its catalog holding window. */
export function rootHoldingWindowStatus(
  lot: InventoryLotState,
  clock: SimClock,
): {
  readonly exceeded: boolean;
  readonly windowDays: number;
  readonly windowMinDays: number;
  readonly windowMaxDays: number;
  readonly elapsedDays: number;
  readonly cropId: string;
  readonly unpublishedWindow: boolean;
  readonly code?: string;
} {
  const quality = lot.storageQuality;
  const storedYear = quality?.storedYearIndex ?? clock.yearIndex;
  const storedDay = quality?.storedDay ?? clock.day;
  const elapsedDays = Math.max(
    0,
    (clock.yearIndex - storedYear) * 365 + clock.day - storedDay,
  );
  const holding = rootHoldingDays(lot.productId);
  // A lot is inside its published band until it passes the band's upper bound;
  // comparing against the midpoint flagged 12-14 day potato clamps that the
  // catalog explicitly allows.
  const windowDays = holding.maxDays;
  const isRoot = isRootWeightLot(lot.productId, lot.unit);
  return {
    exceeded: isRoot && elapsedDays > holding.maxDays,
    windowDays,
    windowMinDays: holding.minDays,
    windowMaxDays: holding.maxDays,
    elapsedDays,
    cropId: lot.productId,
    unpublishedWindow: isRoot && holding.unpublished,
    ...(isRoot && holding.unpublished && holding.code !== undefined
      ? { code: holding.code }
      : {}),
  };
}

/** Holding-window alerts with an enabling sale tool for at-risk root lots. */
export function rootHoldingAlerts(
  lots: readonly InventoryLotState[],
  clock: SimClock,
): readonly {
  readonly id: string;
  readonly kind: 'alert';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly code?: string;
}[] {
  return lots.flatMap<{
    readonly id: string;
    readonly kind: 'alert';
    readonly message: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly enablingTool: string;
    readonly code?: string;
  }>((lot) => {
    const status = rootHoldingWindowStatus(lot, clock);
    const enablingTool = CONTRACT_GATED_CROPS.has(lot.productId)
      ? 'sign_marketing_contract'
      : 'sell_spot';
    if (status.unpublishedWindow) {
      return [
        {
          id: `root-holding-unpublished:${lot.id}`,
          kind: 'alert' as const,
          code: UNPUBLISHED_HOLDING_WINDOW,
          message:
            `${lot.productId} lot ${lot.id} has no published short-term holding window; ` +
            `the ${status.windowDays}d fallback is provisional, not a catalog band`,
          severity: 'low' as const,
          enablingTool,
        },
      ];
    }
    if (!status.exceeded) return [];
    return [
      {
        id: `root-holding:${lot.id}`,
        kind: 'alert' as const,
        message:
          `${lot.productId} lot ${lot.id} has been held ${status.elapsedDays}d ` +
          `past its ${status.windowDays}d catalog holding window`,
        severity: 'medium' as const,
        enablingTool,
      },
    ];
  });
}

/**
 * Holding-window alerts for produce lots that have passed their catalog cool
 * window. Purpose: a held vegetable/fruit lot must raise an agent-visible
 * alert exactly like a root clamp, instead of exceeding its window silently.
 * Owner: crop quality; Sync: `produceHoldingWindowStatus` is the only clock.
 */
export function produceHoldingAlerts(
  lots: readonly InventoryLotState[],
  clock: SimClock,
): readonly {
  readonly id: string;
  readonly kind: 'alert';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly code?: string;
}[] {
  return lots.flatMap<{
    readonly id: string;
    readonly kind: 'alert';
    readonly message: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly enablingTool: string;
    readonly code?: string;
  }>((lot) => {
    if (lot.storageQuality?.handlingClass !== 'produce') return [];
    const status = produceHoldingWindowStatus(lot, clock);
    if (status === undefined) return [];
    if (!status.exceeded) return [];
    return [
      {
        id: `produce-holding:${lot.id}`,
        kind: 'alert' as const,
        code: 'PRODUCE_HOLDING_WINDOW_EXCEEDED',
        message:
          `${lot.productId} lot ${lot.id} has been held ${status.elapsedDays}d ` +
          `past its ${status.windowDays}d produce holding window; sell before further loss`,
        severity: 'medium' as const,
        enablingTool: 'sell_spot',
      },
    ];
  });
}

/**
 * One-night frost exposure loss for an unprotected root lot. Purpose: binds a
 * sub-zero night to a bounded, catalog-provisional cwt/grade haircut so a frost
 * event reaches stored roots instead of only field work. Owner: crop quality;
 * Sync: zero for a protected clamp or a non-freezing night; never caller-set.
 */
/** Overnight minimum (C) at or below which an unprotected root clamp frosts. */
export const ROOT_FROST_THRESHOLD_C = 0;

export function rootFrostExposureLossPct(
  tMinC: number,
  protectedClamp: boolean,
): number {
  if (
    protectedClamp ||
    !Number.isFinite(tMinC) ||
    tMinC >= ROOT_FROST_THRESHOLD_C
  ) {
    return 0;
  }
  return clamp(-tMinC * 0.005, 0, 0.05);
}

/** Read-only tonight preview of a root lot's frost loss share (percent). */
export function rootFrostExposurePreview(
  tMinC: number,
  clampCondition: InventoryStorageQualityState['clampCondition'] | undefined,
): {
  readonly thresholdC: number;
  readonly tMinC: number;
  readonly frostProtected: boolean;
  readonly exposurePct: number;
} {
  const frostProtected = clampCondition === 'protected';
  return {
    thresholdC: ROOT_FROST_THRESHOLD_C,
    tMinC,
    frostProtected,
    exposurePct: rootFrostExposureLossPct(tMinC, frostProtected) * 100,
  };
}

/** Frost-exposed root lots and their recoverable Night notices. */
export function applyRootFrostExposure(
  lots: readonly InventoryLotState[],
  input: {
    readonly tMinC: number;
    readonly active: boolean;
    readonly clock: SimClock;
  },
): {
  readonly lots: readonly InventoryLotState[];
  readonly notices: readonly NoticeState[];
} {
  if (!input.active || !Number.isFinite(input.tMinC) || input.tMinC >= 0) {
    return { lots, notices: [] };
  }
  const notices: NoticeState[] = [];
  const next = lots.map((lot) => {
    if (!isRootWeightLot(lot.productId, lot.unit)) return lot;
    const quality = lot.storageQuality;
    if (quality === undefined || quality.clampCondition === 'protected') {
      return lot;
    }
    const lossPct = rootFrostExposureLossPct(input.tMinC, false);
    if (lossPct <= 0) return lot;
    const keep = 1 - lossPct;
    const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 0.95);
    notices.push({
      id: `NOTICE-ROOT-FROST-${input.clock.yearIndex}-${input.clock.day}-${lot.id}`,
      day: input.clock.day,
      yearIndex: input.clock.yearIndex,
      phase: input.clock.phase,
      code: 'ROOT_FROST_EXPOSURE',
      // The alert surface already maps this code to its recovery tool; the
      // notice itself must name it too.
      enablingTool: 'manage_storage',
      message:
        `${lot.productId} lot ${lot.id} lost ${(lossPct * 100).toFixed(1)}% to ` +
        `${input.tMinC}C frost exposure; protect the clamp (manage_storage action=protect_clamp) or sell before further loss`,
    });
    const shrunkQuantity = Math.max(0, Math.round(lot.quantity * keep));
    const shrunkValueCents = Math.max(0, Math.round(lot.valueCents * keep));
    // A loss that overflows the safe-integer range is a corrupt lot, not a
    // silent rounding: refuse it at the Night boundary.
    if (
      !Number.isSafeInteger(shrunkQuantity) ||
      !Number.isSafeInteger(shrunkValueCents)
    ) {
      throw new RangeError(
        `root frost loss on ${lot.id} exceeds safe lot amounts`,
      );
    }
    return {
      ...lot,
      quantity: shrunkQuantity,
      valueCents: shrunkValueCents,
      ...(lot.grade === undefined
        ? {}
        : {
            grade:
              lot.grade === null
                ? null
                : regradedRootGrade(lot.grade, previousLoss + lossPct),
          }),
      storageQuality: {
        ...quality,
        storageLossPct: clamp(previousLoss + lossPct, 0, 0.95),
        settledLossPct: clamp(previousLoss + lossPct, 0, 0.95),
      },
    };
  });
  return { lots: next, notices };
}

/** Structured storability outcome for a sugar-beet lot at harvest. */
export interface SugarBeetStorability {
  readonly storability: number;
  readonly curingDays: number;
  readonly storageLossPct: number;
}

/** Catalog-anchored curing/storability record for a harvested sugar-beet lot. */
export function sugarBeetStorability(input: {
  readonly sugarContentPct: number;
  readonly tarePct: number;
  readonly soilWaterFraction: number;
  readonly daysDelayed: number;
}): SugarBeetStorability {
  const sugar = clamp(input.sugarContentPct, 0, 25);
  const tare = clamp(input.tarePct, 0, 25);
  const water = clamp(input.soilWaterFraction, 0, 1);
  const delay = Math.max(0, input.daysDelayed);
  const storability = clamp(
    0.92 -
      Math.max(0, tare - 6) * 0.012 -
      Math.max(0, 17 - sugar) * 0.014 -
      Math.max(0, water - 0.6) * 0.1 -
      Math.max(0, delay - 14) * 0.003,
    0.55,
    0.95,
  );
  return {
    storability: Math.round(storability * 1000) / 1000,
    curingDays: rootHoldingDays('sugar_beet').days,
    storageLossPct: 0,
  };
}

/** Alfalfa establishment multiplier from population, seedbed moisture and date. */
export function alfalfaEstablishmentFactor(input: {
  readonly populationFactor: number;
  readonly soilWaterFraction: number;
  readonly plantingDay: number;
}): number {
  const population = clamp(input.populationFactor, 0, 1);
  const water = clamp(input.soilWaterFraction, 0, 1);
  const waterFactor =
    water < 0.3
      ? 0.55 + water
      : water > 0.8
        ? Math.max(0.65, 1 - (water - 0.8) * 1.5)
        : 1;
  const lateFactor =
    input.plantingDay > 250
      ? Math.max(0.8, 1 - (input.plantingDay - 250) * 0.005)
      : 1;
  return clamp((0.5 + 0.5 * population) * waterFactor * lateFactor, 0.55, 1.05);
}

/** Relative productivity of an alfalfa stand as it ages. */
export function alfalfaStandAgeFactor(standAgeYears: number): number {
  assertFinite(standAgeYears, 'stand age');
  return clamp(1 - Math.max(0, standAgeYears - 1) * 0.08, 0.65, 1);
}

/** Forage grade and quality score for an alfalfa cutting. */
export function alfalfaForageQuality(input: {
  readonly standAgeYears: number;
  readonly cumulativeQuality: number;
  readonly cuttingDelayDays: number;
  readonly rainDamagePct?: number;
}): { readonly grade: string; readonly qualityScore: number } {
  const delayPenalty = Math.max(0, input.cuttingDelayDays - 3) * 0.008;
  const rainPenalty = clamp(input.rainDamagePct ?? 0, 0, 1) * 0.25;
  const qualityScore = clamp(
    input.cumulativeQuality *
      alfalfaStandAgeFactor(input.standAgeYears) *
      (1 - delayPenalty - rainPenalty),
    0,
    1,
  );
  const grade =
    qualityScore >= 0.85
      ? 'US No. 1'
      : qualityScore >= 0.7
        ? 'US No. 2'
        : 'sample';
  return { grade, qualityScore };
}

/**
 * Successors that must not receive the preceding-legume quality credit.
 * Purpose: the canola design explicitly excludes this oilseed from the +2%
 * rotation quality bonus even after soybean, alfalfa or a cover mix. Owner:
 * crop quality; Sync: keep in step with the legume-credit boundary in nutrient
 * recommendations.
 */
const LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS: ReadonlySet<string> =
  new Set(['canola']);

/** True when a successor crop may receive the preceding-legume +2% quality credit. */
export function rotationQualityCreditEligibleSuccessor(
  cropId: string,
): boolean {
  return !LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS.has(cropId);
}

/** Rotation memory including consecutive-crop and root-crop pathogen pressure. */
export function refinedRotationQualityFactor(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
): number {
  const recent = history?.slice(-4) ?? [];
  if (recent.length === 0) return 1;
  let factor = 1;
  const last = recent.at(-1)?.cropId;
  if (last === cropId) {
    let consecutive = 0;
    for (let index = recent.length - 1; index >= 0; index -= 1) {
      if (recent[index]?.cropId !== cropId) break;
      consecutive += 1;
    }
    factor *= Math.max(0.86, 1 - 0.03 - (consecutive - 1) * 0.03);
  }
  const sameCrop = recent.filter((record) => record.cropId === cropId).length;
  if (sameCrop >= 3) factor *= 0.98;
  if (
    (cropId === 'potato' || cropId === 'sugar_beet') &&
    recent.slice(-2).some((record) => record.cropId === cropId)
  ) {
    factor *= 0.96;
  }
  if (
    last !== cropId &&
    rotationQualityCreditEligibleSuccessor(cropId) &&
    (last === 'soybean' || last === 'alfalfa' || last === 'cover_mix')
  ) {
    factor *= 1.02;
  }
  // Soilborne pathogen inoculum and weed seedbank pressure compound the
  // simple consecutive-crop penalty, especially beyond published intervals.
  factor *= 1 - 0.08 * rotationPathogenPressure(history, cropId);
  factor *= 1 - 0.04 * rotationWeedPressure(history, cropId);
  return clamp(factor, 0.72, 1.05);
}

/** Structured harvest quality overlay exchanged between crop quality callers. */
export interface HarvestQualityOverlay {
  readonly quantityFactor: number;
  readonly valueFactor: number;
  readonly grade: string | null;
  readonly quality?: InventoryStorageQualityState;
  /**
   * Intended lot-level grain measurements. Purpose: ornamental lots must not
   * carry elevator moisture or test weight. Owner: crop quality; Sync: a
   * harvest-completion path that stamps these fields must apply the nulls.
   */
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
}

/** Produce fields of the catalog grain-handling profile used by cool holding. */
type ProduceHoldingProfile = {
  readonly crop_id: string;
  readonly short_term_holding_hours: {
    readonly min: number;
    readonly max: number;
  } | null;
  readonly safe_storage_temperature_c: {
    readonly min: number;
    readonly max: number;
  } | null;
  readonly safe_storage_relative_humidity_pct: {
    readonly min: number;
    readonly max: number;
  } | null;
  readonly ideal_harvest_moisture_pct?: {
    readonly min: number;
    readonly max: number;
  } | null;
};

/** Resolves the published produce profile for a crop, when one exists. */
export function produceHoldingProfileForCrop(
  cropId: string,
): ProduceHoldingProfile | undefined {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === cropId && candidate.handling_class === 'produce',
  );
  return profile as ProduceHoldingProfile | undefined;
}

/**
 * Produce holding window (days) from the catalog produce profile. Purpose: the
 * storage desk reads the same window the Night holding loss prices instead of
 * a hard-coded produce default. Owner: crop quality; Sync: `produceHoldingLoss`
 * prices against `short_term_holding_hours.max`.
 */
export function produceHoldingDays(cropId: string): number | undefined {
  const hours = produceHoldingProfileForCrop(cropId)?.short_term_holding_hours;
  if (hours === null || hours === undefined) return undefined;
  return Math.max(1, Math.round(hours.max / 24));
}

/** One produce lot's elapsed cool-holding time against its catalog window. */
export function produceHoldingWindowStatus(
  lot: InventoryLotState,
  clock: SimClock,
):
  | {
      readonly exceeded: boolean;
      readonly windowDays: number;
      readonly elapsedDays: number;
      readonly cropId: string;
    }
  | undefined {
  const quality = lot.storageQuality;
  const cropId = quality?.cropId ?? lot.productId;
  const windowDays = produceHoldingDays(cropId);
  if (windowDays === undefined) return undefined;
  const storedYear = quality?.storedYearIndex ?? clock.yearIndex;
  const storedDay = quality?.storedDay ?? clock.day;
  const elapsedDays = Math.max(
    0,
    (clock.yearIndex - storedYear) * 365 + clock.day - storedDay,
  );
  return {
    exceeded: elapsedDays > windowDays,
    windowDays,
    elapsedDays,
    cropId,
  };
}

/** Midpoint of a catalog range, with a neutral fallback when the range is null. */
function rangeMidpoint(
  range: { readonly min: number; readonly max: number } | null | undefined,
  fallback: number,
): number {
  return range === null || range === undefined
    ? fallback
    : (range.min + range.max) / 2;
}

/** Structured outcome of one produce cool-holding interval. */
export interface ProduceHoldingOutcome {
  readonly lossPct: number;
  readonly grade: string | null;
  readonly chilled: boolean;
  /** Bounded pumpkin chilling-injury share, percent 0..30 (explicit 10 C gate). */
  readonly chillingPct: number;
}

/** Published pumpkin chilling-injury ceiling: holding below 10 C injures fruit. */
export const PUMPKIN_CHILLING_INJURY_MAX_C = 10;

/**
 * Ambient produce holding conditions from the run's weather authority.
 * Purpose: a lot with no coil-owned cooler sits at the day's air temperature
 * and humidity rather than the catalog optimum. Owner: crop quality; Sync:
 * `weatherForStateRead` is the one regime-aware authority.
 */
export function ambientProduceHoldingConditions(
  state: FarmState | undefined,
  clock: SimClock,
):
  | { readonly temperatureC: number; readonly relativeHumidityPct: number }
  | undefined {
  if (state === undefined) return undefined;
  const weather = weatherForStateRead({
    seed: state.runConfig?.weatherSeed ?? 'farmbench',
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  if (weather === undefined) return undefined;
  return {
    temperatureC: (weather.tMinC + weather.tMaxC) / 2,
    relativeHumidityPct: weather.relativeHumidityPct,
  };
}

/**
 * Shared produce grade ladder for a cumulative loss/injury share. Purpose: the
 * Night holding writer, the `hold_produce` projection and the post-harvest
 * line all quote one scale, so a held lot steps B then C then unsound instead
 * of jumping from sound straight to rotted. Owner: crop quality; Sync:
 * `postharvestProduceGrade` consumes this helper rather than its own ladder.
 */
export function produceGradeForLoss(share: number): string | null {
  if (!Number.isFinite(share)) return null;
  if (share >= 0.35) return 'rotted';
  if (share >= 0.25) return 'C';
  if (share >= 0.1) return 'B';
  return null;
}

/**
 * Prices a produce lot's holding conditions from the catalog window and the
 * recorded temperature/RH. Purpose: the pumpkin cool chain has real rot and
 * chilling-injury consequences rather than an advisory catalog profile.
 * Owner: crop quality; Sync: ranges come from the crop's produce handling
 * profile, never from a caller's price or grade claim.
 */
export function produceHoldingLoss(input: {
  readonly profile: ProduceHoldingProfile;
  readonly holdingHours: number;
  readonly temperatureC?: number;
  readonly relativeHumidityPct?: number;
}): ProduceHoldingOutcome {
  const hours = Math.max(0, input.holdingHours);
  const window = input.profile.short_term_holding_hours;
  const windowHours = window?.max ?? 336;
  const temperature = input.profile.safe_storage_temperature_c;
  const humidity = input.profile.safe_storage_relative_humidity_pct;
  const base = windowHours > 0 ? Math.min(1, hours / windowHours) * 0.22 : 0;
  const timeFactor = Math.min(1, hours / 48);
  const tempC = input.temperatureC;
  const rhPct = input.relativeHumidityPct;
  // A zero-hour reading has lost nothing yet: sub-band cold only projects a
  // chilled grade once the lot has actually spent time in the cold chain.
  const chilled =
    timeFactor > 0 &&
    tempC !== undefined &&
    temperature !== null &&
    tempC < temperature.min;
  const chill =
    chilled && temperature !== null
      ? Math.min(0.3, (temperature.min - (tempC as number)) * 0.04) * timeFactor
      : 0;
  const heat =
    tempC !== undefined && temperature !== null && tempC > temperature.max
      ? Math.min(0.35, (tempC - temperature.max) * 0.03) * timeFactor
      : 0;
  const dry =
    rhPct !== undefined && humidity !== null && rhPct < humidity.min
      ? Math.min(0.15, (humidity.min - rhPct) * 0.005) * timeFactor
      : 0;
  const wet =
    rhPct !== undefined && humidity !== null && rhPct > humidity.max
      ? Math.min(0.25, (rhPct - humidity.max) * 0.01) * timeFactor
      : 0;
  const lossPct = clamp(base + chill + heat + dry + wet, 0, 0.85);
  // Explicit sub-10 C injury share for pumpkin, persisted on the lot by the
  // Night holding pass. The catalog midpoint drives the generic chill above;
  // this named share keeps a warm catalogue band from hiding injury.
  const chillingPct =
    input.profile.crop_id === 'pumpkin' && chilled && typeof tempC === 'number'
      ? Math.round(
          clamp(
            (PUMPKIN_CHILLING_INJURY_MAX_C - tempC) * 4 * timeFactor,
            0,
            30,
          ) * 100,
        ) / 100
      : 0;
  const grade = chilled ? 'chilled' : produceGradeForLoss(lossPct);
  return { lossPct, grade, chilled, chillingPct };
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]]
/**
 * Grade ceiling for a winter stand whose planting-window fitness is degraded.
 * The planting-window haircut already reaches yield potential; this carries
 * the same late-sown penalty into the harvest grade so the published factor
 * reaches both ends of settlement rather than yield only.
 */
export function plantingWindowGradeCap(input: {
  readonly cropId: string;
  readonly plantingFitness?: number;
  readonly vernalizationIncluded?: boolean;
}): string | null {
  if (input.cropId !== 'winter_wheat' && input.vernalizationIncluded !== true) {
    return null;
  }
  const fitness = input.plantingFitness;
  if (typeof fitness !== 'number' || !Number.isFinite(fitness)) return null;
  if (fitness < 0.75) return 'US No. 3';
  if (fitness < 0.9) return 'US No. 2';
  return null;
}

/**
 * One-call harvest overlay for specialty crops: tare shrink, sugar grade,
 * potato curing/storability, produce fruit-water grade and holding state, and
 * alfalfa stand-age forage quality.
 */
export function harvestQualityOverlay(input: {
  readonly cropId: string;
  readonly stand: Simplify<
    Pick<CropStand, 'cumulativeQuality' | 'plantingYear'> &
      Partial<
        Pick<
          CropStand,
          | 'stage'
          | 'gddAccrued'
          | 'gddTarget'
          | 'infectionPressure'
          | 'hailDamagePct'
          | 'frostDamagePct'
          | 'etDeficitFactor'
          | 'plantingFitness'
          | 'vernalizationIncluded'
          | 'floweringHotDays'
          | 'qualityHistory'
        >
      >
  >;
  readonly field: FieldState;
  readonly daysDelayed: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly harvestMoisturePct?: number | null;
  readonly rainDamagePct?: number | undefined;
  readonly daysBeforeMaturity?: number | undefined;
  /** Freezing nights below -1 C; prices the named pumpkin frost-injury share. */
  readonly frostNightsBelowMinusOne?: number | undefined;
  /** Sclerotinia protectant/pressure truth for dry bean and sunflower. */
  readonly sprayedProtectant?: boolean | undefined;
  readonly sclerotiniaPressure?: number | undefined;
  /** Pumpkin hand-harvest handling: rough picking bruises, careful preserves grade. */
  readonly handHarvestHandling?: 'careful' | 'rough' | undefined;
  /** Potato digger id; a non-scoped digger bruises more than the crop harvester. */
  readonly diggerTypeId?: string | undefined;
  /** Field stone state in percent 0..100; stony ground bruises lifted roots. */
  readonly stoneStatePct?: number | undefined;
}): HarvestQualityOverlay {
  // Closed disease pressure is derived from persisted host/pest truth on this
  // harvest path and carried on the lot quality record. It is additive: the
  // canonical disease settlement prices grade/quantity separately, so no
  // second haircut is applied here. Unknown crops fail closed to an absent
  // record rather than a fabricated disease-free zero.
  const diseasePressure = fieldDiseasePressureFromState({
    cropId: input.cropId,
    field: input.field,
    currentYearIndex: input.yearIndex,
    stand: input.stand,
  });
  const stored = {
    cropId: input.cropId,
    storedYearIndex: input.yearIndex,
    storedDay: input.day,
    ...(DISEASE_PRESSURE_CROP_IDS.has(input.cropId) ? { diseasePressure } : {}),
  };
  // Bounded handling bruise: careful hand-picking leaves pumpkin sound; a
  // non-scoped potato digger on stony ground bruises tubers. Derived from
  // persisted field/caller truth, never from a sale-time grade label.
  // The bruise sample follows the crop's published stone sensitivity curve
  // (0.04/load x root 1.5x => 6/12/18% at loads 1/2/3), so a single stone class
  // can no longer book the same bruise sample as a fully stony seedbed.
  const stoneBruiseRiskPctValue =
    input.stoneStatePct !== undefined
      ? clamp(input.stoneStatePct, 0, 100)
      : stoneBruiseRiskPct(input.field.stoneLoad, input.cropId);
  const overlayBruisePct =
    input.cropId === 'pumpkin'
      ? input.handHarvestHandling === 'rough'
        ? 18
        : 0
      : input.cropId === 'potato'
        ? clamp(
            2 +
              stoneBruiseRiskPctValue +
              (input.diggerTypeId !== undefined &&
              !input.diggerTypeId.includes('potato')
                ? 8
                : 0),
            0,
            40,
          )
        : 0;
  if (isFlowerCropId(input.cropId)) {
    const flower = evaluateFlowerQuality({
      cropId: input.cropId,
      cumulativeQuality: input.stand.cumulativeQuality,
      infectionPressurePct: (input.stand.infectionPressure ?? 0) * 100,
      hailDamagePct: (input.stand.hailDamagePct ?? 0) * 100,
      frostDamagePct: (input.stand.frostDamagePct ?? 0) * 100,
      // `rainDamagePct` arrives as a bounded 0..1 fraction (1.0 = 30 mm over
      // the pre-cut window); the florist grade ladder scores percent damage.
      rainDamagePct: clamp(input.rainDamagePct ?? 0, 0, 1) * 100,
      waterStressPct:
        (input.stand.etDeficitFactor === undefined
          ? 1 - soilWaterFraction(input.field)
          : Math.max(0, 1 - input.stand.etDeficitFactor)) * 100,
      delayedDays: input.daysDelayed,
      floweringHotDays: input.stand.floweringHotDays ?? 0,
      pollinationFactor: flowerPollinationFactorFromHistory(
        input.stand.qualityHistory,
      ),
    });
    return {
      quantityFactor: 1,
      valueFactor: clamp(1 - (GRADE_DISCOUNTS[flower.grade] ?? 0), 0.35, 1),
      grade: flower.grade,
      moisturePct: null,
      testWeight: null,
      quality: {
        ...stored,
        handlingClass: FLOWER_HANDLING_CLASS,
        storability: 1,
        storageLossPct: 0,
        flowerQuality: flower,
      },
    };
  }
  if (input.cropId === 'potato') {
    const blightPressure =
      input.field.cropQuality?.peakBlightPressure ??
      input.field.cropQuality?.blightPressure ??
      Math.max(0, 1 - clamp(input.stand.cumulativeQuality, 0, 1));
    const cure = potatoCureOutcome({
      soilTempC: input.field.soil.temperatureC,
      ...potatoStoneAdjustedCure({
        soilTempC: input.field.soil.temperatureC,
        daysDelayed: input.daysDelayed,
        blightPressure,
        cumulativeQuality: input.stand.cumulativeQuality,
        ...(input.field.stoneLoad === undefined
          ? {}
          : { stoneLoad: input.field.stoneLoad }),
      }),
      excessNitrogenFactor: potatoExcessNitrogenGradeFactor(
        input.field.soil.nitrogenKgHa,
      ),
      ...(input.daysBeforeMaturity === undefined
        ? {}
        : { daysBeforeMaturity: input.daysBeforeMaturity }),
    });
    const bruiseCeiling = potatoBruiseCeilingFromPct(overlayBruisePct);
    return {
      quantityFactor: 1,
      valueFactor: clamp(0.75 + cure.storability * 0.25, 0.8, 1),
      grade:
        bruiseCeiling === 'sample' ||
        (bruiseCeiling === 'US No. 2' && cure.grade === 'US No. 1')
          ? bruiseCeiling
          : cure.grade,
      quality: {
        ...stored,
        handlingClass: 'root',
        curingDays: cure.curingDays,
        storability: cure.storability,
        storageLossPct: 0,
      },
    };
  }
  if (input.cropId === 'sugar_beet') {
    const water = soilWaterFraction(input.field);
    const sugar = sugarBeetQuality({
      cumulativeQuality: input.stand.cumulativeQuality,
      soilNitrogenKgHa: input.field.soil.nitrogenKgHa,
      soilWaterFraction: water,
      daysDelayed: input.daysDelayed,
    });
    const storage = sugarBeetStorability({
      sugarContentPct: sugar.sugarContentPct,
      tarePct: sugar.tarePct,
      soilWaterFraction: water,
      daysDelayed: input.daysDelayed,
    });
    return {
      quantityFactor: 1 - sugar.tarePct / 100,
      valueFactor: sugar.valueFactor,
      grade: sugar.grade,
      quality: {
        ...stored,
        handlingClass: 'root',
        sugarContentPct: sugar.sugarContentPct / 100,
        tarePct: sugar.tarePct / 100,
        storability: storage.storability,
        curingDays: storage.curingDays,
        storageLossPct: storage.storageLossPct,
      },
    };
  }
  if (input.cropId === 'alfalfa') {
    const standAgeYears = input.yearIndex - input.stand.plantingYear + 1;
    const forage = alfalfaForageQuality({
      standAgeYears,
      cumulativeQuality: input.stand.cumulativeQuality,
      cuttingDelayDays: input.daysDelayed,
      ...(input.rainDamagePct === undefined
        ? {}
        : { rainDamagePct: input.rainDamagePct }),
    });
    const hayProfile = grainHandlingCatalog.profiles.find(
      (candidate) => candidate.crop_id === 'alfalfa',
    );
    const safeMax = hayProfile?.safe_storage_moisture_pct?.max ?? 18;
    const moisture = input.harvestMoisturePct;
    const moistureExcess =
      typeof moisture === 'number' ? Math.max(0, moisture - safeMax) : 0;
    return {
      quantityFactor: 1,
      valueFactor: 1,
      grade: forage.grade,
      quality: {
        ...stored,
        handlingClass: 'forage',
        storability: clamp(
          Math.round((1 - moistureExcess * 0.08) * 100) / 100,
          0.25,
          1,
        ),
        storageLossPct: 0,
        storageId: 'barn',
        ...(typeof moisture === 'number' ? { moisturePct: moisture } : {}),
      },
    };
  }
  // Oilseeds carry a storability record from harvest so the Night quality
  // pass can age a wet high-oil lot (self-heating/spoilage-to-grade) instead of
  // leaving it bit-identical forever. State-derived: wetter-than-safe harvest
  // moisture and a poorer stand both reduce storability.
  const oilseedProfile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === marketCrop(input.cropId) &&
      candidate.handling_class === 'oilseed',
  );
  if (
    oilseedProfile !== undefined &&
    oilseedProfile.test_weight_lb_per_bu !== null
  ) {
    const safeMax = oilseedProfile.safe_storage_moisture_pct?.max ?? 10;
    const moisture = input.harvestMoisturePct;
    const moistureExcess =
      typeof moisture === 'number' ? Math.max(0, moisture - safeMax) : 0;
    const standQuality = clamp(input.stand.cumulativeQuality, 0, 1);
    return {
      quantityFactor: 1,
      valueFactor: 1,
      grade: null,
      quality: {
        ...stored,
        handlingClass: 'oilseed',
        storability: clamp(
          Math.round(
            (1 - moistureExcess * 0.08 - (1 - standQuality) * 0.15) * 100,
          ) / 100,
          0.25,
          1,
        ),
        storageLossPct: 0,
        holdingTempC: rangeMidpoint(
          oilseedProfile.safe_storage_temperature_c,
          15,
        ),
      },
    };
  }
  const produce = produceHoldingProfileForCrop(input.cropId);
  if (produce !== undefined) {
    const moisture = input.harvestMoisturePct;
    const idealMax = produce.ideal_harvest_moisture_pct?.max;
    const mature =
      input.stand.stage === 'mature' ||
      (input.stand.gddAccrued !== undefined &&
        input.stand.gddTarget !== undefined &&
        input.stand.gddAccrued >= input.stand.gddTarget * 0.95);
    const immature =
      !mature &&
      typeof moisture === 'number' &&
      idealMax !== undefined &&
      moisture > idealMax;
    // Named pumpkin frost fruit-injury share with its grade ceiling, so a
    // frosted mature stand prices injury instead of only the generic factor.
    const frostInjury =
      input.cropId === 'pumpkin'
        ? pumpkinFrostInjuryPct({
            cropId: input.cropId,
            frostNightsBelowMinusOne: input.frostNightsBelowMinusOne ?? 0,
          })
        : 0;
    const frostCeiling = pumpkinFrostGradeCeiling(frostInjury);
    const frostValueFactor = 1 - Math.min(0.3, (frostInjury / 100) * 0.75);
    const baseGrade = immature ? 'immature' : frostCeiling;
    const bruiseCeiling =
      input.cropId === 'pumpkin'
        ? overlayBruisePct >= 25
          ? 'C'
          : overlayBruisePct >= 10
            ? 'B'
            : null
        : null;
    const grade =
      bruiseCeiling === 'C' ||
      (bruiseCeiling === 'B' &&
        (baseGrade === null || baseGrade === 'immature' || baseGrade === 'A'))
        ? bruiseCeiling
        : baseGrade;
    return {
      quantityFactor: 1 - frostInjury / 100,
      valueFactor:
        Math.round((immature ? 0.85 : 1) * frostValueFactor * 1000) / 1000,
      grade,
      quality: {
        ...stored,
        handlingClass: 'produce',
        storability: 1,
        storageLossPct: 0,
        // Holding temperature/RH stay unrecorded until the agent actually
        // calls `hold_produce`; the Night pass falls back to ambient weather
        // instead of the catalog optimum.
      },
    };
  }
  // Sclerotinia timing for dry bean and sunflower when the harvest branch
  // passes its protectant/pressure truth; otherwise the neutral default holds.
  if (
    (input.cropId === 'dry_bean' || input.cropId === 'sunflower') &&
    input.sclerotiniaPressure !== undefined
  ) {
    const timing = sclerotiniaTimingGrade({
      sprayedProtectant: input.sprayedProtectant === true,
      diseasePressure: input.sclerotiniaPressure,
    });
    return {
      quantityFactor: 1,
      valueFactor: timing.valueFactor,
      grade: timing.grade,
      quality: stored,
    };
  }
  // Immature-grain dock for corn: a stand cut before it finishes grain fill
  // loses test weight and value. The day count is derived from the stand's own
  // GDD history (never a caller claim); a three-day tolerance absorbs normal
  // stage-boundary noise, then value falls 1%/day capped at 20%.
  if (input.cropId === 'corn' || input.cropId === 'corn_early') {
    const daysEarly = Math.max(0, input.daysBeforeMaturity ?? 0);
    const immatureDock = Math.min(0.2, Math.max(0, daysEarly - 3) * 0.01);
    return {
      quantityFactor: 1,
      valueFactor: 1 - immatureDock,
      grade: plantingWindowGradeCap({
        cropId: input.cropId,
        plantingFitness: input.stand.plantingFitness,
        vernalizationIncluded: input.stand.vernalizationIncluded,
      }),
      ...(DISEASE_PRESSURE_CROP_IDS.has(input.cropId)
        ? { quality: stored }
        : {}),
    };
  }
  return {
    quantityFactor: 1,
    valueFactor: 1,
    grade: plantingWindowGradeCap({
      cropId: input.cropId,
      plantingFitness: input.stand.plantingFitness,
      vernalizationIncluded: input.stand.vernalizationIncluded,
    }),
    ...(DISEASE_PRESSURE_CROP_IDS.has(input.cropId) ? { quality: stored } : {}),
  };
}

/** Crop-quality record written back while a potato stand is growing. */
export function fieldCropQuality(
  cropId: string,
  blightPressure: number,
  previous?: FieldCropQualityState,
  day?: number,
): FieldCropQualityState {
  const daily = clamp(blightPressure, 0, 1);
  const previousPeak = clamp(
    previous?.peakBlightPressure ?? previous?.blightPressure ?? 0,
    0,
    1,
  );
  const peakBlightPressure = Math.max(previousPeak, daily);
  const peakBlightDay =
    peakBlightPressure === daily && daily > 0
      ? (day ?? previous?.peakBlightDay)
      : previous?.peakBlightDay;
  return {
    cropId,
    blightPressure: daily,
    peakBlightPressure,
    ...(peakBlightDay === undefined ? {} : { peakBlightDay }),
  };
}

/** Multiplier on the storability-derived monthly loss for a root lot held outside
 * the catalog cellar band (4-10 C / 90-95% RH): warm or dry holding accelerates rot.
 * Absent readings return exactly 1 (neutral storability-only path).
 *
 * `curing` switches the active band to the catalog potato cure band (13-16 C),
 * so the wound-healing cure is not punished as if it were warm storage. */
export function rootCellarConditionMultiplier(
  temperatureC: number | undefined,
  relativeHumidityPct: number | undefined,
  bruisePct?: number | null,
  cellarRotPct?: number | null,
  curing = false,
): number {
  if (
    temperatureC === undefined &&
    relativeHumidityPct === undefined &&
    bruisePct === undefined &&
    cellarRotPct === undefined
  ) {
    return 1;
  }
  const temp =
    typeof temperatureC === 'number' && Number.isFinite(temperatureC)
      ? temperatureC
      : curing
        ? potatoCureBand().temperatureC.min
        : 7;
  const humidity =
    typeof relativeHumidityPct === 'number' &&
    Number.isFinite(relativeHumidityPct)
      ? relativeHumidityPct
      : 92;
  const band = curing ? potatoCureBand().temperatureC : { min: 4, max: 10 };
  const warm = Math.max(0, temp - band.max) * 0.12;
  const cold = Math.max(0, band.min - temp) * 0.04;
  const dry = Math.max(0, 90 - humidity) * 0.02;
  const bruiseShare =
    typeof bruisePct === 'number' && Number.isFinite(bruisePct)
      ? clamp(bruisePct / 100, 0, 0.5)
      : 0;
  const rotShare =
    typeof cellarRotPct === 'number' && Number.isFinite(cellarRotPct)
      ? clamp(cellarRotPct / 100, 0, 0.6)
      : 0;
  return clamp(
    (1 + warm + cold + dry) * (1 + bruiseShare * 0.4 + rotShare),
    1,
    3,
  );
}

/** Derived cellar climate for a stored root lot. */
export interface RootCellarClimateReading {
  readonly temperatureC: number;
  readonly relativeHumidityPct: number;
  readonly structureConditionPct: number;
  readonly ventilationEffective: boolean;
  readonly source: 'derived';
}

/**
 * Derives the temperature and humidity a root cellar actually holds from its
 * persisted structure condition, the outdoor weather and its ventilation
 * setting. Purpose: caller-supplied temperature/humidity is provenance only,
 * so night decay reads a state-derived climate; a failed, unventilated or hot
 * outdoor cellar drifts toward ambient and spoils faster. Owner: crop quality;
 * Sync: the cure band comes from `potatoCureBand()`, the holding band from the
 * catalog root profile.
 */
export function deriveRootCellarClimate(input: {
  readonly outdoorTemperatureC?: number;
  readonly outdoorRelativeHumidityPct?: number;
  readonly structureConditionPct?: number;
  readonly ventilationOn?: boolean;
  readonly curing?: boolean;
  readonly targetTemperatureC?: number;
  readonly targetRelativeHumidityPct?: number;
}): RootCellarClimateReading {
  const temperatureBand = input.curing
    ? potatoCureBand().temperatureC
    : { min: 4, max: 10 };
  const bandTargetTemperatureC = (temperatureBand.min + temperatureBand.max) / 2;
  const targetTemperatureC =
    typeof input.targetTemperatureC === 'number' &&
    Number.isFinite(input.targetTemperatureC)
      ? input.targetTemperatureC
      : bandTargetTemperatureC;
  const targetRelativeHumidityPct =
    typeof input.targetRelativeHumidityPct === 'number' &&
    Number.isFinite(input.targetRelativeHumidityPct)
      ? input.targetRelativeHumidityPct
      : 92;
  const condition = clamp(input.structureConditionPct ?? 100, 0, 100);
  const ventilation = input.ventilationOn !== false;
  const control =
    (ventilation ? 0.85 : 0.4) * (0.4 + 0.6 * (condition / 100));
  const outdoorTemperatureC =
    typeof input.outdoorTemperatureC === 'number' &&
    Number.isFinite(input.outdoorTemperatureC)
      ? input.outdoorTemperatureC
      : targetTemperatureC;
  const outdoorRelativeHumidityPct =
    typeof input.outdoorRelativeHumidityPct === 'number' &&
    Number.isFinite(input.outdoorRelativeHumidityPct)
      ? input.outdoorRelativeHumidityPct
      : targetRelativeHumidityPct;
  return {
    temperatureC:
      Math.round(
        (targetTemperatureC * control +
          outdoorTemperatureC * (1 - control)) *
          10,
      ) / 10,
    relativeHumidityPct:
      Math.round(
        (targetRelativeHumidityPct * control +
          outdoorRelativeHumidityPct * (1 - control)) *
          10,
      ) / 10,
    structureConditionPct: condition,
    ventilationEffective:
      ventilation && condition > STRUCTURE_FAILED_CONDITION_PCT,
    source: 'derived',
  };
}

/** Resolves the derived cellar climate for a lot from run state and weather. */
export function derivedRootCellarClimateForLot(
  lot: InventoryLotState,
  state: FarmState | undefined,
  clock: SimClock,
  structures: readonly StructureState[] = [],
  curing = false,
): RootCellarClimateReading {
  const structure =
    lot.storageStructureId === undefined
      ? undefined
      : structures.find((candidate) => candidate.id === lot.storageStructureId);
  const weather =
    state === undefined
      ? undefined
      : weatherForStateRead({
          seed: state.runConfig?.weatherSeed ?? 'farmbench',
          climate: state.climate,
          yearIndex: clock.yearIndex,
          day: clock.day,
        });
  return deriveRootCellarClimate({
    ...(weather === undefined
      ? {}
      : {
          outdoorTemperatureC: (weather.tMinC + weather.tMaxC) / 2,
          outdoorRelativeHumidityPct: weather.relativeHumidityPct,
        }),
    ...(structure === undefined
      ? {}
      : { structureConditionPct: structure.condition }),
    ...(structure?.holdingTempC === undefined
      ? {}
      : { targetTemperatureC: structure.holdingTempC }),
    ...(structure?.holdingRhPct === undefined
      ? {}
      : { targetRelativeHumidityPct: structure.holdingRhPct }),
    ...(lot.storageQuality?.ventilationOn === undefined
      ? {}
      : { ventilationOn: lot.storageQuality.ventilationOn }),
    curing,
  });
}

/**
 * Bounded potato cellar rot-clock share (percent 0..60). Purpose: warm or wet
 * holding past the catalog root window accrues a lot-explicit rot share that
 * the nightly cellar multiplier consumes. Owner: crop quality; Sync: window
 * from `rootHoldingDays('potato')`, readings persisted at store entry. The
 * clock starts after the post-harvest cure (`curingDays`): a lot curing at
 * 13-16 C is not rotting, and only post-cure time accrues the rot share.
 */
export function potatoCellarRotSharePct(input: {
  readonly elapsedDays: number;
  readonly holdingWindowDays?: number;
  readonly curingDays?: number;
  readonly temperatureC?: number;
  readonly relativeHumidityPct?: number;
}): number {
  if (!Number.isFinite(input.elapsedDays) || input.elapsedDays <= 0) {
    return 0;
  }
  const curedElapsedDays = Math.max(
    0,
    input.elapsedDays - Math.max(0, input.curingDays ?? 0),
  );
  if (curedElapsedDays <= 0) return 0;
  const window = input.holdingWindowDays ?? rootHoldingDays('potato').days;
  const timeFactor = clamp(curedElapsedDays / Math.max(1, window), 0, 1.5);
  const temp =
    typeof input.temperatureC === 'number' &&
    Number.isFinite(input.temperatureC)
      ? input.temperatureC
      : 7;
  const rh =
    typeof input.relativeHumidityPct === 'number' &&
    Number.isFinite(input.relativeHumidityPct)
      ? input.relativeHumidityPct
      : 92;
  const warm = clamp((temp - 10) * 6, 0, 40);
  const wet = clamp((rh - 95) * 1, 0, 30);
  return Math.round(clamp((3 + warm + wet) * timeFactor, 0, 60) * 10) / 10;
}

/** Applies one night of storage shrink to lots carrying a storability record. */
export function advanceStoredCropQuality(
  lots: readonly InventoryLotState[],
  clock: SimClock,
  structures: readonly StructureState[] = [],
  state?: FarmState,
): readonly InventoryLotState[] {
  const currentOrdinal = clock.yearIndex * 365 + clock.day;
  let changed = false;
  const next = lots.map((lot) => {
    const quality = lot.storageQuality;
    // Ornamental bunches decay by vase life, not grain number or produce rot: a cold-held
    // flower lot downgrades monotonically without ever acquiring a US-number or rotted label.
    if (quality?.handlingClass === FLOWER_HANDLING_CLASS) {
      // Processed flower goods and graded lots carry their own shelf-life
      // clock (`advancePostharvestNight`); running vase-life decay on the same
      // lot would give it two independent expiry clocks.
      if (
        lot.productId.startsWith('processed_') ||
        lot.id.includes('-GRADED') ||
        (lot as { readonly gradedAtYearIndex?: number }).gradedAtYearIndex !==
          undefined
      ) {
        return lot;
      }
      const flower = quality.flowerQuality;
      if (
        flower === undefined ||
        quality.storedYearIndex === undefined ||
        quality.storedDay === undefined
      ) {
        return lot;
      }
      const storedOrdinal = quality.storedYearIndex * 365 + quality.storedDay;
      if (currentOrdinal <= storedOrdinal) return lot;
      if (
        quality.lastFlowerDecayOrdinal !== undefined &&
        quality.lastFlowerDecayOrdinal >= currentOrdinal
      ) {
        return lot;
      }
      const days =
        quality.lastFlowerDecayOrdinal === undefined
          ? 1
          : Math.max(1, currentOrdinal - quality.lastFlowerDecayOrdinal);
      const linkedCooler =
        lot.storageStructureId === undefined
          ? undefined
          : structures.find(
              (candidate) => candidate.id === lot.storageStructureId,
            );
      const coolingHealthy =
        state === undefined
          ? linkedCooler === undefined
            ? undefined
            : linkedCooler.condition > STRUCTURE_FAILED_CONDITION_PCT
          : linkedCooler !== undefined && flowerLotCoolingGate(state, lot).ok;
      const persistedHoldingMode = quality.holdingMode;
      // An unheld lot never entered a cooler, so its decay runs on the
      // published no-cooler curve regardless of any stamped setpoint: a
      // harvest-time temperature stamp must not make raw stock look cooled.
      const holdingMode: 'cooler' | 'no_cooler' =
        lot.storageStructureId === undefined
          ? 'no_cooler'
          : (persistedHoldingMode ??
            (coolingHealthy === false ? 'no_cooler' : 'cooler'));
      const useCooler = holdingMode === 'cooler' && linkedCooler !== undefined;
      const decayed = advanceFlowerQuality({
        quality: flower,
        days,
        holdingMode,
        ...(useCooler
          ? {
              ...(linkedCooler?.holdingTempC === undefined
                ? {}
                : { holdingTemperatureC: linkedCooler.holdingTempC }),
              ...(linkedCooler?.holdingRhPct === undefined
                ? {}
                : { holdingRhPct: linkedCooler.holdingRhPct }),
            }
          : holdingMode === 'cooler'
            ? {
                ...(quality.holdingTempC === undefined
                  ? {}
                  : { holdingTemperatureC: quality.holdingTempC }),
                ...(quality.holdingRhPct === undefined
                  ? {}
                  : { holdingRhPct: quality.holdingRhPct }),
              }
            : {}),
        spoilageFactor:
          holdingMode === 'no_cooler'
            ? 1
            : linkedCooler === undefined
              ? 1
              : state === undefined
                ? flowerCoolerSpoilageFactor(linkedCooler)
                : failedStorageSpoilageFactor(state, lot.storageStructureId),
      });
      const unchanged =
        decayed.grade === flower.grade &&
        decayed.turgorPct === flower.turgorPct &&
        decayed.damagePct === flower.damagePct &&
        decayed.remainingVaseLifeDays === flower.remainingVaseLifeDays;
      const beforeIndex = FLOWER_GRADES.indexOf(flower.grade);
      const afterIndex = FLOWER_GRADES.indexOf(decayed.grade);
      const targetLoss = clamp(
        Math.max(0, afterIndex - beforeIndex) * 0.01,
        0,
        0.05,
      );
      const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 1);
      const appliedLoss = Math.max(targetLoss, previousLoss);
      const keep = (1 - appliedLoss) / (1 - previousLoss);
      // A vase-life downgrade moves the lot onto a deeper grade haircut, so the
      // persisted book value must follow the grade: a `cull` bunch lot cannot
      // keep its florist_a book value and rely only on the NAV haircut.
      const gradeDiscountBefore = GRADE_DISCOUNTS[flower.grade] ?? 0;
      const gradeDiscountAfter = GRADE_DISCOUNTS[decayed.grade] ?? 0;
      const gradeKeep =
        (1 - gradeDiscountAfter) / Math.max(0.01, 1 - gradeDiscountBefore);
      changed = true;
      return {
        ...lot,
        ...(unchanged ? {} : { grade: decayed.grade }),
        ...(lot.unit === FLOWER_SALE_UNIT
          ? { quantity: Math.round(lot.quantity * keep) }
          : {}),
        valueCents: Math.round(lot.valueCents * keep * gradeKeep),
        storageQuality: {
          ...quality,
          ...(unchanged ? {} : { flowerQuality: decayed }),
          storageLossPct: appliedLoss,
          lastFlowerDecayOrdinal: currentOrdinal,
        },
      };
    }
    if (
      quality === undefined ||
      quality.storability === undefined ||
      quality.storedYearIndex === undefined ||
      quality.storedDay === undefined
    ) {
      return lot;
    }
    const storedOrdinal = quality.storedYearIndex * 365 + quality.storedDay;
    const elapsed = currentOrdinal - storedOrdinal;
    if (elapsed <= 0) return lot;
    if (quality.handlingClass === 'forage') {
      const storageId = quality.storageId;
      const band =
        storageId !== undefined && Object.hasOwn(FORAGE_STORAGE, storageId)
          ? FORAGE_STORAGE[storageId as keyof typeof FORAGE_STORAGE]
          : FORAGE_STORAGE.barn;
      const moistureMultiplier = forageMoistureSpoilageMultiplier(
        quality.moisturePct ?? 0,
        forageSafeMoistureMaxPct(quality.cropId ?? lot.productId),
      );
      const monthly = (band.monthlyLossPct * moistureMultiplier) / 100;
      const targetLoss = clamp(1 - (1 - monthly) ** (elapsed / 30), 0, 0.95);
      const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 0.95);
      if (targetLoss <= previousLoss + 1e-9) return lot;
      const keep = (1 - targetLoss) / (1 - previousLoss);
      const grade =
        lot.grade === null || lot.grade === undefined
          ? lot.grade
          : targetLoss > 0.12
            ? 'sample'
            : targetLoss > 0.05 && lot.grade === 'US No. 1'
              ? 'US No. 2'
              : lot.grade;
      const owned = quality.nightlySpoilageOwned === true;
      changed = true;
      return {
        ...lot,
        ...(owned
          ? {}
          : {
              quantity: Math.round(lot.quantity * keep),
              valueCents: Math.round(lot.valueCents * keep),
            }),
        ...(grade === lot.grade ? {} : { grade }),
        storageQuality: { ...quality, storageLossPct: targetLoss },
      };
    }
    if (quality.handlingClass === 'produce') {
      const profile = produceHoldingProfileForCrop(
        quality.cropId ?? lot.productId,
      );
      if (profile === undefined) return lot;
      // Without a recorded reading the lot sits at ambient weather: an
      // unrecorded produce lot must not silently hold at the catalog optimum.
      const ambient = ambientProduceHoldingConditions(state, clock);
      const temperatureC = quality.holdingTempC ?? ambient?.temperatureC;
      const relativeHumidityPct =
        quality.holdingRhPct ?? ambient?.relativeHumidityPct;
      const outcome = produceHoldingLoss({
        profile,
        holdingHours: elapsed * 24,
        ...(temperatureC === undefined ? {} : { temperatureC }),
        ...(relativeHumidityPct === undefined ? {} : { relativeHumidityPct }),
      });
      // Bruise stamped at harvest/handling sets a growing loss floor: a
      // bruised lot rots faster in holding and no caller label clears it.
      const bruiseBase = clamp((lot.bruisePct ?? 0) / 100, 0, 0.5);
      const chillingShare = clamp(outcome.chillingPct / 100, 0, 0.3);
      const priorChilling = clamp((quality.chillingPct ?? 0) / 100, 0, 0.3);
      const bruiseFloor = Math.min(
        0.6,
        bruiseBase * (1 + Math.min(1, elapsed / 30) * 0.2) + chillingShare,
      );
      const bruisedLoss = Math.max(outcome.lossPct, bruiseFloor, priorChilling);
      const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 1);
      if (bruisedLoss <= previousLoss + 1e-9) return lot;
      changed = true;
      const keep = (1 - bruisedLoss) / (1 - previousLoss);
      return {
        ...lot,
        // Mass loss shrinks quantity and value together, matching the root and
        // grain branches so haul math and harvest summaries agree.
        quantity: Math.max(0, Math.round(lot.quantity * keep)),
        valueCents: Math.round(lot.valueCents * keep),
        ...(outcome.grade === null ? {} : { grade: outcome.grade }),
        storageQuality: {
          ...quality,
          storageLossPct: bruisedLoss,
          settledLossPct: bruisedLoss,
          chillingPct:
            Math.round(
              Math.max(quality.chillingPct ?? 0, outcome.chillingPct) * 100,
            ) / 100,
        },
      };
    }
    const idealMonthlyLoss = clamp(
      (1 - clamp(quality.storability, 0, 1)) * 30,
      0.01,
      0.12,
    );
    const isPotatoRoot =
      quality.cropId === 'potato' || lot.productId === 'potato';
    const curingDays = isPotatoRoot ? Math.max(0, quality.curingDays ?? 0) : 0;
    const curing = isPotatoRoot && elapsed < curingDays;
    // Caller-reported readings are provenance only: when the run state is
    // available the effective cellar climate is derived from persisted
    // structure condition, outdoor weather and the ventilation setting, so an
    // agent cannot declare ideal conditions.
    const derivedClimate =
      state === undefined
        ? undefined
        : derivedRootCellarClimateForLot(lot, state, clock, structures, curing);
    const cellarTemperatureC =
      derivedClimate?.temperatureC ?? quality.holdingTempC;
    const cellarRhPct =
      derivedClimate?.relativeHumidityPct ?? quality.holdingRhPct;
    const rotSharePct = isPotatoRoot
      ? Math.max(
          clamp(quality.cellarRotPct ?? 0, 0, 60),
          potatoCellarRotSharePct({
            elapsedDays: elapsed,
            curingDays,
            ...(cellarTemperatureC === undefined
              ? {}
              : { temperatureC: cellarTemperatureC }),
            ...(cellarRhPct === undefined
              ? {}
              : { relativeHumidityPct: cellarRhPct }),
          }),
        )
      : 0;
    const cellarMultiplier = rootCellarConditionMultiplier(
      cellarTemperatureC,
      cellarRhPct,
      lot.bruisePct ?? 0,
      rotSharePct,
      curing,
    );
    const clampMultiplier =
      quality.clampCondition === undefined
        ? 1
        : ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER[quality.clampCondition];
    const rootLot = isRootWeightLot(lot.productId, lot.unit);
    const structure =
      rootLot && lot.storageStructureId !== undefined
        ? structures.find(
            (candidate) => candidate.id === lot.storageStructureId,
          )
        : undefined;
    const conditionFactor =
      structure === undefined
        ? 1
        : rootStructureConditionFactor(structure.condition);
    const ventilationFactor = quality.ventilationOn === false ? 1.5 : 1;
    // Holding beyond the planned 10-30 day clamp window accelerates spoilage:
    // a lot kept past its persisted `clampHoldDays` can no longer hold at the
    // same rate as one sold inside the window. The factor is 1 inside the
    // window and grows to 3x two hold-windows past it.
    const clampHoldDays = quality.clampHoldDays;
    const holdOverrunDays =
      clampHoldDays === undefined ? 0 : Math.max(0, elapsed - clampHoldDays);
    const holdOverrunFactor =
      1 + Math.min(2, holdOverrunDays / Math.max(1, clampHoldDays ?? 30));
    const monthlyLoss = clamp(
      idealMonthlyLoss *
        cellarMultiplier *
        clampMultiplier *
        conditionFactor *
        ventilationFactor *
        holdOverrunFactor,
      0.01,
      0.6,
    );
    const rootBruiseFloor =
      clamp((lot.bruisePct ?? 0) / 100, 0, 0.5) *
      (1 + Math.min(1, elapsed / 30) * 0.2);
    const targetLoss = clamp(
      Math.max(
        1 - (1 - monthlyLoss) ** (elapsed / 30),
        isPotatoRoot ? rootBruiseFloor : 0,
      ),
      0,
      0.95,
    );
    const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 0.95);
    const cureElapsedDays = isPotatoRoot
      ? Math.min(elapsed, curingDays)
      : undefined;
    const curedAtOrdinal = isPotatoRoot
      ? storedOrdinal + curingDays
      : undefined;
    const cureStateChanged =
      cureElapsedDays !== undefined &&
      (quality.cureElapsedDays ?? 0) < cureElapsedDays;
    // Sugar/tare clamp decay is incremental: only the days since the last
    // Night pass may be subtracted from the already-decayed values, capped at
    // 90 total storage days.
    const sugarDecayEligible =
      quality.cropId === 'sugar_beet' &&
      quality.sugarContentPct !== undefined &&
      quality.tarePct !== undefined;
    const sugarDecayDays = sugarDecayEligible
      ? Math.max(
          0,
          Math.min(elapsed, 90) -
            (quality.lastSugarDecayOrdinal === undefined
              ? 0
              : Math.min(
                  90,
                  Math.max(0, quality.lastSugarDecayOrdinal - storedOrdinal),
                )),
        )
      : 0;
    // Grain lots (malting/feed) regrade in place: bushel shrink is already
    // charged once by the Night grain-shrink pass, so this sweep only ages
    // their grade and records the loss share.
    if (
      !isRootWeightLot(lot.productId, lot.unit) &&
      (lot.grade === 'malting' || lot.grade === 'feed')
    ) {
      const regraded = grainGradeAfterStorageDays(
        lot.grade,
        elapsed,
        isStorageSensitiveCrop(lot.productId),
      );
      // Malting/feed lots take the same germination decay as every other barley
      // lot. The early-return branch must not leave germination frozen at its
      // harvest snapshot: an overheated/wet-held malting lot falls to feed as
      // soon as germination energy drops below the malting gate.
      const storedGermination =
        lot.productId === 'barley' && typeof lot.germinationPct === 'number'
          ? decayedGerminationPct(
              lot.germinationPct,
              elapsed,
              lot.moisturePct ?? null,
              lot.heatDamageApplied !== undefined,
            )
          : undefined;
      const germinationChanged =
        storedGermination !== undefined &&
        storedGermination !== lot.germinationPct;
      const nextGrade =
        germinationChanged && storedGermination < 95 && regraded === 'malting'
          ? 'feed'
          : regraded;
      if (
        nextGrade === lot.grade &&
        !germinationChanged &&
        Math.abs(targetLoss - previousLoss) <= 1e-9
      ) {
        return lot;
      }
      changed = true;
      return {
        ...lot,
        ...(nextGrade === lot.grade ? {} : { grade: nextGrade }),
        ...(germinationChanged ? { germinationPct: storedGermination } : {}),
        storageQuality: { ...quality, storageLossPct: targetLoss },
      };
    }
    if (
      targetLoss <= previousLoss + 1e-9 &&
      !cureStateChanged &&
      sugarDecayDays <= 0
    )
      return lot;
    const keep = (1 - targetLoss) / (1 - previousLoss);
    changed = true;
    let grade =
      lot.grade === null || lot.grade === undefined
        ? null
        : rootLot
          ? regradedRootGrade(lot.grade, targetLoss)
          : grainGradeAfterStorageDays(
              lot.grade,
              elapsed,
              isStorageSensitiveCrop(lot.productId),
            );
    // Barley germination decays in storage: an overheated or wet-held lot
    // loses germination energy that the malting gate reads at every outlet.
    const storedGermination =
      lot.productId === 'barley' && typeof lot.germinationPct === 'number'
        ? decayedGerminationPct(
            lot.germinationPct,
            elapsed,
            lot.moisturePct ?? null,
            lot.heatDamageApplied !== undefined,
          )
        : undefined;
    let nextStorageQuality = {
      ...quality,
      storageLossPct: targetLoss,
      settledLossPct: targetLoss,
      ...(isPotatoRoot
        ? {
            cellarRotPct: Math.round(rotSharePct * 10) / 10,
            ...(cureElapsedDays === undefined ? {} : { cureElapsedDays }),
            ...(curedAtOrdinal === undefined ? {} : { curedAtOrdinal }),
          }
        : {}),
    };
    let qualityKeep = 1;
    // Sugar beet sucrose falls and soil tare rises with clamp conditions; the
    // lot regrades from those measured values so the value factor moves with
    // rot instead of staying frozen at its harvest snapshot.
    if (sugarDecayEligible && sugarDecayDays > 0) {
      const sugarPct = (quality.sugarContentPct ?? 0) * 100;
      const tarePct = (quality.tarePct ?? 0) * 100;
      const decayMultiplier = clampMultiplier * holdOverrunFactor;
      const nextSugarPct = clamp(
        sugarPct - sugarDecayDays * 0.015 * decayMultiplier,
        SUGAR_BEET_QUALITY_BANDS.sugarContentPct.min,
        SUGAR_BEET_QUALITY_BANDS.sugarContentPct.max,
      );
      const nextTarePct = clamp(
        tarePct + sugarDecayDays * 0.01 * decayMultiplier,
        SUGAR_BEET_QUALITY_BANDS.tarePct.min,
        SUGAR_BEET_QUALITY_BANDS.tarePct.max,
      );
      const beforeFactor = sugarBeetValueFactorForMeasuredQuality(
        sugarPct,
        tarePct,
      );
      const afterFactor = sugarBeetValueFactorForMeasuredQuality(
        nextSugarPct,
        nextTarePct,
      );
      qualityKeep = clamp(afterFactor / Math.max(beforeFactor, 1e-6), 0.6, 1);
      grade = sugarBeetGradeForMeasuredQuality(nextSugarPct, nextTarePct);
      nextStorageQuality = {
        ...nextStorageQuality,
        sugarContentPct: nextSugarPct / 100,
        tarePct: nextTarePct / 100,
        lastSugarDecayOrdinal: currentOrdinal,
      };
    }
    // Bushel grain and pounds-denominated oilseed lots are already shrunk by
    // the Night grain-shrink pass in market-system; this sweep records only
    // the loss share and grade so quantity/value are never debited twice.
    const nightGrainOwned = lot.unit === 'bu' || isGrainWeightLot(lot);
    return {
      ...lot,
      ...(nightGrainOwned
        ? {}
        : {
            quantity: Math.round(lot.quantity * keep),
            valueCents: Math.round(lot.valueCents * keep * qualityKeep),
          }),
      ...(grade === null ? {} : { grade }),
      ...(storedGermination === undefined ||
      storedGermination === lot.germinationPct
        ? {}
        : {
            grade:
              storedGermination < 95 && grade === 'malting' ? 'feed' : grade,
            germinationPct: storedGermination,
          }),
      storageQuality: nextStorageQuality,
    };
  });
  if (!changed) return lots;
  return next.filter((lot) => lot.quantity > 0);
}

/** Fraction of soil water available between wilting point and field capacity. */
export function soilWaterFraction(field: FieldState): number {
  const available = field.soil.fieldCapacityMm - field.soil.wiltingPointMm;
  if (available <= 0) return 0;
  return clamp(
    (field.soil.waterMm - field.soil.wiltingPointMm) / available,
    0,
    1,
  );
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/**
 * Pathogen host groups: sorghum and the small grains share soilborne inoculum,
 * so a preceding wheat/barley/oat/rye crop raises pressure for the next
 * sorghum; sunflower, dry bean and canola share Sclerotinia, so either host raises
 * pressure for the others even though their same-crop intervals differ.
 * Crops absent from this map keep same-crop-only pressure.
 */
export const ROTATION_PATHOGEN_HOST_GROUPS: Readonly<Record<string, string>> = {
  // Solanaceous host seam: potato shares soilborne inoculum with other
  // solanaceous predecessors. Only potato is catalogued today; the group keeps
  // `rotationPathogenPressure` host-aware when a tomato/pepper/eggplant crop is
  // added, without changing other crops' same-crop-only behaviour.
  potato: 'solanaceae',
  // `corn_early` is a management variant of `corn`, not a separate pathogen
  // host: continuous-corn yield pressure counts both ids together, so rotation
  // inoculum must do the same. Keeping them in one group closes the split where
  // corn -> corn_early previously scored zero pathogen pressure.
  corn: 'corn_row_crop',
  corn_early: 'corn_row_crop',
  sorghum: 'sorghum_small_grain',
  winter_wheat: 'sorghum_small_grain',
  spring_wheat: 'sorghum_small_grain',
  barley: 'sorghum_small_grain',
  oats: 'sorghum_small_grain',
  rye: 'sorghum_small_grain',
  sunflower: 'sclerotinia',
  dry_bean: 'sclerotinia',
  canola: 'sclerotinia',
  sunflower_flowers: 'sclerotinia',
  // Cut flowers share the Sclerotinia host group with sunflower and dry bean,
  // so a tight rotation across any of the three prices succession pressure.
  cut_flowers: 'sclerotinia',
  // Perennial fruit blocks are soilborne-inoculum hosts: succession after one prices
  // pressure through the same host-group path as annual rotations.
  apple: 'orchard_replant',
  peach: 'orchard_replant',
  cherry: 'orchard_replant',
  grape: 'orchard_replant',
  strawberry: 'orchard_replant',
};

/** Minimum years between host crops for soilborne pathogens and cysts. */
export const ROTATION_INTERVAL_YEARS: Readonly<Record<string, number>> = {
  potato: 3,
  sugar_beet: 3,
  canola: 2,
  dry_bean: 3,
  sunflower: 2,
  alfalfa: 3,
  corn: 1,
  corn_early: 1,
  soybean: 1,
  winter_wheat: 1,
  barley: 1,
  oats: 1,
  sorghum: 1,
  pumpkin: 2,
  cover_mix: 0,
  // Annual ornamental flowers share the sclerotinia host group, so a repeat
  // planting on the same ground carries the same interval as the other hosts.
  cut_flowers: 2,
  sunflower_flowers: 2,
};

/** Years since the crop last appeared in the bounded field history. */
export function yearsSinceCrop(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
  currentYearIndex: number,
): number | null {
  const records = history ?? [];
  let lastYear: number | null = null;
  for (const record of records) {
    if (
      record.cropId === cropId &&
      (lastYear === null || record.yearIndex > lastYear)
    ) {
      lastYear = record.yearIndex;
    }
  }
  if (lastYear === null) return null;
  return Math.max(0, currentYearIndex - lastYear);
}

/**
 * Soilborne pathogen/cyst inoculum from a tight rotation. Each recent host
 * crop adds pressure; the published interval decays it.
 */
export function rotationPathogenPressure(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
): number {
  const records = history ?? [];
  if (records.length === 0) return 0;
  const interval = Math.max(1, ROTATION_INTERVAL_YEARS[cropId] ?? 1);
  const recent = records.slice(-interval * 2);
  const hostGroup = ROTATION_PATHOGEN_HOST_GROUPS[cropId];
  const isHost = (id: string): boolean =>
    hostGroup === undefined
      ? id === cropId
      : (ROTATION_PATHOGEN_HOST_GROUPS[id] ?? id) === hostGroup;
  const sameCrop = recent.filter((record) => isHost(record.cropId)).length;
  if (sameCrop === 0) return 0;
  const consecutive = (() => {
    let count = 0;
    for (let index = recent.length - 1; index >= 0; index -= 1) {
      if (!isHost(recent[index]?.cropId ?? '')) break;
      count += 1;
    }
    return count;
  })();
  return Math.max(
    0,
    Math.min(1, sameCrop / (interval + 1) + consecutive * 0.12),
  );
}

/** Weed seedbank pressure from recent escapes and weed-prone rotations. */
export function rotationWeedPressure(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
): number {
  // "Last" and "recent" mean the latest seasons, so order by year before
  // reading tails; callers may hand over an unordered history series.
  const records = [...(history ?? [])].sort(
    (left, right) => left.yearIndex - right.yearIndex,
  );
  if (records.length === 0) return 0;
  const last = records.at(-1)?.cropId;
  const legumeBefore =
    last === 'soybean' || last === 'alfalfa' || last === 'cover_mix';
  const sameCropStreak = records
    .slice(-3)
    .filter((record) => record.cropId === cropId).length;
  const rowCropPenalty =
    cropId === 'corn' || cropId === 'corn_early' ? 0.08 : 0;
  return Math.max(
    0,
    Math.min(
      1,
      sameCropStreak * 0.1 + rowCropPenalty + (legumeBefore ? -0.05 : 0),
    ),
  );
}

/** Inoculum pressure 0..1 from violating a crop's rotation interval. */
export function diseaseIntervalInoculum(input: {
  readonly history: readonly FieldHistoryEntry[] | undefined;
  readonly cropId: string;
  readonly currentYearIndex: number;
  readonly intervalYears?: number;
}): number {
  const interval = Math.max(
    1,
    input.intervalYears ?? ROTATION_INTERVAL_YEARS[input.cropId] ?? 1,
  );
  const hostGroup = ROTATION_PATHOGEN_HOST_GROUPS[input.cropId];
  let since = yearsSinceCrop(
    input.history,
    input.cropId,
    input.currentYearIndex,
  );
  if (hostGroup !== undefined) {
    for (const record of input.history ?? []) {
      if (
        (ROTATION_PATHOGEN_HOST_GROUPS[record.cropId] ?? record.cropId) !==
        hostGroup
      ) {
        continue;
      }
      const years = Math.max(0, input.currentYearIndex - record.yearIndex);
      if (since === null || years < since) since = years;
    }
  }
  if (since === null) return 0;
  return Math.max(0, Math.min(1, 1 - since / interval));
}

/**
 * Crop ids with a state-derived disease-pressure path. Any id outside this set
 * is unknown to the host/pest tables and fails closed: no pressure is invented
 * and no disease-free (zero-pressure) record is written for it.
 */
const DISEASE_PRESSURE_CROP_IDS: ReadonlySet<string> = new Set([
  ...Object.keys(ROTATION_INTERVAL_YEARS),
  ...Object.keys(ROTATION_PATHOGEN_HOST_GROUPS),
  'sugar_beet',
  'canola',
  'alfalfa',
]);

/** Stand slice read by the disease-pressure writer (no caller-supplied truth). */
export interface DiseasePressureStandSlice {
  readonly infectionPressure?: number | null;
}

/**
 * One state-derived disease-pressure writer. Purpose: disease pressure must be
 * produced from persisted host/pest truth, never from a caller boolean. Owner:
 * crop quality; Sync: consumes `fieldHistory` (rotation host groups/interval),
 * the field's closed zone disease levels, the stand's night-written infection
 * pressure and the field's blight record, then returns a bounded 0..1 value.
 * The output is never fed back as an input, so pressure cannot latch across
 * seasons. Unknown/blank crop ids fail closed to zero with no pressure record.
 */
export function fieldDiseasePressureFromState(input: {
  readonly cropId: string;
  readonly field: FieldState;
  readonly currentYearIndex: number;
  readonly stand?: DiseasePressureStandSlice | undefined;
}): number {
  const cropId = input.cropId;
  if (
    typeof cropId !== 'string' ||
    cropId.trim().length === 0 ||
    !DISEASE_PRESSURE_CROP_IDS.has(cropId)
  ) {
    return 0;
  }
  const history = input.field.fieldHistory;
  const zoneLevels = (input.field.zones ?? []).map((zone) => zone.diseaseLevel);
  const candidates: readonly (number | null | undefined)[] = [
    input.stand?.infectionPressure,
    // The blight record is a potato-late-blight quantity: a following corn or
    // soybean lot on the same field must not inherit a stale potato blight
    // read. Only the potato host reads the blight fields.
    ...(cropId === 'potato'
      ? [
          input.field.cropQuality?.peakBlightPressure,
          input.field.cropQuality?.blightPressure,
        ]
      : []),
    ...zoneLevels,
    rotationPathogenPressure(history, cropId),
    diseaseIntervalInoculum({
      history,
      cropId,
      currentYearIndex: input.currentYearIndex,
    }),
  ];
  let pressure = 0;
  for (const value of candidates) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    pressure = Math.max(pressure, clamp(value, 0, 1));
  }
  return Math.round(pressure * 1000) / 1000;
}

/**
 * Additive state writer: stamps the closed disease pressure onto a field's
 * crop-quality record. The field shape is preserved and every pre-existing
 * crop-quality field is carried through; only `cropId`/`diseasePressure` are
 * set. Deterministic from persisted state, so a repeated tick is a no-op.
 */
export function withFieldDiseasePressure(input: {
  readonly field: FieldState;
  readonly cropId: string;
  readonly currentYearIndex: number;
  readonly stand?: DiseasePressureStandSlice | undefined;
}): FieldState {
  const pressure = fieldDiseasePressureFromState(input);
  if (!DISEASE_PRESSURE_CROP_IDS.has(input.cropId)) return input.field;
  return {
    ...input.field,
    cropQuality: {
      ...(input.field.cropQuality ?? { cropId: input.cropId }),
      cropId: input.cropId,
      diseasePressure: pressure,
    },
  };
}

/** Central-80 band around a specialty crop yield, cost or price estimate. */
export function specialtyCropBand(
  central: number,
  relativeSpreadPct: number,
): { readonly p10: number; readonly p50: number; readonly p90: number } {
  if (!Number.isFinite(central) || central < 0) {
    throw new RangeError('central value must be finite and non-negative');
  }
  if (!Number.isFinite(relativeSpreadPct) || relativeSpreadPct < 0) {
    throw new RangeError('spread must be finite and non-negative');
  }
  const spread = Math.min(1, relativeSpreadPct);
  return {
    p10: Math.round(central * (1 - spread) * 1000) / 1000,
    p50: Math.round(central * 1000) / 1000,
    p90: Math.round(central * (1 + spread) * 1000) / 1000,
  };
}

/** Provisional yield and cost dispersion by specialty crop. */
const SPECIALTY_BAND_SPREAD: Readonly<
  Record<string, { yieldSpread: number; costSpread: number }>
> = {
  potato: { yieldSpread: 0.18, costSpread: 0.12 },
  sugar_beet: { yieldSpread: 0.15, costSpread: 0.1 },
  alfalfa: { yieldSpread: 0.14, costSpread: 0.1 },
  dry_bean: { yieldSpread: 0.2, costSpread: 0.14 },
  sunflower: { yieldSpread: 0.17, costSpread: 0.12 },
  pumpkin: { yieldSpread: 0.25, costSpread: 0.18 },
  canola: { yieldSpread: 0.16, costSpread: 0.11 },
  barley: { yieldSpread: 0.15, costSpread: 0.1 },
  corn: { yieldSpread: 0.12, costSpread: 0.08 },
  corn_early: { yieldSpread: 0.12, costSpread: 0.08 },
  soybean: { yieldSpread: 0.13, costSpread: 0.09 },
  winter_wheat: { yieldSpread: 0.14, costSpread: 0.09 },
  oats: { yieldSpread: 0.16, costSpread: 0.1 },
  sorghum: { yieldSpread: 0.18, costSpread: 0.12 },
};

/** Cost/yield/margin bands for a crop at a published price and cost. */
export function specialtyCropEconomicsBand(input: {
  readonly cropId: string;
  readonly centralYieldPerAcre: number;
  readonly priceCentsPerUnit: number;
  readonly costCentsPerAcre: number;
}): {
  readonly yieldPerAcre: { p10: number; p50: number; p90: number };
  readonly costCentsPerAcre: { p10: number; p50: number; p90: number };
  readonly marginCentsPerAcre: { p10: number; p50: number; p90: number };
} {
  const spread = SPECIALTY_BAND_SPREAD[input.cropId] ?? {
    yieldSpread: 0.15,
    costSpread: 0.1,
  };
  if (
    !Number.isFinite(input.centralYieldPerAcre) ||
    input.centralYieldPerAcre < 0 ||
    !Number.isFinite(input.priceCentsPerUnit) ||
    input.priceCentsPerUnit < 0 ||
    !Number.isFinite(input.costCentsPerAcre) ||
    input.costCentsPerAcre < 0
  ) {
    throw new RangeError(
      'specialty band inputs must be finite and non-negative',
    );
  }
  const yieldBand = specialtyCropBand(
    input.centralYieldPerAcre,
    spread.yieldSpread,
  );
  const costBand = specialtyCropBand(input.costCentsPerAcre, spread.costSpread);
  const margin = (yieldValue: number, cost: number) =>
    Math.round((yieldValue * input.priceCentsPerUnit - cost) * 100) / 100;
  return {
    yieldPerAcre: yieldBand,
    costCentsPerAcre: costBand,
    marginCentsPerAcre: {
      p10: margin(yieldBand.p10, costBand.p90),
      p50: margin(yieldBand.p50, costBand.p50),
      p90: margin(yieldBand.p90, costBand.p10),
    },
  };
}

/**
 * Canonical malting-barley protein acceptance band.
 * Purpose: one published band for grading, contract claims and observation so
 * no surface advertises a different spec. Owner: crop quality.
 * Sync: every consumer (specialty contracts, guidance and tool spec bands)
 * reads this constant; changing it re-derives those surfaces together.
 */
export const MALTING_PROTEIN_BAND_PCT = { min: 9, max: 12.5 } as const;
/** DON risk index at or above which a barley lot cannot grade malting. */
export const MALTING_DON_REJECT_RISK_PCT = 50;

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/**
 * Folds field-derived Fusarium/DON risk into a storage mycotoxin index.
 * Purpose: a head-blight risk stamped at harvest stays with the lot and raises
 * the 0-100 mould index even when the bin itself is cool and dry. Owner: crop
 * quality (composition only); Sync: the base index comes from `drying`'s
 * `mycotoxinRiskIndex` and the field risk from `crop-completion`'s `donRiskPct`.
 */
export function donAdjustedMycotoxinRisk(
  baseRiskIndex: number,
  donRiskPct: number | undefined,
): number {
  if (!Number.isFinite(baseRiskIndex)) {
    throw new RangeError('base mycotoxin risk must be finite');
  }
  const fieldRisk =
    typeof donRiskPct === 'number' && Number.isFinite(donRiskPct)
      ? Math.max(0, Math.min(100, donRiskPct))
      : 0;
  return Math.max(0, Math.min(100, Math.max(baseRiskIndex, fieldRisk)));
}

/** Malting-barley acceptance from protein, moisture and germination. */
export function maltingBarleyQuality(input: {
  readonly proteinPct: number;
  readonly moisturePct: number;
  readonly germinationPct: number;
  readonly cumulativeQuality?: number;
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
}): {
  readonly accepted: boolean;
  readonly grade: string;
  readonly valueFactor: number;
  readonly reason?: string;
} {
  for (const [label, value] of [
    ['protein', input.proteinPct],
    ['moisture', input.moisturePct],
    ['germination', input.germinationPct],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const quality = clamp(input.cumulativeQuality ?? 1, 0, 1);
  let reason: string | undefined;
  if (
    input.fusariumRejected === true ||
    (input.donRiskPct !== undefined &&
      input.donRiskPct >= MALTING_DON_REJECT_RISK_PCT)
  ) {
    reason = 'Fusarium/DON risk rejects the lot to feed';
  } else if (
    input.proteinPct < MALTING_PROTEIN_BAND_PCT.min ||
    input.proteinPct > MALTING_PROTEIN_BAND_PCT.max
  ) {
    reason = `protein outside malting band (${MALTING_PROTEIN_BAND_PCT.min}-${MALTING_PROTEIN_BAND_PCT.max}%)`;
  } else if (input.moisturePct > 13.5) {
    reason = 'moisture above malting storage limit';
  } else if (input.germinationPct < 95) {
    reason = 'germination energy below malting standard';
  }
  const accepted = reason === undefined && quality >= 0.75;
  return {
    accepted,
    grade: accepted ? 'malting' : 'feed',
    valueFactor: accepted
      ? clamp(1.08 - Math.abs(input.proteinPct - 11) * 0.02, 0.95, 1.08)
      : clamp(0.65 + quality * 0.15, 0.65, 0.8),
    ...(reason === undefined ? {} : { reason }),
  };
}

/**
 * Malting-barley acceptance resolved from lot-carried spec values. Purpose:
 * every sale rail (spot, elevator, specialty contract) and the shared sale
 * grade gate must reach the same malting/feed answer for one lot, including
 * the missing-spec fallback. Owner: crop quality; Sync: wraps
 * `maltingBarleyQuality` and the canonical `MALTING_PROTEIN_BAND_PCT` band.
 */
export interface MaltingLotClaim {
  readonly missingSpec: boolean;
  readonly accepted: boolean;
  readonly grade: string;
  readonly reason: string;
  readonly valueFactor: number;
  readonly proteinPct?: number;
  readonly moisturePct?: number;
  readonly germinationPct?: number;
}

/** Resolves the malting claim for persisted lot/caller spec values. */
export function maltingClaimForLot(input: {
  readonly proteinPct?: number | null;
  readonly moisturePct?: number | null;
  readonly germinationPct?: number | null;
  readonly donRiskPct?: number | null;
  readonly fusariumRejected?: boolean;
  readonly cumulativeQuality?: number | null;
}): MaltingLotClaim {
  const read = (value: number | null | undefined): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? value
      : undefined;
  const proteinPct = read(input.proteinPct);
  const moisturePct = read(input.moisturePct);
  const germinationPct = read(input.germinationPct);
  if (
    proteinPct === undefined ||
    moisturePct === undefined ||
    germinationPct === undefined
  ) {
    return {
      missingSpec: true,
      accepted: false,
      grade: 'feed',
      reason:
        'malting contract requires protein, moisture and germination spec',
      valueFactor: 0.65,
    };
  }
  const quality = maltingBarleyQuality({
    proteinPct,
    moisturePct,
    germinationPct,
    ...(typeof input.cumulativeQuality === 'number' &&
    Number.isFinite(input.cumulativeQuality)
      ? { cumulativeQuality: input.cumulativeQuality }
      : {}),
    ...(typeof input.donRiskPct === 'number' &&
    Number.isFinite(input.donRiskPct)
      ? { donRiskPct: input.donRiskPct }
      : {}),
    ...(input.fusariumRejected === undefined
      ? {}
      : { fusariumRejected: input.fusariumRejected }),
  });
  return {
    missingSpec: false,
    accepted: quality.accepted,
    grade: quality.grade,
    reason: quality.reason ?? 'malting spec met',
    valueFactor: quality.valueFactor,
    proteinPct,
    moisturePct,
    germinationPct,
  };
}

/** Feed value factor from forage maturity: late cuts trade tonnage for nutrition. */
export function forageMaturityFeedFactor(input: {
  readonly daysDelayed: number;
  readonly cumulativeQuality: number;
  readonly standAgeYears?: number;
}): number {
  const delay = Math.max(0, input.daysDelayed);
  const quality = clamp(input.cumulativeQuality, 0, 1);
  const ageFactor =
    input.standAgeYears === undefined
      ? 1
      : alfalfaStandAgeFactor(input.standAgeYears);
  const maturityPenalty = Math.max(0, delay) * 0.02;
  return clamp(
    (0.55 + quality * 0.45) * ageFactor - maturityPenalty,
    0.4,
    1.05,
  );
}

/**
 * Head/Fusarium timing economics for wheat and barley: a fungicide at
 * flowering protects grade and toxin status; missing it downgrades the lot
 * toward feed/sample at settlement. Reuses the elevator grade path.
 *
 * The loss share is the profile's own published band (`maxYieldLossPct`,
 * `treatmentEfficacy`) so the settlement number is never a second literal:
 * an untreated stand loses `pressure * maxYieldLossPct`, a head spray keeps
 * `1 - efficacy` of that loss, and a spray washed off inside its rainfast
 * window keeps only the share that survived (`headSprayRetention`).
 */
export function fusariumTimingAdjustment(input: {
  readonly cropId: string;
  readonly sprayedAtHead: boolean;
  readonly diseasePressure: number;
  /** Share of the head-spray deposit that survived the rainfast window. */
  readonly headSprayRetention?: number;
}): { readonly valueFactor: number; readonly grade: string | null } {
  if (input.cropId !== 'winter_wheat' && input.cropId !== 'barley') {
    return { valueFactor: 1, grade: null };
  }
  const pressure = clamp(input.diseasePressure, 0, 1);
  const profile = PEST_PROFILES['fusarium_head_blight'];
  const maxLoss = clamp(profile?.maxYieldLossPct ?? 0.3, 0, 1);
  const efficacy = clamp(profile?.treatmentEfficacy ?? 0.6, 0, 1);
  const untreatedLoss = pressure * maxLoss;
  if (input.sprayedAtHead) {
    const retention = clamp(input.headSprayRetention ?? 1, 0, 1);
    return {
      valueFactor: clamp(
        1 - untreatedLoss * (1 - efficacy * retention),
        0,
        1.05,
      ),
      grade: pressure > 0.7 ? 'US No. 2' : 'US No. 1',
    };
  }
  if (pressure >= 0.5) {
    return {
      valueFactor: clamp(1 - untreatedLoss, 0, 1),
      grade: 'sample',
    };
  }
  if (pressure >= 0.25) {
    return { valueFactor: clamp(1 - untreatedLoss, 0, 1), grade: 'US No. 3' };
  }
  return { valueFactor: clamp(1 - untreatedLoss, 0, 1), grade: null };
}

/**
 * Potato blight-window economics: protectant ahead of humid weather holds
 * the canopy; missing the window rots grade and storability. Reuses the
 * potato curing path instead of a second grading scheme.
 */
export function potatoBlightTimingAdjustment(input: {
  readonly sprayedProtectant: boolean;
  readonly blightPressure: number;
  readonly sprayDayOrdinal?: number | null;
  readonly pressureWindowStartDay?: number | null;
  readonly pressureWindowEndDay?: number | null;
}): { readonly valueFactor: number; readonly grade: string | null } {
  const pressure = clamp(input.blightPressure, 0, 1);
  // A protectant only pays when its completion day falls inside the recorded
  // humid/leaf-wetness pressure window around flowering. When no window is
  // recorded (legacy state), any completed fungicide keeps the neutral path.
  const windowKnown =
    typeof input.pressureWindowStartDay === 'number' &&
    typeof input.pressureWindowEndDay === 'number' &&
    typeof input.sprayDayOrdinal === 'number';
  const inWindow = windowKnown
    ? (input.sprayDayOrdinal as number) >=
        (input.pressureWindowStartDay as number) &&
      (input.sprayDayOrdinal as number) <=
        (input.pressureWindowEndDay as number)
    : input.sprayedProtectant;
  if (inWindow) {
    return {
      valueFactor: clamp(1 - pressure * 0.1, 0.9, 1),
      grade: pressure > 0.6 ? 'US No. 2' : 'US No. 1',
    };
  }
  if (pressure >= 0.55) {
    return { valueFactor: 0.6, grade: 'sample' };
  }
  if (pressure >= 0.3) {
    return { valueFactor: 0.85, grade: 'US No. 2' };
  }
  return { valueFactor: 1, grade: null };
}

/**
 * Bee-hazard yield outcome for spraying bloom with colonies foraging:
 * midday bloom insecticide kills pollinators and the yield boost they carry.
 *
 * The loss scales with the live effective-hive density exposed to the spray
 * (one full-weighted hive is the published 12% ceiling) and halves when a
 * pollinator notice coordinated the application.
 */
export function beeHazardYieldFactor(input: {
  readonly sprayedAtBloom: boolean;
  readonly coloniesForaging: boolean;
  readonly effectiveHives?: number;
  readonly coordinated?: boolean;
}): number {
  if (!input.sprayedAtBloom || !input.coloniesForaging) return 1;
  const effectiveHives = Math.max(0, input.effectiveHives ?? 1);
  const density = Math.min(1, effectiveHives);
  const baseLoss = 0.12 * density;
  const loss = input.coordinated === true ? baseLoss * 0.5 : baseLoss;
  return Math.round((1 - loss) * 1000) / 1000;
}

/**
 * Sclerotinia fungicide-timing gate for dry bean and sunflower. Purpose: a
 * protectant only pays inside the susceptible window; missing it downgrades
 * the lot toward US No. 2/sample at every buyer. Owner: crop quality; Sync:
 * consumed by the dry_bean/sunflower harvest branch and the bean grade path.
 */
export function sclerotiniaTimingGrade(input: {
  readonly sprayedProtectant: boolean;
  readonly diseasePressure: number;
  /** Profile maximum loss cap; the unsprayed value loss never exceeds it. */
  readonly maxYieldLossPct?: number;
}): { readonly valueFactor: number; readonly grade: string | null } {
  const pressure = clamp(input.diseasePressure, 0, 1);
  if (input.sprayedProtectant) {
    return {
      valueFactor: clamp(1 - pressure * 0.1, 0.9, 1),
      grade: pressure > 0.6 ? 'US No. 2' : null,
    };
  }
  const maxLoss = clamp(input.maxYieldLossPct ?? 0.25, 0, 1);
  // The unsprayed value haircut uses the same published loss cap as
  // `diseaseSeverityYieldFactor` and the economic threshold: the timing grade
  // may downgrade the lot grade, but it can never take more value than the
  // profile's maximum loss.
  const valueFactor = clamp(1 - pressure * maxLoss, 1 - maxLoss, 1);
  if (pressure >= 0.55) {
    return { valueFactor, grade: 'sample' };
  }
  if (pressure >= 0.3) {
    return { valueFactor, grade: 'US No. 2' };
  }
  return { valueFactor, grade: null };
}

/** Maximum canola pod-shatter loss on a late standing crop, percent. */
export const CANOLA_SHATTER_MAX_PCT = 25;

/**
 * Bounded exposure-driven pod shatter for canola left standing past maturity.
 * Purpose: a delayed canola harvest loses quantity and grade-ceiling alongside
 * the generic shatterLossFactor curve. Owner: crop quality; Sync: percent
 * 0..CANOLA_SHATTER_MAX_PCT, driven by Night/weather exposure days.
 */
export function canolaShatterPct(input: {
  readonly cropId: string;
  readonly daysDelayed: number;
  readonly wetNights?: number;
}): number {
  if (input.cropId !== 'canola') return 0;
  const days = Math.max(0, input.daysDelayed);
  if (days <= 0) return 0;
  const wet = Math.max(0, input.wetNights ?? 0);
  const raw = days * 0.9 + wet * 0.4;
  return (
    Math.round(Math.max(0, Math.min(CANOLA_SHATTER_MAX_PCT, raw)) * 100) / 100
  );
}

/** Dry-bean harvest deadline: October 20 in run-day coordinates. */
export const DRY_BEAN_SHATTER_DEADLINE_DAY = 234;

/** Maximum dry-bean pod-shatter loss past the deadline, pounds. */
export const DRY_BEAN_SHATTER_MAX_LB = 400;

/**
 * Dry-bean pod-shatter curve keyed to days past Oct 20. Purpose: a skipped or
 * late bean harvest settles integer-pound loss with residue carried on the
 * field. Owner: crop quality; Sync: clamp 0..DRY_BEAN_SHATTER_MAX_LB, integer
 * pounds, zero on or before the deadline.
 */
export function dryBeanPodShatterLb(input: {
  readonly cropId: string;
  readonly harvestDay: number;
  readonly acres: number;
}): number {
  if (input.cropId !== 'dry_bean') return 0;
  const past = Math.max(0, input.harvestDay - DRY_BEAN_SHATTER_DEADLINE_DAY);
  if (past <= 0 || !(input.acres > 0)) return 0;
  const raw = Math.min(DRY_BEAN_SHATTER_MAX_LB, past * 12);
  return Math.max(0, Math.round(raw));
}

/**
 * Bounded pumpkin frost fruit-injury share. Purpose: a frosted mature stand
 * carries a named injury share with a grade ceiling instead of only the
 * generic stand factor. Owner: crop quality; Sync: percent 0..100, freezing
 * nights below -1 C accrue 4 points each up to the 40 cap.
 */
export function pumpkinFrostInjuryPct(input: {
  readonly cropId: string;
  readonly frostNightsBelowMinusOne: number;
}): number {
  if (input.cropId !== 'pumpkin') return 0;
  const nights = Math.max(0, input.frostNightsBelowMinusOne);
  return Math.round(Math.max(0, Math.min(40, nights * 4)) * 100) / 100;
}

/** Named pumpkin frost-injury grade ceiling by injury share. */
export function pumpkinFrostGradeCeiling(
  frostInjuryPct: number,
): string | null {
  const injury = Math.max(0, Math.min(100, frostInjuryPct));
  if (injury >= 25) return 'C';
  if (injury >= 10) return 'B';
  return null;
}

/**
 * Bounded germination decay for a stored barley lot. Purpose: an overheated
 * or wet-held lot loses germination energy that no reconditioning restores.
 * Owner: crop quality; Sync: percent points per 30 days, wet heat decays
 * fastest, floor 0, dry cool lots hold their harvest stamp.
 */
export function germinationDecayPctPer30Days(
  moisturePct: number | null,
  overheated: boolean,
): number {
  const wet = typeof moisturePct === 'number' && moisturePct > 13.5;
  if (overheated && wet) return 12;
  if (overheated || wet) return 5;
  return 1;
}

/** Applies bounded germination decay over elapsed storage days. */
export function decayedGerminationPct(
  harvestGerminationPct: number,
  elapsedDays: number,
  moisturePct: number | null,
  overheated: boolean,
): number {
  const base = Math.max(0, Math.min(100, harvestGerminationPct));
  const decay =
    germinationDecayPctPer30Days(moisturePct, overheated) *
    (Math.max(0, elapsedDays) / 30);
  return Math.round(Math.max(0, base - decay) * 10) / 10;
}

/**
 * Bounded germination loss from a single over-ceiling drying batch. Purpose:
 * drying air above the crop ceiling (43 C for malting barley) destroys
 * germination energy that no later reconditioning restores, so the malting
 * gate must see the loss on the lot. Owner: crop quality; Sync: the share is
 * the engine's `cropHeatDamageShare` for the batch; any positive share costs
 * at least 2 points so a hot batch always clears the 95% malting gate.
 */
export function germinationAfterHeatDamage(
  germinationPct: number,
  heatDamageShare: number,
): number {
  if (!(heatDamageShare > 0)) {
    return Math.round(Math.max(0, Math.min(100, germinationPct)) * 10) / 10;
  }
  const loss = Math.max(2, Math.min(50, heatDamageShare * 200));
  return (
    Math.round(Math.max(0, Math.min(100, germinationPct) - loss) * 10) / 10
  );
}

/**
 * Published barley moisture dock rows, cents/bu. Purpose: the 15% severe gate
 * prices through every outlet instead of generic grain logic alone. Owner:
 * crop quality; Sync: consumed by settledLotPriceCents dock rows.
 */
export const BARLEY_MOISTURE_DOCK_ROWS: Readonly<
  { readonly abovePct: number; readonly centsPerBu: number }[]
> = [
  { abovePct: 15, centsPerBu: 18 },
  { abovePct: 13.5, centsPerBu: 8 },
];

/** Barley moisture dock from the published rows (no caller price). */
export function barleyMoistureDockCentsPerBu(
  moisturePct: number | null,
): number {
  if (typeof moisturePct !== 'number' || !Number.isFinite(moisturePct))
    return 0;
  for (const row of BARLEY_MOISTURE_DOCK_ROWS) {
    if (moisturePct > row.abovePct) return row.centsPerBu;
  }
  return 0;
}

/**
 * Published dry-bean moisture/splits/foreign-material dock rows, cents/lb.
 * Purpose: the 22% severe-moisture gate plus splits/FM docks price through
 * every outlet. Owner: crop quality; Sync: consumed by settledLotPriceCents.
 */
export const DRY_BEAN_SEVERE_MOISTURE_PCT = 22;

/** Dry-bean dock rows for moisture above target, splits and FM shares. */
export function dryBeanDockCentsPerLb(input: {
  readonly moisturePct?: number | null;
  readonly splitsPct?: number | null;
  readonly foreignMaterialPct?: number | null;
}): number {
  const moisture =
    typeof input.moisturePct === 'number' && Number.isFinite(input.moisturePct)
      ? input.moisturePct
      : 0;
  const splits =
    typeof input.splitsPct === 'number' && Number.isFinite(input.splitsPct)
      ? Math.max(0, input.splitsPct)
      : 0;
  const fm =
    typeof input.foreignMaterialPct === 'number' &&
    Number.isFinite(input.foreignMaterialPct)
      ? Math.max(0, input.foreignMaterialPct)
      : 0;
  const moistureDock =
    moisture > DRY_BEAN_SEVERE_MOISTURE_PCT
      ? 6
      : moisture > 18
        ? 3
        : moisture > 16
          ? 1
          : 0;
  return (
    moistureDock +
    Math.min(8, Math.round(splits * 2)) +
    Math.min(8, Math.round(fm * 2))
  );
}

/** Published dry-bean refusal thresholds for split and foreign-material shares. */
export const DRY_BEAN_REFUSAL_SPLITS_PCT = 10;
export const DRY_BEAN_REFUSAL_FM_PCT = 6;

/** One crop-explicit refusal decision shared by every sale outlet. */
export interface CropQualityRefusal {
  readonly code: 'CROP_QUALITY_REFUSED';
  readonly reason: string;
  readonly cropId: string;
  readonly lotId?: string;
  readonly grade: string;
  /** Hard refusals pay zero; soft refusals only cap the grade (malting -> feed). */
  readonly zeroPayable: boolean;
}

/** Finite non-negative reader; absent or malformed readings stay neutral. */
function refusalShare(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, value)
    : 0;
}

/**
 * Crop-explicit refusal matrix consumed before `buildSettlementTicket`.
 * Beans refuse above 22% moisture or on splits/FM; barley refuses on DON or
 * loses its malting claim on germination/protein. Inputs are lot-carried
 * state, so a caller grade label cannot bypass the matrix. Both settlement
 * and the shared effective-grade gate call this one helper.
 */
export function cropQualityRefusal(input: {
  readonly cropId?: string | null;
  readonly lotId?: string;
  readonly grade?: string | null;
  readonly moisturePct?: number | null;
  readonly splitsPct?: number | null;
  readonly foreignMaterialPct?: number | null;
  readonly donRiskPct?: number | null;
  readonly germinationPct?: number | null;
  readonly proteinPct?: number | null;
  readonly holdingDays?: number | null;
  readonly overheated?: boolean;
}): CropQualityRefusal | null {
  const cropId = input.cropId ?? '';
  const moisture =
    typeof input.moisturePct === 'number' && Number.isFinite(input.moisturePct)
      ? input.moisturePct
      : null;
  const decision = (
    reason: string,
    grade: string,
    zeroPayable: boolean,
  ): CropQualityRefusal => ({
    code: 'CROP_QUALITY_REFUSED',
    reason,
    cropId,
    ...(input.lotId === undefined ? {} : { lotId: input.lotId }),
    grade,
    zeroPayable,
  });
  if (cropId === 'dry_bean') {
    if (moisture !== null && moisture > DRY_BEAN_SEVERE_MOISTURE_PCT) {
      return decision(
        `dry_bean moisture ${moisture}% exceeds the 22% severe gate`,
        'sample',
        true,
      );
    }
    const splits = refusalShare(input.splitsPct);
    if (splits > DRY_BEAN_REFUSAL_SPLITS_PCT) {
      return decision(
        `dry_bean split share ${splits}% exceeds refusal`,
        'sample',
        true,
      );
    }
    const fm = refusalShare(input.foreignMaterialPct);
    if (fm > DRY_BEAN_REFUSAL_FM_PCT) {
      return decision(
        `dry_bean foreign material ${fm}% exceeds refusal`,
        'sample',
        true,
      );
    }
    return null;
  }
  if (cropId === 'barley') {
    const risk = donAdjustedMycotoxinRisk(0, input.donRiskPct ?? undefined);
    if (risk >= MALTING_DON_REJECT_RISK_PCT) {
      return decision(
        `barley DON risk ${risk} rejects the lot to sample`,
        'sample',
        true,
      );
    }
    if ((input.grade ?? '') === 'malting') {
      const decay = germinationDecayPctPer30Days(
        moisture,
        input.overheated === true,
      );
      const days = Math.max(0, Math.min(365, refusalShare(input.holdingDays)));
      const germination = Math.max(
        0,
        Math.min(
          100,
          refusalShare(input.germinationPct ?? 100) - decay * (days / 30),
        ),
      );
      const malting = maltingBarleyQuality({
        proteinPct: refusalShare(input.proteinPct ?? 11),
        moisturePct: moisture ?? 12,
        germinationPct: germination,
        ...(typeof input.donRiskPct === 'number'
          ? { donRiskPct: input.donRiskPct }
          : {}),
      });
      if (malting.reason !== undefined) {
        return decision(
          `barley malting refusal: ${malting.reason}`,
          malting.grade,
          false,
        );
      }
    }
  }
  return null;
}

/**
 * Published potato grade refusal matrix. Purpose: bruised/blighted lots earn
 * less or are refused at processor, food_hub and direct_csa instead of only
 * the generic grade haircut. Owner: crop quality; Sync: grades are the
 * persisted potatoCureOutcome ladder; bruise/blight shares are percent 0..100.
 */
export const POTATO_GRADE_OUTLET_ROWS: Readonly<
  Record<string, Readonly<Record<string, 'pay' | 'discount' | 'refuse'>>>
> = {
  processor: { 'US No. 1': 'pay', 'US No. 2': 'discount', sample: 'refuse' },
  food_hub: { 'US No. 1': 'pay', 'US No. 2': 'pay', sample: 'discount' },
  direct_csa: { 'US No. 1': 'pay', 'US No. 2': 'pay', sample: 'discount' },
};

/** Outlet decision for a persisted potato grade; unknown grades refuse closed. */
export function potatoOutletGradeDecision(
  outlet: string,
  grade: string | null,
): 'pay' | 'discount' | 'refuse' {
  const row = POTATO_GRADE_OUTLET_ROWS[outlet];
  if (row === undefined) return 'refuse';
  return row[grade ?? ''] ?? 'refuse';
}

/** Explicit potato holding-profile alias over the catalog root profile. */
export function potatoHoldingProfile(): {
  readonly cropId: string;
  readonly windowDays: number;
} {
  return { cropId: 'potato', windowDays: rootHoldingDays('potato').days };
}

export interface CropQualitySaleOverlay {
  readonly lotId?: string;
  readonly cropId?: string;
  readonly outlet?: string;
  readonly grade?: string | null;
  readonly advisoryOnly?: true;
  readonly potatoGradeDecision?: 'pay' | 'discount' | 'refuse';
  readonly potatoHoldingWindowDays?: number;
  readonly potatoCellarRotSharePct?: number;
  readonly potatoCurePhase?: PotatoCurePhase;
  readonly sugarBeetStorability?: number;
  readonly germinationDecayPctPer30Days?: number;
  readonly projectedGerminationPct?: number;
  readonly daysStored?: number;
  readonly storageLossPct?: number;
  readonly storageSensitive?: boolean;
  readonly projectedGrade30d?: string | null;
}

export function cropQualitySaleOverlay(
  state: FarmState,
  lotId: string,
  outlet: string,
): CropQualitySaleOverlay {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return {};
  const quality = lot.storageQuality;
  const cropId = quality?.cropId ?? lot.productId;
  const grade = lot.grade ?? null;
  const storedOrdinal =
    (quality?.storedYearIndex ?? state.clock.yearIndex) * 365 +
    (quality?.storedDay ?? state.clock.day);
  const elapsedDays = Math.max(
    0,
    state.clock.yearIndex * 365 + state.clock.day - storedOrdinal,
  );
  const moisture = typeof lot.moisturePct === 'number' ? lot.moisturePct : null;
  const overheated = lot.heatDamageApplied !== undefined;
  return {
    lotId: lot.id,
    cropId,
    outlet,
    grade,
    advisoryOnly: true,
    ...(cropId === 'potato'
      ? (() => {
          const windowDays = potatoHoldingProfile().windowDays;
          return {
            potatoHoldingWindowDays: windowDays,
            ...(outlet === 'processor' ||
            outlet === 'food_hub' ||
            outlet === 'direct_csa'
              ? {
                  potatoGradeDecision: potatoOutletGradeDecision(outlet, grade),
                }
              : {}),
            potatoCellarRotSharePct: potatoCellarRotSharePct({
              elapsedDays,
              holdingWindowDays: windowDays,
              ...(quality?.curingDays === undefined
                ? {}
                : { curingDays: quality.curingDays }),
              ...(quality?.holdingTempC === undefined
                ? {}
                : { temperatureC: quality.holdingTempC }),
              ...(quality?.holdingRhPct === undefined
                ? {}
                : { relativeHumidityPct: quality.holdingRhPct }),
            }),
            potatoCurePhase: potatoCurePhase({
              elapsedDays,
              ...(quality?.curingDays === undefined
                ? {}
                : { curingDays: quality.curingDays }),
              ...(quality?.holdingTempC === undefined
                ? {}
                : { temperatureC: quality.holdingTempC }),
              ...(quality?.holdingRhPct === undefined
                ? {}
                : { relativeHumidityPct: quality.holdingRhPct }),
            }),
          };
        })()
      : {}),
    ...(cropId === 'sugar_beet' &&
    typeof quality?.sugarContentPct === 'number' &&
    typeof quality?.tarePct === 'number'
      ? {
          sugarBeetStorability: sugarBeetStorability({
            sugarContentPct: clamp(quality.sugarContentPct * 100, 0, 25),
            tarePct: clamp(quality.tarePct * 100, 0, 25),
            soilWaterFraction: 0.6,
            daysDelayed: 0,
          }).storability,
        }
      : {}),
    ...(cropId === 'barley' && typeof lot.germinationPct === 'number'
      ? {
          germinationDecayPctPer30Days: germinationDecayPctPer30Days(
            moisture,
            overheated,
          ),
          projectedGerminationPct: decayedGerminationPct(
            lot.germinationPct,
            elapsedDays,
            moisture,
            overheated,
          ),
        }
      : {}),
    // Ordinary grain/oilseed storage-aging overlay: elapsed stored days, the
    // settlement loss share and the storage-days ladder's 30-day projection.
    ...(quality === undefined ||
    (quality.handlingClass !== 'grain' && quality.handlingClass !== 'oilseed')
      ? {}
      : {
          daysStored: elapsedDays,
          storageLossPct: quality.storageLossPct ?? 0,
          storageSensitive: isStorageSensitiveCrop(lot.productId),
          projectedGrade30d:
            grade === null || grade === undefined
              ? null
              : grainGradeAfterStorageDays(
                  grade,
                  elapsedDays + 30,
                  isStorageSensitiveCrop(lot.productId),
                ),
        }),
  };
}

/**
 * Solanaceous successor pressure from rotation history. Purpose: following a
 * solanaceous crop schedules tighter blight protection on the next potato.
 * Owner: crop quality; Sync: counts solanaceae-group seasons in the last four.
 */
export function solanaceousSuccessorPressure(
  history: readonly { readonly cropId: string }[] | undefined,
): number {
  const records = history ?? [];
  const recent = records.slice(-4);
  const hits = recent.filter(
    (record) =>
      (ROTATION_PATHOGEN_HOST_GROUPS[record.cropId] ?? record.cropId) ===
      'solanaceae',
  ).length;
  return Math.max(0, Math.min(1, hits * 0.25));
}

/**
 * One bounded clamp-protection improvement for a charge. Purpose: a paid
 * protect_clamp order improves persisted storageQuality once; unprotected
 * clamps decay monotonically with no free recovery. Owner: crop quality;
 * Sync: storability rises at most 0.1 to the 0.95 cap, storageLossPct never
 * falls, clampCondition becomes protected.
 */
export function protectClampLot<
  Lot extends {
    readonly storageQuality?: {
      readonly storability?: number;
      readonly storageLossPct?: number;
      readonly clampCondition?: string;
    } | null;
  },
>(lot: Lot): Lot {
  const quality = lot.storageQuality;
  if (quality === undefined || quality === null) return lot;
  const storability =
    typeof quality.storability === 'number' ? quality.storability : 0.7;
  const protectedStorability =
    storability >= 0.95
      ? storability
      : Math.round(Math.min(0.95, storability + 0.1) * 1000) / 1000;
  return {
    ...lot,
    storageQuality: {
      ...quality,
      storability: protectedStorability,
      clampCondition: 'protected',
    },
  };
}

/**
 * Perennial block stand-health factor for succession pricing. Purpose: a
 * diseased or declining block prices pressure for whatever follows it, while
 * a healthy block is neutral. Owner: crop quality (pure factor only); Sync:
 * block disease/stand-health truth is owned and persisted by
 * perennial-blocks; this maps its 0..1 health to a 0.85..1 settlement factor.
 */
export function perennialBlockHealthFactor(blockHealth01: number): number {
  const health =
    typeof blockHealth01 === 'number' && Number.isFinite(blockHealth01)
      ? Math.max(0, Math.min(1, blockHealth01))
      : 1;
  return Math.round((0.85 + health * 0.15) * 1000) / 1000;
}

/** Fallback test weight (lb/bu) when a crop has no published grain profile. */
export const FALLBACK_GRAIN_TEST_WEIGHT_LB = 56;

/**
 * Bushel-equivalent weight for a pounds-denominated oilseed lot. Purpose: one
 * catalog authority for every lb↔bu conversion (storage capacity, Night shrink,
 * elevator rates and combine dockage). Owner: catalog grain handling; Sync:
 * use the published `test_weight_lb_per_bu` band midpoint; other crops return
 * undefined so callers keep their existing unit behavior.
 */
export function oilseedLbPerBushel(cropId: string): number | undefined {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === marketCrop(cropId) &&
      candidate.handling_class === 'oilseed',
  );
  const band = profile?.test_weight_lb_per_bu;
  if (band === null || band === undefined) return undefined;
  return (band.min + band.max) / 2;
}

/** True when a lot is a pounds-denominated oilseed with a catalog weight basis. */
export function isOilseedWeightLot(lot: {
  readonly productId: string;
  readonly unit: string;
}): boolean {
  return lot.unit === 'lb' && oilseedLbPerBushel(lot.productId) !== undefined;
}

/**
 * Bushel-equivalent weight for any pounds-denominated grain or oilseed lot.
 * Purpose: a dry-bean or wheat lot carried in pounds converts to bushel bins
 * and elevator rates on the same published test weight as an oilseed. Owner:
 * catalog grain handling; Sync: use the `test_weight_lb_per_bu` band midpoint
 * for handling_class `grain` or `oilseed`; crops without a weight basis return
 * undefined so callers keep their existing unit behavior.
 */
export function grainWeightLbPerBushel(cropId: string): number | undefined {
  const resolved = cropId === 'corn_early' ? 'corn' : cropId;
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === resolved &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  const band = profile?.test_weight_lb_per_bu;
  if (band === null || band === undefined) return undefined;
  return (band.min + band.max) / 2;
}

/** True when a lot is pounds-denominated grain/oilseed with a catalog weight basis. */
export function isGrainWeightLot(lot: {
  readonly productId: string;
  readonly unit: string;
}): boolean {
  return (
    lot.unit === 'lb' && grainWeightLbPerBushel(lot.productId) !== undefined
  );
}

/**
 * Bushel occupancy of one storage bin. Purpose: every capacity gate and desk
 * readout measures a bin in the same unit — bushel lots count as-is and
 * pounds-denominated oilseed lots convert on the catalog test-weight basis.
 * Owner: crop quality (the oilseed weight authority); Sync: shared by
 * `store_grain`, `manage_storage action=move`, intake readouts and the
 * storage observation slice so a legal move is never refused as over-capacity.
 */
export function binOccupancyBu(
  inventory: readonly Pick<
    InventoryLotState,
    'storageStructureId' | 'quantity' | 'productId' | 'unit'
  >[],
  structureId: string,
): number {
  return inventory.reduce((total, lot) => {
    if (lot.storageStructureId !== structureId) return total;
    const lbPerBu = isGrainWeightLot(lot)
      ? grainWeightLbPerBushel(lot.productId)
      : undefined;
    return (
      total + (lbPerBu === undefined ? lot.quantity : lot.quantity / lbPerBu)
    );
  }, 0);
}

/** Published test weight band (lb/bu) from the catalog grain profile. */
export interface GrainTestWeightBand {
  readonly testWeightLbPerBu: number;
  readonly minTestWeightLbPerBu: number;
  /** Catalog band max used as the US No. 1 floor for light-weight crops. */
  readonly topGradeFloorLbPerBu: number;
}

/**
 * Resolves a grain crop's published moisture bands from the catalog profile.
 * Purpose: replaces the generic 15.5% harvest-grade ceiling with the crop's
 * own ideal-harvest ceiling while capping it at the legacy ceiling so corn and
 * other crops keep their existing grade behaviour. Owner: catalog grain
 * handling; Sync: ideal/drying/safe values must match grain-handling.json.
 */
export function grainMoistureBandsForCrop(cropId: string): {
  readonly gradeCeilingPct: number;
  readonly safeMaxPct: number | null;
  readonly dryingGatePct: number | null;
} {
  // Grain-handling profiles are keyed by the harvested crop id (`corn`), not
  // the market alias (`corn_early`), so resolve the same way the test-weight
  // reader does before missing the crop's safe band.
  const profileCropId = cropId === 'corn_early' ? 'corn' : cropId;
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === profileCropId &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed' ||
        candidate.handling_class === 'hay'),
  );
  const idealMax = profile?.ideal_harvest_moisture_pct?.max;
  const haySafeMax = profile?.safe_storage_moisture_pct?.max;
  const isHay = profile?.handling_class === 'hay';
  return {
    // Hay has a different moisture idiom: ideal baling is 14-16% and the safe
    // storage band runs to 18%, so the grain 15.5% ceiling would downgrade a
    // correctly cured bale to `high moisture`. Use the hay safe ceiling instead.
    gradeCeilingPct: isHay
      ? (haySafeMax ?? 18)
      : Math.min(15.5, idealMax ?? 15.5),
    safeMaxPct: profile?.safe_storage_moisture_pct?.max ?? null,
    dryingGatePct: profile?.elevator_drying_gate_pct ?? null,
  };
}

/**
 * Realized test weight for a grain crop from its published profile and stand
 * quality. The same value is stored on the lot and fed to `harvestGrade`, so
 * the light/US No. 2/US No. 1 bands are reached by a stored measurement rather
 * than a throwaway proxy.
 */
/** Published test-weight band for a crop, independent of realized stand quality. */
export function publishedTestWeightBandForCrop(cropId: string):
  | {
      readonly min: number;
      readonly max: number;
    }
  | undefined {
  // Grain-handling profiles are keyed by the harvested crop id (`winter_wheat`,
  // `corn`), not the market register alias (`wheat`), so use the same alias the
  // drying path does instead of `marketCrop`.
  const profileCropId = cropId === 'corn_early' ? 'corn' : cropId;
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === profileCropId &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  const band = profile?.test_weight_lb_per_bu;
  if (band === null || band === undefined) return undefined;
  return { min: band.min, max: band.max };
}

export interface SettlementGradeCap {
  readonly grade: string;
  readonly mycotoxinRisk: number;
  readonly suspect: boolean;
}

export function settlementGradeCapForLot(
  lot: {
    readonly productId: string;
    readonly grade?: string | null;
    readonly donRiskPct?: number | null;
    readonly moisturePct?: number | null;
    readonly wetHoldingHours?: number;
    readonly unit?: string;
  },
  profileAwareRiskIndex: number,
  sampleGradeThreshold: number,
): SettlementGradeCap {
  const persistedGrade =
    typeof lot.grade === 'string' && lot.grade.length > 0
      ? lot.grade
      : 'US No. 1';
  const mycotoxinRisk = donAdjustedMycotoxinRisk(
    profileAwareRiskIndex,
    lot.donRiskPct ?? undefined,
  );
  const bushelLot = lot.unit === undefined || lot.unit === 'bu';
  const failClosed =
    bushelLot &&
    typeof lot.moisturePct !== 'number' &&
    ((lot.wetHoldingHours ?? 0) > 0 || (lot.donRiskPct ?? 0) > 0);
  // Suspicion follows the published sample threshold regardless of whether the
  // crop publishes a test-weight band; a missing band must not disable the gate.
  const suspect = mycotoxinRisk >= sampleGradeThreshold;
  const capped = suspect || failClosed;
  const persistedDiscount =
    GRADE_DISCOUNTS[persistedGrade] ?? DEFAULT_GRADE_DISCOUNT;
  const sampleDiscount = GRADE_DISCOUNTS['sample'] ?? DEFAULT_GRADE_DISCOUNT;
  return {
    grade:
      capped && sampleDiscount > persistedDiscount ? 'sample' : persistedGrade,
    mycotoxinRisk: Math.round(mycotoxinRisk),
    suspect: capped,
  };
}

/** US No. 1 test-weight floor for a crop: its catalog band max, capped at the legacy 58. */
export function topGradeFloorForCrop(cropId: string): number {
  const band = publishedTestWeightBandForCrop(cropId);
  return band === undefined ? 58 : Math.min(58, band.max);
}

export function harvestGradeForCrop(input: {
  readonly cropId: string;
  readonly moisturePct: number;
  readonly testWeightLbPerBu: number;
  readonly gradeCeilingPct: number;
  readonly minTestWeightLbPerBu: number;
}): string {
  return harvestGrade(
    input.moisturePct,
    input.testWeightLbPerBu,
    input.gradeCeilingPct,
    input.minTestWeightLbPerBu,
    topGradeFloorForCrop(input.cropId),
  );
}

export function grainTestWeightBand(
  cropId: string,
  cumulativeQuality: number,
): GrainTestWeightBand {
  const profileCropId = marketCrop(cropId);
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === profileCropId &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  const published = profile?.test_weight_lb_per_bu;
  const quality = clamp(cumulativeQuality, 0, 1);
  // Oilseeds publish a much lighter band (sunflower 28–32 lb/bu), so their
  // realized measurement must span that band rather than the grain fallback;
  // a poor stand falls below the catalog minimum and earns light test weight.
  if (
    profile?.handling_class === 'oilseed' &&
    published !== null &&
    published !== undefined
  ) {
    return {
      testWeightLbPerBu:
        Math.round(
          (published.min - 2 + quality * (published.max - published.min + 2)) *
            10,
        ) / 10,
      minTestWeightLbPerBu: published.min,
      topGradeFloorLbPerBu: topGradeFloorForCrop(cropId),
    };
  }
  const base =
    published === null || published === undefined
      ? FALLBACK_GRAIN_TEST_WEIGHT_LB
      : (published.min + published.max) / 2;
  // Published grain bands can drop below the published floor at poor stand
  // quality so the `light test weight` grade is reachable from live harvest
  // state; crops without a published band keep the legacy fallback shape.
  const derivedFloor =
    published === null || published === undefined ? base - 2 : base - 3;
  const derived = Math.round((derivedFloor + quality * 6) * 10) / 10;
  // Sorghum's catalog band is a calibrated grade rule (56 lb/bu), unlike corn's
  // advisory 56 reference; clamp the derived value to the published band so a
  // high-quality sorghum lot cannot drift to a corn-like 60 lb/bu.
  if (cropId === 'sorghum' && published !== null && published !== undefined) {
    return {
      testWeightLbPerBu: published.max,
      minTestWeightLbPerBu: published.min,
      topGradeFloorLbPerBu: topGradeFloorForCrop(cropId),
    };
  }
  return {
    testWeightLbPerBu: derived,
    minTestWeightLbPerBu: Math.max(0, Math.round((base - 2) * 10) / 10),
    topGradeFloorLbPerBu: topGradeFloorForCrop(cropId),
  };
}

/**
 * Regrades a high-moisture grain lot once drying brings it into safe storage
 * range. A lot dried inside the crop's published safe band reaches US No. 1;
 * otherwise the legacy 15%/18% bands still apply and other grades are intact.
 */
export function grainGradeAfterDrying(
  grade: string | null | undefined,
  moisturePct: number,
  safeMoistureMaxPct?: number | null,
): string | null {
  if (grade !== 'high moisture') return grade ?? null;
  assertFinite(moisturePct, 'grain moisture');
  if (
    safeMoistureMaxPct !== null &&
    safeMoistureMaxPct !== undefined &&
    Number.isFinite(safeMoistureMaxPct) &&
    moisturePct <= safeMoistureMaxPct
  ) {
    return 'US No. 1';
  }
  if (moisturePct <= 15) return 'US No. 2';
  if (moisturePct <= 18) return 'US No. 3';
  return grade;
}

/** Worst-to-best ladder a drying batch may recover one age-lost step along. */
const RECONDITIONING_GRADE_LADDER: readonly string[] = [
  'sample',
  'US No. 3',
  'US No. 2',
  'US No. 1',
];

/**
 * Grade a dried lot earns when the batch is also a bounded reconditioning:
 * the moisture repair in `grainGradeAfterDrying` always applies, and a lot that
 * sat long enough to fall down the storage-days ladder from its bin-entry grade
 * recovers exactly one rung, never past that entry grade. A harvest-grade lot
 * that never aged (or was downgraded by a non-age cap) is left unchanged.
 */
export function grainGradeAfterReconditioning(
  grade: string | null | undefined,
  moisturePct: number,
  safeMoistureMaxPct?: number | null,
  gradeAtStorageEntry?: string | null,
): string | null {
  const afterDrying = grainGradeAfterDrying(
    grade,
    moisturePct,
    safeMoistureMaxPct,
  );
  if (afterDrying === null || afterDrying === undefined) return afterDrying;
  const currentIndex = RECONDITIONING_GRADE_LADDER.indexOf(afterDrying);
  const entryIndex =
    gradeAtStorageEntry === null || gradeAtStorageEntry === undefined
      ? -1
      : RECONDITIONING_GRADE_LADDER.indexOf(gradeAtStorageEntry);
  if (currentIndex < 0 || entryIndex < 0 || currentIndex >= entryIndex) {
    return afterDrying;
  }
  return (
    RECONDITIONING_GRADE_LADDER[Math.min(entryIndex, currentIndex + 1)] ??
    afterDrying
  );
}

/**
 * Grade a dried lot carries after a batch. Purpose: a malting-barley lot that
 * graded `feed` only because its field moisture was above the 13.5% malting
 * limit must regain `malting` once dried in spec, using the lot's persisted
 * protein/germination/DON truth; every drying rail (manual and automated,
 * full and partial batch) calls this one helper. A lot that aged out of
 * malting in storage (`gradeAtStorageEntry === 'malting'`) keeps its aged
 * grade, and a lot missing the protein/germination spec stays feed.
 * Owner: crop quality; Sync: `maltingClaimForLot` and the reconditioning
 * ladder above.
 */
export function grainGradeAfterDryingBatch(input: {
  readonly productId: string;
  readonly grade: string | null | undefined;
  readonly moisturePct: number;
  readonly safeMoistureMaxPct?: number | null;
  readonly gradeAtStorageEntry?: string | null;
  readonly proteinPct?: number | null;
  readonly germinationPct?: number | null;
  readonly donRiskPct?: number | null;
  readonly fusariumRejected?: boolean;
  readonly cumulativeQuality?: number | null;
}): string | null {
  const reconditioned = grainGradeAfterReconditioning(
    input.grade,
    input.moisturePct,
    input.safeMoistureMaxPct,
    input.gradeAtStorageEntry,
  );
  if (input.productId !== 'barley' || reconditioned !== 'feed') {
    return reconditioned;
  }
  // A lot that aged down from malting in storage is not restored by drying.
  if (input.gradeAtStorageEntry === 'malting') return reconditioned;
  const claim = maltingClaimForLot({
    proteinPct: input.proteinPct,
    moisturePct: input.moisturePct,
    germinationPct: input.germinationPct,
    donRiskPct: input.donRiskPct,
    fusariumRejected: input.fusariumRejected,
    cumulativeQuality: input.cumulativeQuality,
  });
  return !claim.missingSpec && claim.accepted ? 'malting' : reconditioned;
}

/**
 * Grades a stored grain lot after elapsed days. A `storage_sensitive` lot
 * ages one and a half times faster than an ordinary grain lot; unflagged
 * lots keep the published thresholds unchanged. `high moisture` is excluded
 * from the ladder: a wet lot is priced by the moisture/drying gate and the
 * wet-holding risk path instead. Owner: crop quality; Sync: flag source is
 * `catalog/crops.ts#isStorageSensitiveCrop`.
 */
export function grainGradeAfterStorageDays(
  grade: string | null | undefined,
  daysInStorage: number,
  storageSensitive: boolean = false,
): string | null {
  if (grade === null || grade === undefined) return null;
  if (!Number.isFinite(daysInStorage) || daysInStorage < 0) {
    throw new RangeError('storage days must be finite and non-negative');
  }
  const effectiveDays = storageSensitive ? daysInStorage * 1.5 : daysInStorage;
  if (grade === 'US No. 1') {
    if (effectiveDays >= 240) return 'sample';
    if (effectiveDays >= 120) return 'US No. 3';
    if (effectiveDays >= 60) return 'US No. 2';
  } else if (grade === 'US No. 2') {
    if (effectiveDays >= 240) return 'sample';
    if (effectiveDays >= 120) return 'US No. 3';
  } else if (grade === 'US No. 3' && effectiveDays >= 180) {
    return 'sample';
  } else if (grade === 'malting') {
    if (effectiveDays >= 365) return 'sample';
    if (effectiveDays >= 180) return 'feed';
  } else if (grade === 'feed' && effectiveDays >= 365) {
    return 'sample';
  }
  return grade;
}
