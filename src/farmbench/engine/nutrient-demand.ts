/** Defines crop nutrient requirements and distributes demand across growth stages. */
import { poundsPerAcreToKilogramsPerHectare } from '../core/units.ts';
import { flowerBunchesToPounds, isFlowerCropId } from './flower-contract.ts';
import {
  k2oKgHaToElementalKKgHa,
  nutrientSufficiency,
  PH_OPTIMAL_BAND,
  p2o5KgHaToElementalPKgHa,
  phQualityFactor,
} from './soil.ts';

/** Named crop nutrient variant used across nutrient demand. */
export type CropNutrient = 'nitrogen' | 'phosphorus' | 'potassium';

/** Structured beta uptake shape exchanged between nutrient demand callers. */
export interface BetaUptakeShape {
  readonly alpha: number;
  readonly beta: number;
}

/** Structured crop uptake shapes exchanged between nutrient demand callers. */
export interface CropUptakeShapes {
  readonly nitrogen: BetaUptakeShape;
  readonly phosphorus: BetaUptakeShape;
  readonly potassium: BetaUptakeShape;
}

const SHARED_CORN_SHAPES: CropUptakeShapes = {
  nitrogen: { alpha: 3.5, beta: 2.5 },
  phosphorus: { alpha: 4, beta: 2 },
  potassium: { alpha: 3, beta: 4 },
};

/**
 * Sorghum uptake is broader and flatter than corn's: a wider beta spreads N
 * demand across grain fill instead of concentrating it at VT, matching the
 * crop's drought-tolerant, determinate response. Owner: nutrient-demand;
 * Sync: pairs with sorghum's 112 kg N/ha baseline (the 100 lb/ac catalog ref)
 * and the 110 bu/ac yield ceiling.
 */
const SORGHUM_UPTAKE_SHAPES: CropUptakeShapes = {
  nitrogen: { alpha: 4.2, beta: 3.0 },
  phosphorus: { alpha: 4.1, beta: 2.4 },
  potassium: { alpha: 3.2, beta: 3.8 },
};

const SHAPES: Readonly<Record<string, CropUptakeShapes>> = {
  corn: SHARED_CORN_SHAPES,
  corn_early: SHARED_CORN_SHAPES,
  soybean: {
    nitrogen: { alpha: 4, beta: 2.5 },
    phosphorus: { alpha: 4.2, beta: 2.1 },
    potassium: { alpha: 3.2, beta: 3.2 },
  },
  winter_wheat: {
    nitrogen: { alpha: 3.2, beta: 3.8 },
    phosphorus: { alpha: 3.8, beta: 2.2 },
    potassium: { alpha: 2.8, beta: 4.2 },
  },
  canola: {
    nitrogen: { alpha: 3, beta: 3.5 },
    phosphorus: { alpha: 3.8, beta: 2.5 },
    potassium: { alpha: 2.5, beta: 4 },
  },
  potato: {
    nitrogen: { alpha: 2.8, beta: 3.2 },
    phosphorus: { alpha: 3.5, beta: 2.5 },
    potassium: { alpha: 3, beta: 2.5 },
  },
  sugar_beet: {
    nitrogen: { alpha: 2.5, beta: 3.5 },
    phosphorus: { alpha: 3.2, beta: 2.8 },
    potassium: { alpha: 3, beta: 2.8 },
  },
  cover_mix: {
    nitrogen: { alpha: 2.2, beta: 3.5 },
    phosphorus: { alpha: 2.2, beta: 3.5 },
    potassium: { alpha: 2.2, beta: 3.5 },
  },
  barley: {
    nitrogen: { alpha: 3.2, beta: 3.8 },
    phosphorus: { alpha: 3.8, beta: 2.2 },
    potassium: { alpha: 2.8, beta: 4.2 },
  },
  oats: {
    nitrogen: { alpha: 3.1, beta: 3.7 },
    phosphorus: { alpha: 3.7, beta: 2.3 },
    potassium: { alpha: 2.7, beta: 4.1 },
  },
  sorghum: SORGHUM_UPTAKE_SHAPES,
  dry_bean: {
    nitrogen: { alpha: 3.8, beta: 2.6 },
    phosphorus: { alpha: 4.1, beta: 2.2 },
    potassium: { alpha: 3.2, beta: 3.2 },
  },
  sunflower: {
    nitrogen: { alpha: 3.2, beta: 3.2 },
    phosphorus: { alpha: 4, beta: 2.2 },
    potassium: { alpha: 2.8, beta: 3.8 },
  },
  pumpkin: {
    nitrogen: { alpha: 3, beta: 2.8 },
    phosphorus: { alpha: 3.6, beta: 2.4 },
    potassium: { alpha: 3.2, beta: 2.4 },
  },
  alfalfa: {
    nitrogen: { alpha: 2.2, beta: 3.5 },
    phosphorus: { alpha: 3, beta: 3 },
    potassium: { alpha: 2.5, beta: 3.5 },
  },
  // Provisional repeat-cut ornamental shapes (estimate/low). Purpose: a broad
  // beta spreads uptake across successive bloom cuts instead of a single grain
  // fill peak. Owner: nutrient-demand; Sync: keeps flower demand distinct from
  // the oilseed `sunflower` entry and matches the catalog's flowering water peak.
  cut_flowers: {
    nitrogen: { alpha: 2.8, beta: 3.2 },
    phosphorus: { alpha: 3.4, beta: 2.8 },
    potassium: { alpha: 2.6, beta: 3.6 },
  },
  sunflower_flowers: {
    nitrogen: { alpha: 3, beta: 3 },
    phosphorus: { alpha: 3.8, beta: 2.4 },
    potassium: { alpha: 2.8, beta: 3.4 },
  },
};

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Uptake shapes]]
/** Structured crop uptake baseline exchanged between nutrient demand callers. */
export interface CropUptakeBaseline {
  readonly targetYield: number;
  readonly targetYieldUnit: string;
  readonly nitrogenKgHa: number;
  readonly phosphorusP2O5KgHa: number;
  readonly potassiumK2OKgHa: number;
  readonly includesBiologicalNitrogenFixation?: boolean;
  readonly biologicalNitrogenFixationFraction?: number;
  readonly returnsToOrganicPoolAtTermination?: boolean;
}

/** Structured crop nutrient amounts exchanged between nutrient demand callers. */
export interface CropNutrientAmounts {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
}

interface NutrientRemovalBaseline {
  readonly yieldUnit: 'bu' | 'lb' | 'short ton' | 'bunch';
  readonly nitrogenLbPerUnit: number;
  readonly phosphorusP2O5LbPerUnit: number;
  readonly potassiumK2OLbPerUnit: number;
}

const UPTAKE_BASELINES: Readonly<Record<string, CropUptakeBaseline>> = {
  corn: {
    targetYield: 200,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 258,
    phosphorusP2O5KgHa: 112,
    potassiumK2OKgHa: 224,
  },
  corn_early: {
    targetYield: 200,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 258,
    phosphorusP2O5KgHa: 112,
    potassiumK2OKgHa: 224,
  },
  soybean: {
    targetYield: 60,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 252,
    phosphorusP2O5KgHa: 60,
    potassiumK2OKgHa: 168,
    includesBiologicalNitrogenFixation: true,
    biologicalNitrogenFixationFraction: 0.6,
  },
  winter_wheat: {
    targetYield: 80,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 125,
    phosphorusP2O5KgHa: 49,
    potassiumK2OKgHa: 116,
  },
  oats: {
    targetYield: 90,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 99,
    phosphorusP2O5KgHa: 43,
    potassiumK2OKgHa: 106,
  },
  barley: {
    targetYield: 90,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 111,
    phosphorusP2O5KgHa: 45,
    potassiumK2OKgHa: 101,
  },
  sorghum: {
    targetYield: 110,
    targetYieldUnit: 'bu/ac',
    // 100 lb/ac catalog reference ≈ 112 kg/ha; the baseline now matches the
    // published N recommendation instead of demanding 145 kg/ha above it.
    nitrogenKgHa: 112,
    phosphorusP2O5KgHa: 60,
    potassiumK2OKgHa: 132,
  },
  canola: {
    targetYield: 50,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 154,
    phosphorusP2O5KgHa: 56,
    potassiumK2OKgHa: 137,
  },
  sunflower: {
    // Baseline matches the crop catalog's 2,200 lb/ac yield ceiling so a
    // ceiling-potential stand has a 1.0 yield scale instead of 0.88.
    targetYield: 2200,
    targetYieldUnit: 'lb/ac',
    nitrogenKgHa: 112,
    phosphorusP2O5KgHa: 42,
    potassiumK2OKgHa: 126,
  },
  dry_bean: {
    targetYield: 25,
    targetYieldUnit: 'cwt/ac',
    // Gross uptake stays at the 126 kg/ha literature baseline; biological
    // fixation supplies the gap to the catalog's 40 lb/ac (~45 kg/ha) soil
    // fertilizer reference, so a 40 lb/ac plan meets sufficiency without
    // stressing the crop against nearly three times the advertised demand.
    nitrogenKgHa: 126,
    phosphorusP2O5KgHa: 34,
    potassiumK2OKgHa: 98,
    includesBiologicalNitrogenFixation: true,
    biologicalNitrogenFixationFraction: 0.64,
  },
  pumpkin: {
    targetYield: 25,
    targetYieldUnit: 't/ac',
    nitrogenKgHa: 196,
    phosphorusP2O5KgHa: 84,
    potassiumK2OKgHa: 336,
  },
  potato: {
    targetYield: 450,
    targetYieldUnit: 'cwt/ac',
    nitrogenKgHa: 252,
    phosphorusP2O5KgHa: 111,
    potassiumK2OKgHa: 393,
  },
  sugar_beet: {
    targetYield: 30,
    targetYieldUnit: 't/ac',
    nitrogenKgHa: 311,
    phosphorusP2O5KgHa: 135,
    potassiumK2OKgHa: 454,
  },
  alfalfa: {
    targetYield: 6,
    targetYieldUnit: 'dry t/ac',
    nitrogenKgHa: 370,
    phosphorusP2O5KgHa: 101,
    potassiumK2OKgHa: 403,
    includesBiologicalNitrogenFixation: true,
    biologicalNitrogenFixationFraction: 1,
  },
  cover_mix: {
    targetYield: 2.5,
    targetYieldUnit: 'dry t/ac',
    nitrogenKgHa: 90,
    phosphorusP2O5KgHa: 30,
    potassiumK2OKgHa: 95,
    returnsToOrganicPoolAtTermination: true,
    // Crimson-clover share of the 70/16/7 blend. Source-provisional
    // estimate/low from the cover_mix catalog seeding and nitrogen blocks;
    // a nitrogen application suppresses this fraction through
    // `cropNitrogenFixationFraction`.
    includesBiologicalNitrogenFixation: true,
    biologicalNitrogenFixationFraction: 0.3,
  },
  // Provisional ornamental baselines (estimate/low): tie gross uptake to the
  // catalog N references (130/95 lb N/ac) at the published bunch ceilings so
  // yield scaling and net removal share one basis (12,000/5,400 bunch/ac);
  // P2O5 60/45 and K2O 120/75 lb/ac mirror the removal rows.
  cut_flowers: {
    targetYield: 12_000,
    targetYieldUnit: 'bunch/ac',
    nitrogenKgHa: poundsPerAcreToKilogramsPerHectare(130),
    phosphorusP2O5KgHa: poundsPerAcreToKilogramsPerHectare(60),
    potassiumK2OKgHa: poundsPerAcreToKilogramsPerHectare(120),
  },
  sunflower_flowers: {
    targetYield: 5_400,
    targetYieldUnit: 'bunch/ac',
    nitrogenKgHa: poundsPerAcreToKilogramsPerHectare(95),
    phosphorusP2O5KgHa: poundsPerAcreToKilogramsPerHectare(45),
    potassiumK2OKgHa: poundsPerAcreToKilogramsPerHectare(75),
  },
};

const NUTRIENT_REMOVALS: Readonly<Record<string, NutrientRemovalBaseline>> = {
  corn: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.9,
    phosphorusP2O5LbPerUnit: 0.4,
    potassiumK2OLbPerUnit: 0.3,
  },
  corn_early: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.9,
    phosphorusP2O5LbPerUnit: 0.4,
    potassiumK2OLbPerUnit: 0.3,
  },
  soybean: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.5,
    phosphorusP2O5LbPerUnit: 0.8,
    potassiumK2OLbPerUnit: 1.3,
  },
  winter_wheat: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 1,
    phosphorusP2O5LbPerUnit: 0.5,
    potassiumK2OLbPerUnit: 0.35,
  },
  oats: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.7,
    phosphorusP2O5LbPerUnit: 0.35,
    potassiumK2OLbPerUnit: 0.3,
  },
  barley: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.8,
    phosphorusP2O5LbPerUnit: 0.4,
    potassiumK2OLbPerUnit: 0.3,
  },
  sorghum: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 0.8,
    phosphorusP2O5LbPerUnit: 0.45,
    potassiumK2OLbPerUnit: 0.3,
  },
  canola: {
    yieldUnit: 'bu',
    nitrogenLbPerUnit: 1.6,
    phosphorusP2O5LbPerUnit: 0.7,
    potassiumK2OLbPerUnit: 0.5,
  },
  sunflower: {
    yieldUnit: 'lb',
    nitrogenLbPerUnit: 0.03,
    phosphorusP2O5LbPerUnit: 0.015,
    potassiumK2OLbPerUnit: 0.02,
  },
  dry_bean: {
    yieldUnit: 'lb',
    nitrogenLbPerUnit: 0.04,
    phosphorusP2O5LbPerUnit: 0.01,
    potassiumK2OLbPerUnit: 0.02,
  },
  pumpkin: {
    yieldUnit: 'lb',
    nitrogenLbPerUnit: 0.004,
    phosphorusP2O5LbPerUnit: 0.0015,
    potassiumK2OLbPerUnit: 0.003,
  },
  potato: {
    yieldUnit: 'short ton',
    nitrogenLbPerUnit: 4,
    phosphorusP2O5LbPerUnit: 1.5,
    potassiumK2OLbPerUnit: 5,
  },
  sugar_beet: {
    yieldUnit: 'short ton',
    nitrogenLbPerUnit: 3.5,
    phosphorusP2O5LbPerUnit: 1.2,
    potassiumK2OLbPerUnit: 3,
  },
  alfalfa: {
    yieldUnit: 'short ton',
    nitrogenLbPerUnit: 40,
    phosphorusP2O5LbPerUnit: 12,
    potassiumK2OLbPerUnit: 45,
  },
  // Provisional per-bunch net exports (estimate/low): settlement must remove
  // nutrients in bunch units, never treating a bunch as a bushel or a ton. N is
  // the catalog reference divided by the bunch ceiling; P/K follow the paired
  // uptake baselines above (60/120 and 45/75 lb/ac at ceiling yield).
  cut_flowers: {
    yieldUnit: 'bunch',
    nitrogenLbPerUnit: 130 / 12_000,
    phosphorusP2O5LbPerUnit: 60 / 12_000,
    potassiumK2OLbPerUnit: 120 / 12_000,
  },
  sunflower_flowers: {
    yieldUnit: 'bunch',
    nitrogenLbPerUnit: 95 / 5_400,
    phosphorusP2O5LbPerUnit: 45 / 5_400,
    potassiumK2OLbPerUnit: 75 / 5_400,
  },
};

const LANCZOS_COEFFICIENTS = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
  12.507343278686905, -0.13857109526572012, 9.984369578019572e-6,
  1.5056327351493116e-7,
];

/** Returns the user-supplied provisional uptake shape, or null if unavailable. */
export function cropUptakeShapes(cropId: string): CropUptakeShapes | null {
  return SHAPES[cropId] ?? null;
}

/** Returns the user-supplied provisional gross uptake baseline, or null if absent. */
export function cropUptakeBaseline(cropId: string): CropUptakeBaseline | null {
  return UPTAKE_BASELINES[cropId] ?? null;
}

/** Converts gross uptake baseline to elemental N/P/K and applies a yield scale. */
export function cropPotentialNutrientUptakeKgHa(
  cropId: string,
  nutrient: CropNutrient,
  yieldScale = 1,
): number | null {
  if (!Number.isFinite(yieldScale) || yieldScale < 0) {
    throw new RangeError(
      'crop nutrient yield scale must be finite and non-negative',
    );
  }
  const baseline = cropUptakeBaseline(cropId);
  if (baseline === null) return null;
  const total =
    nutrient === 'nitrogen'
      ? baseline.nitrogenKgHa
      : nutrient === 'phosphorus'
        ? p2o5KgHaToElementalPKgHa(baseline.phosphorusP2O5KgHa)
        : k2oKgHaToElementalKKgHa(baseline.potassiumK2OKgHa);
  return total * yieldScale;
}

/** Scales crop uptake to its yield potential, including perennial annualization. */
export function cropNutrientYieldScale(input: {
  readonly cropId: string;
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
  /** Stand thermal fraction used for biomass-only cover crops (null yield). */
  readonly biomassFraction?: number;
}): number {
  if (
    !Number.isFinite(input.yieldPotentialPerAcre) ||
    input.yieldPotentialPerAcre < 0
  ) {
    throw new RangeError('crop nutrient yield potential is invalid');
  }
  const baseline = cropUptakeBaseline(input.cropId);
  if (baseline === null) {
    throw new TypeError(`crop ${input.cropId} has no nutrient uptake baseline`);
  }
  // A null-yield cover crop has no harvestable yield to scale by; its uptake
  // runs on realized biomass (thermal fraction) instead. This keeps the
  // 2.5 dry t/ac baseline live without inventing a sale price or yield.
  if (
    input.yieldPotentialPerAcre === 0 &&
    baseline.returnsToOrganicPoolAtTermination === true
  ) {
    const fraction = input.biomassFraction ?? 0;
    if (!Number.isFinite(fraction) || fraction < 0) {
      throw new RangeError('cover biomass fraction must be non-negative');
    }
    return Math.min(1, fraction);
  }
  const targetUnit = baseline.targetYieldUnit.replace(/\/ac$/, '');
  const targetInYieldUnits = convertYieldUnits(
    baseline.targetYield,
    targetUnit,
    input.yieldUnit,
    input.cropId,
  );
  return input.yieldPotentialPerAcre / targetInYieldUnits;
}

/** Converts plan removal rates to elemental N/P/K kg/ha at harvested yield. */
export function cropNutrientRemovalKgHa(input: {
  readonly cropId: string;
  readonly harvestedYieldPerAcre: number;
  readonly yieldUnit: string;
}): CropNutrientAmounts | null {
  if (
    !Number.isFinite(input.harvestedYieldPerAcre) ||
    input.harvestedYieldPerAcre < 0
  ) {
    throw new RangeError(
      'harvested crop yield must be finite and non-negative',
    );
  }
  const removal = NUTRIENT_REMOVALS[input.cropId];
  if (removal === undefined) {
    return cropUptakeBaseline(input.cropId)?.returnsToOrganicPoolAtTermination
      ? { nitrogenKgHa: 0, phosphorusKgHa: 0, potassiumKgHa: 0 }
      : null;
  }
  const yieldInRemovalUnits = convertYieldUnits(
    input.harvestedYieldPerAcre,
    input.yieldUnit,
    removal.yieldUnit,
    input.cropId,
  );
  const poundsPerAcre = yieldInRemovalUnits * removal.nitrogenLbPerUnit;
  const phosphorusPoundsPerAcre =
    yieldInRemovalUnits * removal.phosphorusP2O5LbPerUnit;
  const potassiumPoundsPerAcre =
    yieldInRemovalUnits * removal.potassiumK2OLbPerUnit;
  return {
    nitrogenKgHa: poundsPerAcreToKilogramsPerHectare(poundsPerAcre),
    phosphorusKgHa: p2o5KgHaToElementalPKgHa(
      poundsPerAcreToKilogramsPerHectare(phosphorusPoundsPerAcre),
    ),
    potassiumKgHa: k2oKgHaToElementalKKgHa(
      poundsPerAcreToKilogramsPerHectare(potassiumPoundsPerAcre),
    ),
  };
}

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
/** Returns the fraction of N demand supplied by fixation, suppressed by soil N. */
export function cropNitrogenFixationFraction(
  cropId: string,
  soilNitrogenKgHa?: number,
): number {
  const baseline = cropUptakeBaseline(cropId);
  if (baseline === null) {
    throw new TypeError(`crop ${cropId} has no nutrient uptake baseline`);
  }
  const fraction = baseline.biologicalNitrogenFixationFraction ?? 0;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
    throw new RangeError(
      `crop ${cropId} has an invalid nitrogen fixation rate`,
    );
  }
  // Legumes fix less when plant-available N is already abundant. State-derived
  // from soil N, so an applied-N record suppresses the credit without a caller
  // label and without ever pushing fixation below zero.
  if (
    baseline.returnsToOrganicPoolAtTermination === true &&
    baseline.includesBiologicalNitrogenFixation === true &&
    soilNitrogenKgHa !== undefined
  ) {
    if (!Number.isFinite(soilNitrogenKgHa) || soilNitrogenKgHa < 0) {
      throw new RangeError('soil nitrogen for fixation must be non-negative');
    }
    const suppression = Math.max(0, Math.min(1, (soilNitrogenKgHa - 60) / 120));
    return fraction * (1 - suppression);
  }
  return fraction;
}

/**
 * Converts a yield quantity into the units expected by the nutrient model.
 * Bunch counts convert through the crop's catalog net weight, never the
 * weight/bushel table (a bunch is not a bushel or a ton).
 */
function convertYieldUnits(
  value: number,
  fromUnit: string,
  toUnit: string,
  cropId?: string,
): number {
  if (fromUnit === toUnit || (isTonUnit(fromUnit) && isTonUnit(toUnit))) {
    return value;
  }
  const sourceIsBunch = fromUnit === 'bunch' || fromUnit === 'bunch/ac';
  const targetIsBunch = toUnit === 'bunch' || toUnit === 'bunch/ac';
  if (sourceIsBunch || targetIsBunch) {
    if (sourceIsBunch && targetIsBunch) return value;
    const sourceIsLb = fromUnit === 'lb' || fromUnit === 'lb/ac';
    const targetIsLb = toUnit === 'lb' || toUnit === 'lb/ac';
    if (!sourceIsLb && !targetIsLb) {
      throw new TypeError(
        `cannot convert crop yield from ${fromUnit} to ${toUnit}`,
      );
    }
    const netWeightLbPerBunch =
      cropId !== undefined && isFlowerCropId(cropId)
        ? flowerBunchesToPounds(cropId, 1)
        : undefined;
    if (netWeightLbPerBunch === undefined || netWeightLbPerBunch <= 0) {
      throw new TypeError(
        `cannot convert crop yield from ${fromUnit} to ${toUnit} without a flower net-weight contract`,
      );
    }
    return sourceIsBunch
      ? value * netWeightLbPerBunch
      : value / netWeightLbPerBunch;
  }
  const poundsPerUnit: Readonly<Record<string, number>> = {
    lb: 1,
    cwt: 100,
    t: 2000,
    'dry t': 2000,
    'short ton': 2000,
  };
  const sourceWeight = poundsPerUnit[fromUnit];
  const targetWeight = poundsPerUnit[toUnit];
  if (sourceWeight === undefined || targetWeight === undefined) {
    throw new TypeError(
      `cannot convert crop yield from ${fromUnit} to ${toUnit}`,
    );
  }
  return (value * sourceWeight) / targetWeight;
}

/** Checks whether the supplied unit represents a ton-based quantity. */
function isTonUnit(unit: string): boolean {
  return unit === 't' || unit === 'dry t' || unit === 'short ton';
}

/** Computes the cumulative fraction of nutrient uptake by relative thermal time. */
export function cumulativeBetaUptake(
  relativeThermalTime: number,
  shape: BetaUptakeShape,
): number {
  validateShape(shape);
  if (
    !Number.isFinite(relativeThermalTime) ||
    relativeThermalTime < 0 ||
    relativeThermalTime > 1
  ) {
    throw new RangeError('relative thermal time must be between 0 and 1');
  }
  if (relativeThermalTime === 0) return 0;
  if (relativeThermalTime === 1) return 1;

  const { alpha, beta } = shape;
  const logFront =
    logGamma(alpha + beta) -
    logGamma(alpha) -
    logGamma(beta) +
    alpha * Math.log(relativeThermalTime) +
    beta * Math.log1p(-relativeThermalTime);
  const front = Math.exp(logFront);
  const result =
    relativeThermalTime < (alpha + 1) / (alpha + beta + 2)
      ? (front * betaContinuedFraction(alpha, beta, relativeThermalTime)) /
        alpha
      : 1 -
        (front * betaContinuedFraction(beta, alpha, 1 - relativeThermalTime)) /
          beta;
  return Math.max(0, Math.min(1, result));
}

/** Returns potential uptake over a GDD interval using the normalized beta CDF. */
export function nutrientDemandForGddInterval(
  totalUptakeKgHa: number,
  startGdd: number,
  endGdd: number,
  maturityTargetGdd: number,
  shape: BetaUptakeShape,
): number {
  if (!Number.isFinite(totalUptakeKgHa) || totalUptakeKgHa < 0) {
    throw new RangeError(
      'total nutrient uptake must be finite and non-negative',
    );
  }
  if (
    !Number.isFinite(startGdd) ||
    !Number.isFinite(endGdd) ||
    startGdd < 0 ||
    endGdd < startGdd
  ) {
    throw new RangeError('nutrient demand GDD interval is invalid');
  }
  if (!Number.isFinite(maturityTargetGdd) || maturityTargetGdd <= 0) {
    throw new RangeError('maturity GDD target must be finite and positive');
  }
  const start = Math.min(1, startGdd / maturityTargetGdd);
  const end = Math.min(1, endGdd / maturityTargetGdd);
  return (
    totalUptakeKgHa *
    (cumulativeBetaUptake(end, shape) - cumulativeBetaUptake(start, shape))
  );
}

/** Returns the relative thermal time of peak daily uptake. */
export function betaUptakePeak(shape: BetaUptakeShape): number {
  validateShape(shape);
  return (shape.alpha - 1) / (shape.alpha + shape.beta - 2);
}

/** Structured per-nutrient sufficiency row for a read tool or observation. */
export interface NutrientSufficiencyRow {
  readonly nutrient: CropNutrient;
  readonly uptakeFraction: number;
  readonly potentialUptakeKgHa: number;
  readonly actualUptakeKgHa: number;
  readonly betaPeakRelativeThermalTime: number;
}

/** Structured crop nutrient sufficiency profile. */
export interface NutrientSufficiencyProfile {
  readonly cropId: string;
  readonly relativeThermalTime: number;
  readonly rows: readonly NutrientSufficiencyRow[];
  readonly limitingNutrient: CropNutrient;
  readonly nutrientQuality: number;
  readonly phQuality: number;
}

/**
 * Engine word for a nutrient sufficiency read: the minimum of nutrient and pH
 * quality, with pH named as the limiter when it is the lower one. Shared by
 * the field status tool and the field observation so both say the same thing.
 */
export function nutrientSufficiencyBand(
  nutrientQuality: number,
  phQuality: number,
  soilPh?: number,
): string {
  const quality = Math.min(nutrientQuality, phQuality);
  const phOutOfBand =
    soilPh === undefined
      ? false
      : soilPh < PH_OPTIMAL_BAND.min || soilPh > PH_OPTIMAL_BAND.max;
  // pH is the binding channel whenever it drags quality below the nutrient
  // channel, even when phQualityFactor's 0.7 floor keeps `quality` above the
  // 0.6 deficiency cut (F05).
  if (phQuality < nutrientQuality && (quality < 0.6 || phOutOfBand)) {
    return 'pH limited';
  }
  if (quality < 0.6) return 'deficient';
  if (quality > 1) return 'excessive';
  return 'adequate';
}

/**
 * Single read-model for the sufficiency/uptake lens: per-nutrient uptake
 * fractions, the Liebig-limiting nutrient, beta-peak timing and pH quality.
 * Built from helpers so a read tool can expose the state the agent must act on.
 */
export function nutrientUptakeProfile(input: {
  readonly cropId: string;
  readonly actualUptakeKgHa: Readonly<Record<CropNutrient, number>>;
  readonly yieldScale?: number;
  readonly gddAccrued: number;
  readonly gddTarget: number;
  readonly soilPh: number;
}): NutrientSufficiencyProfile | null {
  const shapes = cropUptakeShapes(input.cropId);
  if (shapes === null || input.gddTarget <= 0) return null;
  const nutrients: readonly CropNutrient[] = [
    'nitrogen',
    'phosphorus',
    'potassium',
  ];
  const rows: NutrientSufficiencyRow[] = [];
  let limitingNutrient: CropNutrient = 'nitrogen';
  let lowestFraction = Number.POSITIVE_INFINITY;
  for (const nutrient of nutrients) {
    const potential =
      cropPotentialNutrientUptakeKgHa(
        input.cropId,
        nutrient,
        input.yieldScale ?? 1,
      ) ?? 0;
    const actual = Math.max(0, input.actualUptakeKgHa[nutrient] ?? 0);
    const uptakeFraction = nutrientSufficiency(actual, potential);
    if (uptakeFraction < lowestFraction) {
      lowestFraction = uptakeFraction;
      limitingNutrient = nutrient;
    }
    rows.push({
      nutrient,
      uptakeFraction,
      potentialUptakeKgHa: potential,
      actualUptakeKgHa: actual,
      betaPeakRelativeThermalTime: betaUptakePeak(shapes[nutrient]),
    });
  }
  return {
    cropId: input.cropId,
    relativeThermalTime: Math.max(
      0,
      Math.min(1, input.gddAccrued / input.gddTarget),
    ),
    rows,
    limitingNutrient,
    nutrientQuality: lowestFraction,
    phQuality: phQualityFactor(input.soilPh),
  };
}

/**
 * Pre-plant sufficiency lens (F07): without a standing crop `nutrientUptake`
 * has no actual uptake, so compare the soil pools against the crop's
 * full-season potential demand and the pH quality. Returns null when the crop
 * has no demand profile.
 */
export function prePlantNutrientSufficiency(input: {
  readonly cropId: string;
  readonly soilNitrogenKgHa: number;
  readonly soilPhosphorusKgHa: number;
  readonly soilPotassiumKgHa: number;
  readonly soilPh: number;
}): NutrientSufficiencyProfile | null {
  const shapes = cropUptakeShapes(input.cropId);
  if (shapes === null) return null;
  const pools: Readonly<Record<CropNutrient, number>> = {
    nitrogen: input.soilNitrogenKgHa,
    phosphorus: input.soilPhosphorusKgHa,
    potassium: input.soilPotassiumKgHa,
  };
  const nutrients: readonly CropNutrient[] = [
    'nitrogen',
    'phosphorus',
    'potassium',
  ];
  const rows: NutrientSufficiencyRow[] = [];
  let limitingNutrient: CropNutrient = 'nitrogen';
  let lowestFraction = Number.POSITIVE_INFINITY;
  for (const nutrient of nutrients) {
    const potential =
      cropPotentialNutrientUptakeKgHa(input.cropId, nutrient) ?? 0;
    const actual = Math.max(0, Math.min(potential, pools[nutrient]));
    const uptakeFraction = nutrientSufficiency(actual, potential);
    if (uptakeFraction < lowestFraction) {
      lowestFraction = uptakeFraction;
      limitingNutrient = nutrient;
    }
    rows.push({
      nutrient,
      uptakeFraction,
      potentialUptakeKgHa: potential,
      actualUptakeKgHa: actual,
      betaPeakRelativeThermalTime: betaUptakePeak(shapes[nutrient]),
    });
  }
  return {
    cropId: input.cropId,
    relativeThermalTime: 0,
    rows,
    limitingNutrient,
    nutrientQuality: lowestFraction,
    phQuality: phQualityFactor(input.soilPh),
  };
}

/** Validates the dimensions and values of the distribution parameters. */
function validateShape(shape: BetaUptakeShape): void {
  if (
    !Number.isFinite(shape.alpha) ||
    shape.alpha <= 1 ||
    !Number.isFinite(shape.beta) ||
    shape.beta <= 1
  ) {
    throw new RangeError(
      'beta uptake parameters must be finite and greater than 1',
    );
  }
}

/** Evaluates the continued fraction used to compute the incomplete beta function. */
function betaContinuedFraction(a: number, b: number, x: number): number {
  // Lentz's modified algorithm (Numerical Recipes `betacf`): the numerator
  // and denominator convergents below track that reference implementation,
  // so the single-letter paper names are kept but scoped to this function.
  const maxIterations = 200;
  const epsilon = 3e-14;
  const tinyValueGuard = 1e-300;
  const sum = a + b;
  const aPlusOne = a + 1;
  const aMinusOne = a - 1;
  let lentzNumerator = 1;
  let lentzDenominator = 1 - (sum * x) / aPlusOne;
  if (Math.abs(lentzDenominator) < tinyValueGuard)
    lentzDenominator = tinyValueGuard;
  lentzDenominator = 1 / lentzDenominator;
  let continuedFractionValue = lentzDenominator;

  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    const even = 2 * iteration;
    let coefficient =
      (iteration * (b - iteration) * x) / ((aMinusOne + even) * (a + even));
    lentzDenominator = 1 + coefficient * lentzDenominator;
    if (Math.abs(lentzDenominator) < tinyValueGuard)
      lentzDenominator = tinyValueGuard;
    lentzNumerator = 1 + coefficient / lentzNumerator;
    if (Math.abs(lentzNumerator) < tinyValueGuard)
      lentzNumerator = tinyValueGuard;
    lentzDenominator = 1 / lentzDenominator;
    continuedFractionValue *= lentzDenominator * lentzNumerator;

    coefficient =
      (-(a + iteration) * (sum + iteration) * x) /
      ((a + even) * (aPlusOne + even));
    lentzDenominator = 1 + coefficient * lentzDenominator;
    if (Math.abs(lentzDenominator) < tinyValueGuard)
      lentzDenominator = tinyValueGuard;
    lentzNumerator = 1 + coefficient / lentzNumerator;
    if (Math.abs(lentzNumerator) < tinyValueGuard)
      lentzNumerator = tinyValueGuard;
    lentzDenominator = 1 / lentzDenominator;
    const delta = lentzDenominator * lentzNumerator;
    continuedFractionValue *= delta;
    if (Math.abs(delta - 1) < epsilon) return continuedFractionValue;
  }

  throw new RangeError('beta uptake calculation did not converge');
}

/** Approximates the log-gamma function for probability calculations. */
function logGamma(value: number): number {
  const shifted = value - 1;
  let sum = 0.9999999999998099;
  for (const [index, coefficient] of LANCZOS_COEFFICIENTS.entries()) {
    sum += coefficient / (shifted + index + 1);
  }
  const lanczosArgument = shifted + LANCZOS_COEFFICIENTS.length - 0.5;
  return (
    0.5 * Math.log(2 * Math.PI) +
    (shifted + 0.5) * Math.log(lanczosArgument) -
    lanczosArgument +
    Math.log(sum)
  );
}
