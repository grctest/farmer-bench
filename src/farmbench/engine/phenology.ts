export type CropStage =
  | 'planted'
  | 'emergence'
  | 'vegetative'
  | 'flowering'
  | 'grain_fill'
  | 'mature';

export interface CropStand {
  readonly cropId: string;
  readonly baseTempC: number;
  readonly gddTarget: number;
  readonly plantingDay: number;
  readonly stage: CropStage;
  readonly gddAccrued: number;
  readonly dailyQuality: number;
  readonly populationFactor: number;
  readonly seedQuality: number;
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

/** Accumulates GDD for one day using the crop base temperature. */
export function gddForDay(
  baseTempC: number,
  tMinC: number,
  tMaxC: number,
): number {
  const mean = (tMinC + tMaxC) / 2;
  return Math.max(0, mean - baseTempC);
}

/** Returns the phenological stage for accumulated GDD. */
export function stageForGdd(gdd: number, target: number): CropStage {
  const fraction = target <= 0 ? 1 : gdd / target;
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
    dailyQuality:
      stand.dailyQuality === 0
        ? dailyQuality
        : stand.dailyQuality * dailyQuality,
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
  let product = 1;
  for (let i = 0; i < values.length; i += 1) {
    const value = Math.max(0, Math.min(1, values[i] ?? 1));
    const sensitivity = inputs.sensitivities[i] ?? 1 / 6;
    product *= value ** sensitivity;
  }
  return product;
}
