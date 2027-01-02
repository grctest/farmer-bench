/** Calculates crop yield potential and realized harvest output from crop conditions. */
import {
  cropHistorySequence,
  type FieldHistoryRecord,
} from './field-history.ts';

export interface YieldPotentialInputs {
  readonly catalogMaxYield: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly seedQuality: number;
  readonly populationFactor: number;
}

// @lat: [[crops#Crops and soil#Yield and harvest#Yield formation and stress]]
// @lat: [[crops#Crops and soil#Yield and harvest]]
/** Computes yield potential before daily quality stresses. */
export function yieldPotential(inputs: YieldPotentialInputs): number {
  return (
    inputs.catalogMaxYield *
    inputs.soilClassMultiplier *
    inputs.plantingFitness *
    inputs.seedQuality *
    inputs.populationFactor
  );
}

/** Applies the accumulated daily quality product to yield potential. */
export function biologicalYield(
  potential: number,
  dailyQualityProduct: number,
): number {
  return potential * dailyQualityProduct;
}

/** Rotation memory supplied by harvest settlement alongside yield inputs. */
export interface HarvestRotationContext {
  readonly fieldHistory: readonly FieldHistoryRecord[] | undefined;
  readonly cropId: string;
}

/**
 * Consecutive corn seasons ending with the current crop, derived from the
 * bounded field history through the shared history-sequence helper. Non-corn
 * crops never enter the continuous-corn ceiling.
 */
export function consecutiveCornSeasons(
  fieldHistory: readonly FieldHistoryRecord[] | undefined,
  cropId: string,
): number {
  if (cropId !== 'corn' && cropId !== 'corn_early') return 0;
  const sequence = cropHistorySequence(fieldHistory);
  let seasons = 1;
  for (let index = sequence.length - 1; index >= 0; index -= 1) {
    const prior = sequence[index];
    if (prior !== 'corn' && prior !== 'corn_early') break;
    seasons += 1;
  }
  return seasons;
}

/** Continuous-corn yield factor implied by a field's recorded history. */
export function continuousCornFactorForHistory(
  fieldHistory: readonly FieldHistoryRecord[] | undefined,
  cropId: string,
): number {
  const seasons = consecutiveCornSeasons(fieldHistory, cropId);
  return seasons <= 1 ? 1 : continuousCornYieldFactor(seasons);
}

/**
 * Applies harvest efficiency and delay spoilage at harvest. When rotation
 * context is supplied the yield is also multiplied by the continuous-corn
 * ceiling factor; legacy three-argument callers keep the unpriced result.
 */
export function harvestedYield(
  biological: number,
  harvestEfficiency: number,
  delaySpoilageFactor: number,
  rotation?: HarvestRotationContext,
): number {
  const base = biological * harvestEfficiency * delaySpoilageFactor;
  return rotation === undefined
    ? base
    : base *
        continuousCornFactorForHistory(rotation.fieldHistory, rotation.cropId);
}

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
/**
 * ADVISORY legacy calculator: no production settlement caller. The live
 * water-stress yield effect is `etDeficitYieldFactor` over `WATER_STRESS_KY`,
 * surfaced to agents via `waterStressKyDiagnostics` in agronomy.ts. Do not
 * apply this as a second yield multiplier.
 */
export function waterStressFactor(waterSupplyRatio: number): number {
  if (!Number.isFinite(waterSupplyRatio) || waterSupplyRatio < 0) {
    throw new RangeError('water supply ratio must be finite and non-negative');
  }
  return Math.max(0, Math.min(1, waterSupplyRatio));
}

/** Returns a bounded nitrogen-stress factor for crop yield. */
export function nitrogenStressFactor(nitrogenSupplyRatio: number): number {
  if (!Number.isFinite(nitrogenSupplyRatio) || nitrogenSupplyRatio < 0) {
    throw new RangeError(
      'nitrogen supply ratio must be finite and non-negative',
    );
  }
  return Math.max(0, Math.min(1, nitrogenSupplyRatio));
}

/** Returns a bounded heat-stress factor for crop yield. */
export function heatStressFactor(
  temperatureC: number,
  thresholdC: number,
): number {
  if (!Number.isFinite(temperatureC) || !Number.isFinite(thresholdC)) {
    throw new RangeError('heat stress temperatures must be finite');
  }
  if (temperatureC <= thresholdC) return 1;
  return Math.max(0, 1 - (temperatureC - thresholdC) / 10);
}

/** Returns a bounded frost-stress factor for crop yield. */
export function frostStressFactor(
  temperatureC: number,
  thresholdC: number,
): number {
  if (!Number.isFinite(temperatureC) || !Number.isFinite(thresholdC)) {
    throw new RangeError('frost stress temperatures must be finite');
  }
  if (temperatureC >= thresholdC) return 1;
  return Math.max(0, 1 - (thresholdC - temperatureC) / 5);
}

/** Reachable waterlogging band: field-capacity wetness to a soaked profile. */
export const WATERLOGGING_ONSET_WFPS = 0.55;
export const WATERLOGGING_FULL_WFPS = 0.8;
/**
 * Reachable pre-drain waterlogging band on the plant-available water fraction.
 * Shipped loam sits at ~0.50 WFPS at field capacity, below the 0.55 WFPS onset
 * and capped there by [[src/farmbench/engine/soil.ts#updateSoilWithFlux]], so
 * the yield channel instead uses the pre-drain available-water fraction, whose
 * 0.85 onset matches the published trafficability wet threshold and reaches
 * 1.0 when rain saturates the profile.
 */
export const WATERLOGGING_PRE_DRAIN_ONSET_FRACTION = 0.85;
export const WATERLOGGING_PRE_DRAIN_FULL_FRACTION = 1.0;

/**
 * Returns a bounded waterlogging-stress factor for crop yield on the reachable
 * 0.55..0.8 dynamic-WFPS band; callers may override the band explicitly.
 */
export function waterloggingStressFactor(
  waterFilledPoreSpace: number,
  onsetWfps = WATERLOGGING_ONSET_WFPS,
  fullWfps = WATERLOGGING_FULL_WFPS,
): number {
  if (
    !Number.isFinite(waterFilledPoreSpace) ||
    waterFilledPoreSpace < 0 ||
    waterFilledPoreSpace > 1
  ) {
    throw new RangeError('water-filled pore space must be between 0 and 1');
  }
  if (
    !Number.isFinite(onsetWfps) ||
    !Number.isFinite(fullWfps) ||
    onsetWfps < 0 ||
    fullWfps > 1 ||
    fullWfps <= onsetWfps
  ) {
    throw new RangeError('waterlogging WFPS band is invalid');
  }
  if (waterFilledPoreSpace <= onsetWfps) return 1;
  return Math.max(
    0,
    1 - (waterFilledPoreSpace - onsetWfps) / (fullWfps - onsetWfps),
  );
}

// @lat: [[crops#Crops and soil#Yield and harvest#Observation and advisory views]]
/** Returns a bounded lodging-stress factor for crop yield. */
export function lodgingStressFactor(lodgingPct: number): number {
  if (!Number.isFinite(lodgingPct) || lodgingPct < 0 || lodgingPct > 100) {
    throw new RangeError('lodging percentage must be between 0 and 100');
  }
  return Math.max(0, 1 - lodgingPct / 100);
}

// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
/** Shared water stress constant used across yield calculations. */
export const waterStress = waterStressFactor;
/** Shared nitrogen stress constant used across yield calculations. */
export const nitrogenStress = nitrogenStressFactor;
/** Shared heat stress constant used across yield calculations. */
export const heatStress = heatStressFactor;
/** Shared frost stress constant used across yield calculations. */
export const frostStress = frostStressFactor;
/** Shared waterlogging stress constant used across yield calculations. */
export const waterloggingStress = waterloggingStressFactor;
/**
 * Stage-specific crop yield-response factors (Ky) for water stress, where
 * `1 - Y/Ym = Ky * (1 - ETa/ETm)` (Plan 29 §A.3). Source editions 2024/2025 &
 * 2025/2026, central Iowa; each value is a calibrated point; band tests key
 * to this table. `overall` is the fallback when no sensitive stage applies.
 */
export const WATER_STRESS_KY = {
  corn: {
    overall: 1.3,
    emergence: 0.4,
    V6_V12: 0.4,
    VT_R1: 1.5,
    R2_R5: 0.8,
    mature: 0.2,
  },
  soybean: { overall: 0.85, R1_R2: 0.5, R3_R5: 1.1 },
  small_grain: { overall: 1.0, boot_anthesis: 1.3 },
  potato: { overall: 1.1, tuber_initiation_bulking: 1.25 },
  sugar_beet: { overall: 1.0 },
  alfalfa: { overall: 1.1 },
  canola: { overall: 0.95, flowering: 1.2 },
  // Sunflower's catalog water_sensitivity_peak is seed fill (grain_fill on the
  // machine stage clock); flowering is a secondary sensitive band. Both carry
  // the same calibrated Ky so a drought at either stage is not flattened to the
  // overall fallback.
  sunflower: { overall: 0.85, flowering: 1.15, 'seed fill': 1.15 },
  // Published sorghum drought hedge: a deliberately shallow Ky (below corn's
  // 1.3 overall / 1.5 flowering) so the flatter ET-deficit curve is explicit
  // and observable rather than an emergent fallback from having no entry.
  sorghum: { overall: 0.65 },
  // Dry beans are most sensitive at pod set (catalog water_sensitivity_peak);
  // provisional band pending calibration, with a shallower vegetative response.
  dry_bean: { overall: 0.9, 'pod set': 1.15 },
  // Pumpkin's catalog peak is fruit set; without an entry the whole ET-deficit
  // path fell back to no consequence. Provisional estimate band.
  pumpkin: { overall: 0.95, 'fruit set': 1.2 },
  // Provisional ornamental Ky bands (estimate/low). Purpose: drought in the
  // catalog's `flowering` water-sensitivity peak must cut bunch yield, not pass
  // through as a neutral grain fallback. Owner: yield water stress; Sync: the
  // `flowering` stage key matches the flower catalog water peak and stand stage.
  cut_flowers: { overall: 1.0, flowering: 1.3 },
  sunflower_flowers: { overall: 1.0, flowering: 1.25 },
  // Cover mix has no catalog `water_sensitivity_peak`, so without an entry
  // the ET-deficit overlay was neutral (ky 0) for a drought-stressed
  // establishment. Provisional estimate band pending calibration.
  cover_mix: { overall: 0.9 },
} as const;

export type WaterStressCropId = keyof typeof WATER_STRESS_KY;

/** Maps a catalog crop id onto the calibrated Ky crop group. */
export function waterStressCropIdFor(
  cropId: string | undefined,
): WaterStressCropId | undefined {
  if (cropId === undefined) return undefined;
  if (cropId === 'corn' || cropId === 'corn_early') return 'corn';
  if (cropId === 'soybean') return 'soybean';
  if (cropId === 'potato') return 'potato';
  if (cropId === 'sugar_beet') return 'sugar_beet';
  if (cropId === 'alfalfa') return 'alfalfa';
  if (cropId === 'canola') return 'canola';
  if (cropId === 'sunflower') return 'sunflower';
  if (cropId === 'sorghum') return 'sorghum';
  if (cropId === 'dry_bean') return 'dry_bean';
  if (cropId === 'pumpkin') return 'pumpkin';
  if (cropId === 'cover_mix') return 'cover_mix';
  if (cropId === 'cut_flowers' || cropId === 'sunflower_flowers') return cropId;
  if (
    cropId === 'winter_wheat' ||
    cropId === 'spring_wheat' ||
    cropId === 'barley' ||
    cropId === 'oats' ||
    cropId === 'rye'
  ) {
    return 'small_grain';
  }
  return undefined;
}

/** Maps a stand stage onto the calibrated Ky stage for a crop group. */
export function waterStressStageFor(
  cropId: WaterStressCropId | undefined,
  stage: string | undefined,
): string | undefined {
  if (cropId === undefined || stage === undefined) return undefined;
  if (cropId === 'corn') {
    if (stage === 'emergence') return 'emergence';
    if (stage === 'vegetative') return 'V6_V12';
    if (stage === 'flowering') return 'VT_R1';
    if (stage === 'grain_fill') return 'R2_R5';
    if (stage === 'mature') return 'mature';
  }
  if (cropId === 'soybean') {
    if (stage === 'flowering') return 'R1_R2';
    if (stage === 'grain_fill') return 'R3_R5';
  }
  if (cropId === 'small_grain' && stage === 'flowering') {
    return 'boot_anthesis';
  }
  if (
    (cropId === 'canola' || cropId === 'sunflower') &&
    stage === 'flowering'
  ) {
    return 'flowering';
  }
  // Sunflower's published water-sensitivity peak is seed fill, which the
  // machine stand clock reports as grain_fill.
  if (cropId === 'sunflower' && stage === 'grain_fill') {
    return 'seed fill';
  }
  if (cropId === 'potato' && stage === 'flowering') {
    return 'tuber_initiation_bulking';
  }
  // Sorghum's published curve is a single shallow overall band, so every
  // unmapped stage still resolves to it and can emit telemetry. Other crops
  // keep their legacy undefined behaviour for unmapped stages.
  if (cropId === 'sorghum') return 'overall';
  // Machine stage `grain_fill` is pod set for dry beans; vegetative and
  // flowering stages fall back to the crop's overall band.
  if (cropId === 'dry_bean' && stage === 'grain_fill') return 'pod set';
  // Pumpkin sets fruit entering the fruit-fill stage; the catalog peak is
  // `fruit set`, so the ET-deficit curve keys to it there.
  if (cropId === 'pumpkin' && stage === 'grain_fill') return 'fruit set';
  // Ornamental stands stay in `flowering` across repeat cuts; that is their
  // published water-sensitive peak, so drought at bloom uses the higher Ky.
  if (
    (cropId === 'cut_flowers' || cropId === 'sunflower_flowers') &&
    stage === 'flowering'
  ) {
    return 'flowering';
  }
  return undefined;
}

/** Ky for a crop/stage, falling back to the crop's overall value. */
export function kyForCropStage(
  cropId: WaterStressCropId,
  stage?: string,
): number {
  const table: Readonly<Record<string, number>> | undefined =
    WATER_STRESS_KY[cropId];
  if (table === undefined) {
    throw new RangeError(`unknown water-stress crop: ${String(cropId)}`);
  }
  if (stage !== undefined && stage in table) return table[stage] as number;
  return table['overall'] as number;
}

/** Yield factor from an ET deficit using the canonical Ky relation. */
export function etDeficitYieldFactor(
  cropId: WaterStressCropId,
  etActualMm: number,
  etPotentialMm: number,
  stage?: string,
): number {
  if (
    !Number.isFinite(etActualMm) ||
    etActualMm < 0 ||
    !Number.isFinite(etPotentialMm) ||
    etPotentialMm <= 0
  ) {
    throw new RangeError('ET must be finite with a positive potential');
  }
  const etRatio = Math.min(1, etActualMm / etPotentialMm);
  return Math.max(0, 1 - kyForCropStage(cropId, stage) * (1 - etRatio));
}

/**
 * Continuous-corn yield-ceiling penalty versus corn after soybean (Plan 29
 * §A.2): -5% to -15%. The second consecutive corn takes 5%, the third 10%,
 * and the fourth or later 15%. Central Iowa; band tolerance ±2 percentage
 * points, keyed by a named band test.
 */
export const CONTINUOUS_CORN_YIELD_PENALTY_PCT = {
  minimum: 5,
  maximum: 15,
  secondYear: 5,
  thirdYear: 10,
  fourthYearPlus: 15,
} as const;

/** Yield-ceiling factor for consecutive corn years (1 = no penalty). */
export function continuousCornYieldFactor(
  consecutiveCornYears: number,
): number {
  if (!Number.isInteger(consecutiveCornYears) || consecutiveCornYears < 1) {
    throw new RangeError('consecutive corn years must be a positive integer');
  }
  if (consecutiveCornYears === 1) return 1;
  const penalty =
    consecutiveCornYears === 2
      ? CONTINUOUS_CORN_YIELD_PENALTY_PCT.secondYear
      : consecutiveCornYears === 3
        ? CONTINUOUS_CORN_YIELD_PENALTY_PCT.thirdYear
        : CONTINUOUS_CORN_YIELD_PENALTY_PCT.fourthYearPlus;
  return 1 - penalty / 100;
}

/** Shared lodging stress constant used across yield calculations. */
export const lodgingStress = lodgingStressFactor;

/** Inputs for the multi-year soil-memory yield factor. */
export interface SoilMemoryYieldInputs {
  readonly weedSeedbank?: number;
  readonly herbicideCarryover?: number;
  readonly phosphorusStratification?: number;
  readonly erosionLossKgHa?: number;
  /** Cumulative topsoil lost this season (kg/ha), from settled erosion events. */
  readonly soilLostKgHa?: number;
}

/**
 * Combined yield factor from multi-year soil memory. Weeds and carryover are
 * priced immediately; severe phosphorus stratification and erosion compound
 * slowly. Each term is bounded so no single legacy effect zeroes a crop.
 */
export function soilMemoryYieldFactor(inputs: SoilMemoryYieldInputs): number {
  const clamp01 = (value: number | undefined): number =>
    value === undefined ? 0 : Math.max(0, Math.min(1, value));
  const weed = 1 - 0.15 * clamp01(inputs.weedSeedbank);
  const carryover = 1 - 0.1 * clamp01(inputs.herbicideCarryover);
  const stratification = clamp01(inputs.phosphorusStratification);
  const phosphorus = 1 - Math.max(0, stratification - 0.5) * 0.16;
  const erosionRatePenalty = Math.min(
    0.15,
    Math.max(0, inputs.erosionLossKgHa ?? 0) / 20_000,
  );
  const topsoilLossPenalty = Math.min(
    0.15,
    Math.max(0, inputs.soilLostKgHa ?? 0) / 10_000,
  );
  const erosion = 1 - Math.max(erosionRatePenalty, topsoilLossPenalty);
  return Math.max(0, Math.min(1, weed * carryover * phosphorus * erosion));
}

/** Provisional lodging susceptibility by crop (0..1). */
const LODGING_SUSCEPTIBILITY: Readonly<Record<string, number>> = {
  corn: 1,
  corn_early: 1,
  winter_wheat: 0.9,
  barley: 0.85,
  oats: 0.8,
  sorghum: 0.7,
  canola: 0.6,
  sunflower: 0.5,
  soybean: 0.35,
  dry_bean: 0.4,
};

/**
 * Lodging percentage from wind, rain and excess nitrogen at susceptible
 * stages. Reuses the shared lodging stress curve; provisional magnitudes.
 */
export function lodgingPercentFromWeather(input: {
  readonly windMs: number;
  readonly precipMm: number;
  readonly cropId?: string;
  readonly stage?: string;
  readonly nitrogenKgHa?: number;
  readonly nitrogenDemandKgHa?: number;
}): number {
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  if (!Number.isFinite(input.precipMm) || input.precipMm < 0) {
    throw new RangeError('precipitation must be finite and non-negative');
  }
  if (input.stage !== 'grain_fill' && input.stage !== 'mature') {
    return 0;
  }
  const susceptibility = LODGING_SUSCEPTIBILITY[input.cropId ?? ''] ?? 0.6;
  const demand = Math.max(1, input.nitrogenDemandKgHa ?? 150);
  const nitrogenRatio = Math.max(0, input.nitrogenKgHa ?? demand) / demand;
  const nitrogenPush = 1 + Math.max(0, nitrogenRatio - 1) * 0.3;
  const raw =
    (Math.max(0, input.windMs - 7) * 8 + input.precipMm * 0.8) *
    susceptibility *
    nitrogenPush;
  return Math.max(0, Math.min(100, raw));
}

/** Stage-weighted hail damage: young tissue can be killed, grain is knocked out. */
export function hailDamageFactor(input: {
  readonly intensity: number;
  readonly stage?: string;
}): number {
  if (!Number.isFinite(input.intensity) || input.intensity < 0) {
    throw new RangeError('hail intensity must be finite and non-negative');
  }
  const intensity = Math.max(0, Math.min(1, input.intensity));
  const stageWeight: Readonly<Record<string, number>> = {
    planted: 0.3,
    emergence: 0.85,
    vegetative: 0.7,
    flowering: 0.6,
    grain_fill: 0.45,
    mature: 0.25,
    failed: 0,
  };
  const weight = stageWeight[input.stage ?? 'vegetative'] ?? 0.5;
  return Math.max(0, 1 - intensity * weight);
}

/** Yield factor for a disease pressure with a published maximum loss. */
export function diseaseSeverityYieldFactor(
  pressure: number,
  maxYieldLossPct = 0.25,
): number {
  if (!Number.isFinite(pressure) || pressure < 0 || pressure > 1) {
    throw new RangeError('disease pressure must be between 0 and 1');
  }
  if (!Number.isFinite(maxYieldLossPct) || maxYieldLossPct < 0) {
    throw new RangeError('maximum yield loss must be finite and non-negative');
  }
  return Math.max(0, 1 - pressure * Math.min(1, maxYieldLossPct));
}

/** Central-80% band around a yield or cost estimate. */
export function centralBand(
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
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return {
    p10: Math.max(0, round(central * (1 - spread))),
    p50: round(central),
    p90: round(central * (1 + spread)),
  };
}

/**
 * bounded stand-establishment bonus legs (each +2.5%).
 * Mulch-before-cultivate and post-plant roll inside its window each earn one
 * leg; the bonus is consumed once (capped at +5%) so double-dipping is
 * impossible. Wrong order or out-of-window earns nothing.
 */
export const MULCH_BONUS_LEG = 0.025;
/** Shared roll bonus leg constant used across yield calculations. */
export const ROLL_BONUS_LEG = 0.025;
/** Shared max establishment bonus constant used across yield calculations. */
export const MAX_ESTABLISHMENT_BONUS = 0.05;

/** Establishment bonus pct. */
export function establishmentBonusPct(input: {
  readonly mulchBeforeTill: boolean;
  readonly rollInWindow: boolean;
  readonly priorBonusPct?: number;
}): number {
  const prior = Math.max(
    0,
    Math.min(MAX_ESTABLISHMENT_BONUS, input.priorBonusPct ?? 0),
  );
  let bonus = prior;
  if (input.mulchBeforeTill) bonus += MULCH_BONUS_LEG;
  if (input.rollInWindow) bonus += ROLL_BONUS_LEG;
  return Math.max(
    0,
    Math.min(MAX_ESTABLISHMENT_BONUS, Math.round(bonus * 10_000) / 10_000),
  );
}
