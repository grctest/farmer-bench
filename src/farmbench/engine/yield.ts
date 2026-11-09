/** Calculates crop yield potential and realized harvest output from crop conditions. */
export interface YieldPotentialInputs {
  readonly catalogMaxYield: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly seedQuality: number;
  readonly populationFactor: number;
}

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

/** Applies harvest efficiency and delay spoilage at harvest. */
export function harvestedYield(
  biological: number,
  harvestEfficiency: number,
  delaySpoilageFactor: number,
): number {
  return biological * harvestEfficiency * delaySpoilageFactor;
}

/** Returns a bounded water-stress factor for crop yield. */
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

/** Returns a bounded waterlogging-stress factor for crop yield. */
export function waterloggingStressFactor(waterFilledPoreSpace: number): number {
  if (
    !Number.isFinite(waterFilledPoreSpace) ||
    waterFilledPoreSpace < 0 ||
    waterFilledPoreSpace > 1
  ) {
    throw new RangeError('water-filled pore space must be between 0 and 1');
  }
  if (waterFilledPoreSpace <= 0.85) return 1;
  return Math.max(0, 1 - (waterFilledPoreSpace - 0.85) / 0.15);
}

/** Returns a bounded lodging-stress factor for crop yield. */
export function lodgingStressFactor(lodgingPct: number): number {
  if (!Number.isFinite(lodgingPct) || lodgingPct < 0 || lodgingPct > 100) {
    throw new RangeError('lodging percentage must be between 0 and 100');
  }
  return Math.max(0, 1 - lodgingPct / 100);
}

export const waterStress = waterStressFactor;
export const nitrogenStress = nitrogenStressFactor;
export const heatStress = heatStressFactor;
export const frostStress = frostStressFactor;
export const waterloggingStress = waterloggingStressFactor;
export const lodgingStress = lodgingStressFactor;

/** Inputs for the multi-year soil-memory yield factor. */
export interface SoilMemoryYieldInputs {
  readonly weedSeedbank?: number;
  readonly herbicideCarryover?: number;
  readonly phosphorusStratification?: number;
  readonly erosionLossKgHa?: number;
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
  const erosion = 1 - Math.min(0.15, (inputs.erosionLossKgHa ?? 0) / 20_000);
  return Math.max(0, Math.min(1, weed * carryover * phosphorus * erosion));
}
