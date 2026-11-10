/** Crop-specific quality mechanics for potato, sugar beet and alfalfa. */
import type { SimClock } from './clock.ts';
import type { CropStage, CropStand } from './phenology.ts';
import type {
  FieldCropQualityState,
  FieldHistoryEntry,
  FieldState,
  InventoryLotState,
  InventoryStorageQualityState,
} from './state/types.ts';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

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

/** Quality multiplier from potato late-blight pressure. */
export function potatoBlightQuality(pressure: number): number {
  assertFinite(pressure, 'blight pressure');
  return clamp(1 - 0.6 * clamp(pressure, 0, 1), 0.4, 1);
}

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
  return clamp(factor, 0.75, 1.05);
}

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
    const sugar = sugarBeetQuality({
      cumulativeQuality: input.stand.cumulativeQuality,
      soilNitrogenKgHa: input.field.soil.nitrogenKgHa,
      soilWaterFraction: soilWaterFraction(input.field),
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
  lots: InventoryLotState[],
  clock: SimClock,
): InventoryLotState[] {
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
    return {
      ...lot,
      quantity: Math.round(lot.quantity * keep * 1e6) / 1e6,
      valueCents: Math.round(lot.valueCents * keep),
      storageQuality: { ...quality, storageLossPct: targetLoss },
    };
  });
  if (!changed) return lots;
  return next.filter((lot) => lot.quantity > 1e-9);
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
