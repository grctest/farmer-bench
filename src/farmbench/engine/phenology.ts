import { PHASES, type Phase } from './clock.ts';

export type CropStage =
  | 'planted'
  | 'emergence'
  | 'vegetative'
  | 'flowering'
  | 'grain_fill'
  | 'mature';

export interface CropStandValuation {
  readonly kind: 'annual' | 'perennial';
  readonly referencePriceCentsPerUnit: number;
  readonly harvestCostCentsPerUnit: number;
  readonly expectedCutsPerYear: number;
  readonly standLifeYears: number;
  readonly establishmentCostCentsPerAcre: number;
}

export interface CropStand {
  readonly cropId: string;
  readonly baseTempC: number;
  readonly gddTarget: number;
  readonly plantingDay: number;
  readonly plantingYear: number;
  readonly stage: CropStage;
  readonly gddAccrued: number;
  readonly dailyQuality: number;
  readonly cumulativeQuality: number;
  readonly qualityAccumulator: DailyQualityAccumulator | null;
  readonly qualityHistory: readonly DailyQualityRecord[];
  readonly populationFactor: number;
  readonly seedQuality: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly sensitivities: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
  readonly valuation?: CropStandValuation;
}

export interface DailyQualityAccumulator {
  readonly day: number;
  readonly yearIndex: number;
  readonly tickCount: number;
  readonly thermalGddWeight: number;
  readonly waterQualitySum: number;
  readonly nutrientQualitySum: number;
  readonly thermalQualityWeightedSum: number;
  readonly pestQualitySum: number;
  readonly physicalQualitySum: number;
  readonly managementQualitySum: number;
}

export interface DailyQualityRecord {
  readonly day: number;
  readonly yearIndex: number;
  readonly tickCount: number;
  readonly waterQuality: number;
  readonly nutrientQuality: number;
  readonly thermalQuality: number;
  readonly pestQuality: number;
  readonly physicalQuality: number;
  readonly managementQuality: number;
  readonly dailyQuality: number;
}

export interface CropStandInput {
  readonly cropId: string;
  readonly baseTempC: number;
  readonly gddTarget: number;
  readonly plantingDay: number;
  readonly plantingYear: number;
  readonly populationFactor: number;
  readonly seedQuality: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
  readonly valuation?: CropStandValuation;
}

export interface DailyQualityInputs {
  readonly waterQuality: number;
  readonly nutrientQuality: number;
  readonly thermalQuality: number;
  readonly pestQuality: number;
  readonly physicalQuality: number;
  readonly managementQuality: number;
  readonly sensitivities: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
}

/** Creates a crop stand with explicit provisional yield factors and empty daily history. */
export function createCropStand(input: CropStandInput): CropStand {
  if (!Number.isFinite(input.baseTempC)) {
    throw new RangeError('crop base temperature must be finite');
  }
  if (!Number.isFinite(input.gddTarget) || input.gddTarget <= 0) {
    throw new RangeError('crop GDD target must be finite and positive');
  }
  if (
    !Number.isSafeInteger(input.plantingDay) ||
    input.plantingDay < 1 ||
    input.plantingDay > 365 ||
    !Number.isSafeInteger(input.plantingYear) ||
    input.plantingYear < 0
  ) {
    throw new RangeError('crop planting date is invalid');
  }
  return {
    ...input,
    stage: 'planted',
    gddAccrued: 0,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
  };
}

/** Accumulates GDD for one day using the crop base temperature. */
export function gddForDay(
  baseTempC: number,
  tMinC: number,
  tMaxC: number,
): number {
  if (
    !Number.isFinite(baseTempC) ||
    !Number.isFinite(tMinC) ||
    !Number.isFinite(tMaxC) ||
    tMinC > tMaxC
  ) {
    throw new RangeError('GDD temperatures must be finite and ordered');
  }
  const mean = (tMinC + tMaxC) / 2;
  return Math.max(0, mean - baseTempC);
}

/** Returns the phenological stage for accumulated GDD. */
export function stageForGdd(gdd: number, target: number): CropStage {
  if (!Number.isFinite(gdd) || gdd < 0) {
    throw new RangeError('accumulated GDD must be finite and non-negative');
  }
  if (!Number.isFinite(target) || target <= 0) {
    throw new RangeError('crop GDD target must be finite and positive');
  }
  const fraction = gdd / target;
  if (fraction <= 0) return 'planted';
  if (fraction < 0.15) return 'emergence';
  if (fraction < 0.5) return 'vegetative';
  if (fraction < 0.7) return 'flowering';
  if (fraction < 0.95) return 'grain_fill';
  return 'mature';
}

/** Advances a crop stand by one day and returns the updated stand. */
export function advanceStandDay(
  stand: CropStand,
  tMinC: number,
  tMaxC: number,
  quality: DailyQualityInputs,
): CropStand {
  const gdd = gddForDay(stand.baseTempC, tMinC, tMaxC);
  const gddAccrued = stand.gddAccrued + gdd;
  const stage = stageForGdd(gddAccrued, stand.gddTarget);
  const dailyQuality = dailyQualityProduct(quality);
  return {
    ...stand,
    gddAccrued,
    stage,
    dailyQuality,
    cumulativeQuality: stand.cumulativeQuality * dailyQuality,
  };
}

/** Adds one phase's quality sample and closes its daily integral at Night. */
export function advanceCropStandTick(
  stand: CropStand,
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: Phase;
    readonly gdd: number;
    readonly quality: DailyQualityInputs;
  },
): CropStand {
  if (
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.day > 365 ||
    !Number.isSafeInteger(input.yearIndex) ||
    input.yearIndex < 0 ||
    !PHASES.includes(input.phase)
  ) {
    throw new RangeError('crop tick clock is invalid');
  }
  if (!Number.isFinite(input.gdd) || input.gdd < 0) {
    throw new RangeError('crop tick GDD must be non-negative');
  }
  const prior = stand.qualityAccumulator;
  if (
    prior !== null &&
    (prior.day !== input.day || prior.yearIndex !== input.yearIndex)
  ) {
    throw new TypeError('crop quality day was not closed at the Night tick');
  }
  const accumulator = addQualitySample(
    prior ?? emptyAccumulator(input.day, input.yearIndex),
    input.quality,
    input.gdd,
  );
  const gddAccrued = stand.gddAccrued + input.gdd;
  const updated: CropStand = {
    ...stand,
    gddAccrued,
    stage: stageForGdd(gddAccrued, stand.gddTarget),
    qualityAccumulator: accumulator,
  };
  if (input.phase !== 'night') {
    return updated;
  }

  const categories = meanDailyQuality(accumulator);
  const dailyQuality = dailyQualityProduct({
    ...categories,
    sensitivities: stand.sensitivities,
  });
  const record: DailyQualityRecord = {
    day: input.day,
    yearIndex: input.yearIndex,
    tickCount: accumulator.tickCount,
    ...categories,
    dailyQuality,
  };
  return {
    ...updated,
    dailyQuality,
    cumulativeQuality: stand.cumulativeQuality * dailyQuality,
    qualityAccumulator: null,
    qualityHistory: [...stand.qualityHistory, record],
  };
}

/** Computes the daily quality product from six category qualities. */
export function dailyQualityProduct(inputs: DailyQualityInputs): number {
  const values = [
    inputs.waterQuality,
    inputs.nutrientQuality,
    inputs.thermalQuality,
    inputs.pestQuality,
    inputs.physicalQuality,
    inputs.managementQuality,
  ];
  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
  ) {
    throw new RangeError('crop quality values must be between 0 and 1');
  }
  if (
    inputs.sensitivities.some(
      (sensitivity) => !Number.isFinite(sensitivity) || sensitivity < 0,
    )
  ) {
    throw new RangeError('crop sensitivities must be finite and non-negative');
  }
  const sensitivityTotal = inputs.sensitivities.reduce(
    (sum, sensitivity) => sum + sensitivity,
    0,
  );
  if (Math.abs(sensitivityTotal - 1) > 1e-9) {
    throw new RangeError('crop sensitivities must sum to 1');
  }
  let product = 1;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    const sensitivity = inputs.sensitivities[i];
    if (value === undefined || sensitivity === undefined) {
      throw new TypeError('crop quality categories are incomplete');
    }
    product *= value ** sensitivity;
  }
  return product;
}

function emptyAccumulator(
  day: number,
  yearIndex: number,
): DailyQualityAccumulator {
  return {
    day,
    yearIndex,
    tickCount: 0,
    thermalGddWeight: 0,
    waterQualitySum: 0,
    nutrientQualitySum: 0,
    thermalQualityWeightedSum: 0,
    pestQualitySum: 0,
    physicalQualitySum: 0,
    managementQualitySum: 0,
  };
}

function addQualitySample(
  accumulator: DailyQualityAccumulator,
  quality: DailyQualityInputs,
  gdd: number,
): DailyQualityAccumulator {
  const values = [
    quality.waterQuality,
    quality.nutrientQuality,
    quality.thermalQuality,
    quality.pestQuality,
    quality.physicalQuality,
    quality.managementQuality,
  ];
  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
  ) {
    throw new RangeError('crop quality samples must be between 0 and 1');
  }
  return {
    ...accumulator,
    tickCount: accumulator.tickCount + 1,
    thermalGddWeight: accumulator.thermalGddWeight + gdd,
    waterQualitySum: accumulator.waterQualitySum + quality.waterQuality,
    nutrientQualitySum:
      accumulator.nutrientQualitySum + quality.nutrientQuality,
    thermalQualityWeightedSum:
      accumulator.thermalQualityWeightedSum + quality.thermalQuality * gdd,
    pestQualitySum: accumulator.pestQualitySum + quality.pestQuality,
    physicalQualitySum:
      accumulator.physicalQualitySum + quality.physicalQuality,
    managementQualitySum:
      accumulator.managementQualitySum + quality.managementQuality,
  };
}

function meanDailyQuality(
  accumulator: DailyQualityAccumulator,
): Omit<DailyQualityInputs, 'sensitivities'> {
  if (accumulator.tickCount === 0) {
    throw new TypeError('cannot close a crop quality day without samples');
  }
  const divisor = accumulator.tickCount;
  return {
    waterQuality: accumulator.waterQualitySum / divisor,
    nutrientQuality: accumulator.nutrientQualitySum / divisor,
    thermalQuality:
      accumulator.thermalGddWeight === 0
        ? 1
        : accumulator.thermalQualityWeightedSum / accumulator.thermalGddWeight,
    pestQuality: accumulator.pestQualitySum / divisor,
    physicalQuality: accumulator.physicalQualitySum / divisor,
    managementQuality: accumulator.managementQualitySum / divisor,
  };
}
