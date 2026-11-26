/** Crop-specific quality mechanics for potato, sugar beet and alfalfa. */
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import {
  isRootWeightLot,
  regradedRootGrade,
} from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import type { CropStage, CropStand } from './phenology.ts';
import type {
  FieldCropQualityState,
  FieldHistoryEntry,
  FieldState,
  InventoryLotState,
  InventoryStorageQualityState,
} from './state/types.ts';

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

/** Weather/history pressure for potato late blight (0..1). */
export function potatoBlightPressure(input: {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly stage: CropStage;
  readonly priorPotatoSeasons?: number;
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
  return clamp(
    (0.75 * temperature * moisture + rotation) * canopy[input.stage],
    0,
    1,
  );
}

// @lat: [[crop-operations#Crop operations#Quality grading]]
/** Quality multiplier from potato late-blight pressure. */
export function potatoBlightQuality(pressure: number): number {
  assertFinite(pressure, 'blight pressure');
  return clamp(1 - 0.6 * clamp(pressure, 0, 1), 0.4, 1);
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
  const blightPenalty = blight * 0.3;
  const qualityPenalty = Math.max(0, 0.8 - cumulative) * 0.3;
  const storability = clamp(
    0.93 - heatPenalty - delayPenalty - blightPenalty - qualityPenalty,
    0.45,
    0.95,
  );
  const storageLossPctPer30Days = clamp((1 - storability) * 30, 1, 12);
  const grade =
    blight >= 0.55 || storability < 0.55
      ? 'sample'
      : storability >= 0.82 && input.soilTempC <= 20 && daysDelayed <= 14
        ? 'US No. 1'
        : 'US No. 2';
  return {
    grade,
    curingDays,
    storability,
    storageLossPctPer30Days,
  };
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
  const sugarContentPct = clamp(
    16.5 +
      (quality - 0.8) * 8 -
      Math.max(0, nitrogen - 150) * 0.008 -
      Math.max(0, delay - 14) * 0.05,
    11,
    21,
  );
  const tarePct = clamp(
    6 + Math.max(0, water - 0.6) * 20 + Math.max(0, delay - 10) * 0.15,
    4,
    20,
  );
  const grade =
    sugarContentPct >= 16 && tarePct <= 10
      ? 'US No. 1'
      : sugarContentPct >= 14 && tarePct <= 14
        ? 'US No. 2'
        : 'sample';
  const valueFactor = clamp(
    1 + (sugarContentPct - 16.5) * 0.03 - Math.max(0, tarePct - 6) * 0.006,
    0.75,
    1.2,
  );
  return { sugarContentPct, tarePct, grade, valueFactor };
}

/** Root holding window (days) published by the catalog root profile. */
function rootHoldingDays(cropId: string): number {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === cropId && candidate.handling_class === 'root',
  );
  const hours = profile?.short_term_holding_hours;
  if (hours === null || hours === undefined) return 14;
  return Math.round(clamp((hours.min + hours.max) / 48, 10, 30));
}

/** One lot's elapsed storage time against its catalog holding window. */
export function rootHoldingWindowStatus(
  lot: InventoryLotState,
  clock: SimClock,
): {
  readonly exceeded: boolean;
  readonly windowDays: number;
  readonly elapsedDays: number;
  readonly cropId: string;
} {
  const quality = lot.storageQuality;
  const storedYear = quality?.storedYearIndex ?? clock.yearIndex;
  const storedDay = quality?.storedDay ?? clock.day;
  const elapsedDays = Math.max(
    0,
    (clock.yearIndex - storedYear) * 365 + clock.day - storedDay,
  );
  const windowDays = rootHoldingDays(lot.productId);
  return {
    exceeded:
      isRootWeightLot(lot.productId, lot.unit) && elapsedDays > windowDays,
    windowDays,
    elapsedDays,
    cropId: lot.productId,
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
}[] {
  return lots.flatMap((lot) => {
    const status = rootHoldingWindowStatus(lot, clock);
    if (!status.exceeded) return [];
    return [
      {
        id: `root-holding:${lot.id}`,
        kind: 'alert' as const,
        message:
          `${lot.productId} lot ${lot.id} has been held ${status.elapsedDays}d ` +
          `past its ${status.windowDays}d catalog holding window`,
        severity: 'medium' as const,
        enablingTool: 'sell_spot',
      },
    ];
  });
}

/** Structured storability outcome for a sugar-beet lot at harvest. */
export interface SugarBeetStorability {
  readonly storability: number;
  readonly curingDays: number;
  readonly storageLossPct: number;
}

/** Catalog-anchored curing/storability record for a harvested sugar-beet lot. */
function sugarBeetStorability(input: {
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
    curingDays: rootHoldingDays('sugar_beet'),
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
  if (last === 'soybean' || last === 'alfalfa' || last === 'cover_mix') {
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
}

/**
 * One-call harvest overlay for specialty crops: tare shrink, sugar grade,
 * potato curing/storability and alfalfa stand-age forage quality.
 */
export function harvestQualityOverlay(input: {
  readonly cropId: string;
  readonly stand: Pick<CropStand, 'cumulativeQuality' | 'plantingYear'>;
  readonly field: FieldState;
  readonly daysDelayed: number;
  readonly yearIndex: number;
  readonly day: number;
}): HarvestQualityOverlay {
  const stored = {
    cropId: input.cropId,
    storedYearIndex: input.yearIndex,
    storedDay: input.day,
  };
  if (input.cropId === 'potato') {
    const blightPressure =
      input.field.cropQuality?.blightPressure ??
      Math.max(0, 1 - clamp(input.stand.cumulativeQuality, 0, 1));
    const cure = potatoCureOutcome({
      soilTempC: input.field.soil.temperatureC,
      daysDelayed: input.daysDelayed,
      blightPressure,
      cumulativeQuality: input.stand.cumulativeQuality,
    });
    return {
      quantityFactor: 1,
      valueFactor: clamp(0.75 + cure.storability * 0.25, 0.8, 1),
      grade: cure.grade,
      quality: {
        ...stored,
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
    });
    return {
      quantityFactor: 1,
      valueFactor: 1,
      grade: forage.grade,
      quality: { ...stored },
    };
  }
  return { quantityFactor: 1, valueFactor: 1, grade: null };
}

/** Crop-quality record written back while a potato stand is growing. */
export function fieldCropQuality(
  cropId: string,
  blightPressure: number,
): FieldCropQualityState {
  return { cropId, blightPressure: clamp(blightPressure, 0, 1) };
}

/** Applies one night of storage shrink to lots carrying a storability record. */
export function advanceStoredCropQuality(
  lots: readonly InventoryLotState[],
  clock: SimClock,
): readonly InventoryLotState[] {
  const currentOrdinal = clock.yearIndex * 365 + clock.day;
  let changed = false;
  const next = lots.map((lot) => {
    const quality = lot.storageQuality;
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
    const monthlyLoss = clamp(
      (1 - clamp(quality.storability, 0, 1)) * 30,
      0.01,
      0.12,
    );
    const targetLoss = clamp(1 - (1 - monthlyLoss) ** (elapsed / 30), 0, 0.95);
    const previousLoss = clamp(quality.storageLossPct ?? 0, 0, 0.95);
    if (targetLoss <= previousLoss + 1e-9) return lot;
    const keep = (1 - targetLoss) / (1 - previousLoss);
    changed = true;
    const rootLot = isRootWeightLot(lot.productId, lot.unit);
    const grade =
      lot.grade === null || lot.grade === undefined
        ? null
        : rootLot
          ? regradedRootGrade(lot.grade, targetLoss)
          : grainGradeAfterStorageDays(lot.grade, elapsed);
    return {
      ...lot,
      quantity: Math.round(lot.quantity * keep),
      valueCents: Math.round(lot.valueCents * keep),
      ...(grade === null ? {} : { grade }),
      storageQuality: { ...quality, storageLossPct: targetLoss },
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
  const sameCrop = recent.filter((record) => record.cropId === cropId).length;
  if (sameCrop === 0) return 0;
  const consecutive = (() => {
    let count = 0;
    for (let index = recent.length - 1; index >= 0; index -= 1) {
      if (recent[index]?.cropId !== cropId) break;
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
  const records = history ?? [];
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
  const since = yearsSinceCrop(
    input.history,
    input.cropId,
    input.currentYearIndex,
  );
  if (since === null) return 0;
  return Math.max(0, Math.min(1, 1 - since / interval));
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

/** Malting-barley acceptance from protein, moisture and germination. */
export function maltingBarleyQuality(input: {
  readonly proteinPct: number;
  readonly moisturePct: number;
  readonly germinationPct: number;
  readonly cumulativeQuality?: number;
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
  if (input.proteinPct < 9 || input.proteinPct > 12.5) {
    reason = 'protein outside malting band (9-12.5%)';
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
      ? clamp(1 + (11 - Math.abs(input.proteinPct - 11)) * 0.01, 0.95, 1.08)
      : clamp(0.65 + quality * 0.15, 0.65, 0.8),
    ...(reason === undefined ? {} : { reason }),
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
 */
export function fusariumTimingAdjustment(input: {
  readonly cropId: string;
  readonly sprayedAtHead: boolean;
  readonly diseasePressure: number;
}): { readonly valueFactor: number; readonly grade: string | null } {
  if (input.cropId !== 'winter_wheat' && input.cropId !== 'barley') {
    return { valueFactor: 1, grade: null };
  }
  const pressure = clamp(input.diseasePressure, 0, 1);
  if (input.sprayedAtHead) {
    return {
      valueFactor: clamp(1 + 0.05 * (1 - pressure), 1, 1.05),
      grade: pressure > 0.7 ? 'US No. 2' : 'US No. 1',
    };
  }
  if (pressure >= 0.5) {
    return {
      valueFactor: clamp(0.7 - pressure * 0.1, 0.55, 0.7),
      grade: 'sample',
    };
  }
  if (pressure >= 0.25) {
    return { valueFactor: 0.88, grade: 'US No. 3' };
  }
  return { valueFactor: 1, grade: null };
}

/**
 * Potato blight-window economics: protectant ahead of humid weather holds
 * the canopy; missing the window rots grade and storability. Reuses the
 * potato curing path instead of a second grading scheme.
 */
export function potatoBlightTimingAdjustment(input: {
  readonly sprayedProtectant: boolean;
  readonly blightPressure: number;
}): { readonly valueFactor: number; readonly grade: string | null } {
  const pressure = clamp(input.blightPressure, 0, 1);
  if (input.sprayedProtectant) {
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
 */
export function beeHazardYieldFactor(input: {
  readonly sprayedAtBloom: boolean;
  readonly coloniesForaging: boolean;
}): number {
  if (input.sprayedAtBloom && input.coloniesForaging) return 0.88;
  return 1;
}

/** Fallback test weight (lb/bu) when a crop has no published grain profile. */
export const FALLBACK_GRAIN_TEST_WEIGHT_LB = 56;

/** Published test weight band (lb/bu) from the catalog grain profile. */
export interface GrainTestWeightBand {
  readonly testWeightLbPerBu: number;
  readonly minTestWeightLbPerBu: number;
}

/**
 * Realized test weight for a grain crop from its published profile and stand
 * quality. The same value is stored on the lot and fed to `harvestGrade`, so
 * the light/US No. 2/US No. 1 bands are reached by a stored measurement rather
 * than a throwaway proxy.
 */
export function grainTestWeightBand(
  cropId: string,
  cumulativeQuality: number,
): GrainTestWeightBand {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === cropId && candidate.handling_class === 'grain',
  );
  const published = profile?.test_weight_lb_per_bu;
  const base =
    published === null || published === undefined
      ? FALLBACK_GRAIN_TEST_WEIGHT_LB
      : (published.min + published.max) / 2;
  const quality = clamp(cumulativeQuality, 0, 1);
  const testWeightLbPerBu = Math.round((base - 2 + quality * 6) * 10) / 10;
  return {
    testWeightLbPerBu,
    minTestWeightLbPerBu: Math.max(0, Math.round((base - 2) * 10) / 10),
  };
}

/**
 * Regrades a high-moisture grain lot once drying brings it into safe storage
 * range. Other grades and lots that remain too wet keep their original label.
 */
export function grainGradeAfterDrying(
  grade: string | null | undefined,
  moisturePct: number,
): string | null {
  if (grade !== 'high moisture') return grade ?? null;
  assertFinite(moisturePct, 'grain moisture');
  if (moisturePct <= 15) return 'US No. 2';
  if (moisturePct <= 18) return 'US No. 3';
  return grade;
}

export function grainGradeAfterStorageDays(
  grade: string | null | undefined,
  daysInStorage: number,
): string | null {
  if (grade === null || grade === undefined) return null;
  if (!Number.isFinite(daysInStorage) || daysInStorage < 0) {
    throw new RangeError('storage days must be finite and non-negative');
  }
  if (grade === 'US No. 1') {
    if (daysInStorage >= 240) return 'sample';
    if (daysInStorage >= 120) return 'US No. 3';
    if (daysInStorage >= 60) return 'US No. 2';
  } else if (grade === 'US No. 2') {
    if (daysInStorage >= 240) return 'sample';
    if (daysInStorage >= 120) return 'US No. 3';
  } else if (grade === 'US No. 3' && daysInStorage >= 180) {
    return 'sample';
  }
  return grade;
}
