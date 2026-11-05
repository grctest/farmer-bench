import { k2oKgHaToElementalKKgHa, p2o5KgHaToElementalPKgHa } from './soil.ts';

export type CropNutrient = 'nitrogen' | 'phosphorus' | 'potassium';

export interface BetaUptakeShape {
  readonly alpha: number;
  readonly beta: number;
}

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
  sorghum: SHARED_CORN_SHAPES,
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
};

export interface CropUptakeBaseline {
  readonly targetYield: number;
  readonly targetYieldUnit: string;
  readonly nitrogenKgHa: number;
  readonly phosphorusP2O5KgHa: number;
  readonly potassiumK2OKgHa: number;
  readonly includesBiologicalNitrogenFixation?: boolean;
  readonly returnsToOrganicPoolAtTermination?: boolean;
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
  },
  winter_wheat: {
    targetYield: 80,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 125,
    phosphorusP2O5KgHa: 49,
    potassiumK2OKgHa: 116,
  },
  oats: {
    targetYield: 100,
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
    targetYield: 120,
    targetYieldUnit: 'bu/ac',
    nitrogenKgHa: 145,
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
    targetYield: 2500,
    targetYieldUnit: 'lb/ac',
    nitrogenKgHa: 112,
    phosphorusP2O5KgHa: 42,
    potassiumK2OKgHa: 126,
  },
  dry_bean: {
    targetYield: 25,
    targetYieldUnit: 'cwt/ac',
    nitrogenKgHa: 126,
    phosphorusP2O5KgHa: 34,
    potassiumK2OKgHa: 98,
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
  },
  cover_mix: {
    targetYield: 2.5,
    targetYieldUnit: 'dry t/ac',
    nitrogenKgHa: 90,
    phosphorusP2O5KgHa: 30,
    potassiumK2OKgHa: 95,
    returnsToOrganicPoolAtTermination: true,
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

function betaContinuedFraction(a: number, b: number, x: number): number {
  const maxIterations = 200;
  const epsilon = 3e-14;
  const floor = 1e-300;
  const sum = a + b;
  const aPlusOne = a + 1;
  const aMinusOne = a - 1;
  let c = 1;
  let d = 1 - (sum * x) / aPlusOne;
  if (Math.abs(d) < floor) d = floor;
  d = 1 / d;
  let result = d;

  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    const even = 2 * iteration;
    let coefficient =
      (iteration * (b - iteration) * x) / ((aMinusOne + even) * (a + even));
    d = 1 + coefficient * d;
    if (Math.abs(d) < floor) d = floor;
    c = 1 + coefficient / c;
    if (Math.abs(c) < floor) c = floor;
    d = 1 / d;
    result *= d * c;

    coefficient =
      (-(a + iteration) * (sum + iteration) * x) /
      ((a + even) * (aPlusOne + even));
    d = 1 + coefficient * d;
    if (Math.abs(d) < floor) d = floor;
    c = 1 + coefficient / c;
    if (Math.abs(c) < floor) c = floor;
    d = 1 / d;
    const delta = d * c;
    result *= delta;
    if (Math.abs(delta - 1) < epsilon) return result;
  }

  throw new RangeError('beta uptake calculation did not converge');
}

function logGamma(value: number): number {
  const shifted = value - 1;
  let sum = 0.9999999999998099;
  for (const [index, coefficient] of LANCZOS_COEFFICIENTS.entries()) {
    sum += coefficient / (shifted + index + 1);
  }
  const t = shifted + LANCZOS_COEFFICIENTS.length - 0.5;
  return (
    0.5 * Math.log(2 * Math.PI) +
    (shifted + 0.5) * Math.log(t) -
    t +
    Math.log(sum)
  );
}
