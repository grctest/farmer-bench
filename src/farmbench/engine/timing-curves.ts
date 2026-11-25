/** Models planting-timing and weather-damage response curves for field crops. */
import { RMA_CROP_PROFILES } from './calibrated-finance.ts';
import { remainingSeasonGddForDay } from './varieties.ts';

export type TimingCropId =
  | 'corn'
  | 'soybean'
  | 'winter_wheat'
  | 'oats'
  | 'sorghum'
  | 'sunflower'
  | 'canola'
  | 'barley'
  | 'potato'
  | 'sugar_beet'
  | 'dry_bean'
  | 'pumpkin'
  | 'alfalfa'
  | 'cover_mix';

/** Structured planting slope exchanged between timing curves callers. */
export interface PlantingSlope {
  readonly optimalDay: number;
  readonly lossPerDayEarly: number;
  readonly lossPerDayLate: number;
  readonly minSoilTempC: number;
}

/**
 * Per-crop planting slopes (fraction of yield lost per day away from the
 * optimum) with minimum soil-temperature gates. Slopes are provisional
 * extension-service magnitudes pending calibration.
 */
export const PLANTING_SLOPES: Readonly<Record<TimingCropId, PlantingSlope>> = {
  corn: {
    optimalDay: 121,
    lossPerDayEarly: 0.004,
    lossPerDayLate: 0.009,
    minSoilTempC: 10,
  },
  soybean: {
    optimalDay: 131,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.007,
    minSoilTempC: 10,
  },
  winter_wheat: {
    optimalDay: 274,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.005,
    minSoilTempC: 4,
  },
  oats: {
    optimalDay: 100,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.005,
    minSoilTempC: 4,
  },
  sorghum: {
    optimalDay: 145,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.006,
    minSoilTempC: 12,
  },
  sunflower: {
    optimalDay: 140,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.005,
    minSoilTempC: 8,
  },
  canola: {
    optimalDay: 115,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.006,
    minSoilTempC: 5,
  },
  barley: {
    optimalDay: 105,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.005,
    minSoilTempC: 4,
  },
  potato: {
    // Provisional: mid-Apr optimal window midpoint; 45 F (7 C) seedbed gate
    // per Idaho Extension potato planting guidance.
    optimalDay: 105,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.008,
    minSoilTempC: 7,
  },
  sugar_beet: {
    // Provisional: early-Apr optimal window midpoint; cool-season gate —
    // germinates near 40 F, early planting risks frost/bolting, late loses sugar.
    optimalDay: 100,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.008,
    minSoilTempC: 5,
  },
  dry_bean: {
    // Provisional: late-May optimal window midpoint; warm-season legume gate
    // matching soybean.
    optimalDay: 150,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.007,
    minSoilTempC: 10,
  },
  pumpkin: {
    // Provisional: late-May optimal window midpoint; warm cucurbit gate
    // matching sorghum (extension guidance: 60 F+ soil).
    optimalDay: 142,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.006,
    minSoilTempC: 12,
  },
  alfalfa: {
    // Provisional: no published optimal window — mid late-Aug seeding window;
    // cool-season perennial gate; gentle slopes (establishment, not grain fill).
    optimalDay: 237,
    lossPerDayEarly: 0.001,
    lossPerDayLate: 0.004,
    minSoilTempC: 5,
  },
  cover_mix: {
    // Provisional: no published optimal window — mid-Sep establishment target;
    // cereal rye/clover/radish establish in cool soil; gentle slopes.
    optimalDay: 258,
    lossPerDayEarly: 0.001,
    lossPerDayLate: 0.003,
    minSoilTempC: 4,
  },
};

// @lat: [[engine-support#Engine support utilities#Timing and task assignment]]
/** Yield factor for a planting day relative to the per-crop optimum.
 * `plantingDay` is a Jan-based day-of-year matching {@link PLANTING_SLOPES};
 * callers holding March-based run days must convert with
 * janDayOfYearFromRunDay() first. */
export function plantingDateYieldFactor(
  cropId: TimingCropId,
  plantingDay: number,
): number {
  const slope = PLANTING_SLOPES[cropId];
  if (slope === undefined) {
    throw new RangeError(`unknown timing crop: ${String(cropId)}`);
  }
  assertDayOfYear(plantingDay, 'planting day');
  const offset = Math.abs(plantingDay - slope.optimalDay);
  const perDay =
    plantingDay < slope.optimalDay
      ? slope.lossPerDayEarly
      : slope.lossPerDayLate;
  return Math.max(0, 1 - offset * perDay);
}

/** Early-rotation aliases that share a timing-crop slope table. */
const TIMING_CROP_ALIASES: Readonly<Record<string, TimingCropId>> = {
  corn_early: 'corn',
};

/**
 * Timing slope for any crop id, following rotation aliases. Returns null
 * when the crop has no slope table so callers keep neutral factors.
 */
export function timingSlopeForCrop(
  cropId: string,
): { readonly crop: TimingCropId; readonly slope: PlantingSlope } | null {
  const direct = (PLANTING_SLOPES as Readonly<Record<string, PlantingSlope>>)[
    cropId
  ];
  if (direct !== undefined) {
    return { crop: cropId as TimingCropId, slope: direct };
  }
  const alias = TIMING_CROP_ALIASES[cropId];
  if (alias === undefined) return null;
  return { crop: alias, slope: PLANTING_SLOPES[alias] };
}

/** True when the seedbed is warm enough to plant the given crop. */
export function soilTemperatureGate(
  cropId: TimingCropId,
  soilTempC: number,
): boolean {
  const slope = PLANTING_SLOPES[cropId];
  if (slope === undefined) {
    throw new RangeError(`unknown timing crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
  return soilTempC >= slope.minSoilTempC;
}

/** Stand loss from soil crusting after a hard rain before emergence. */
export function crustingStandFactor(
  rainMmSincePlanting: number,
  daysToEmergence: number,
): number {
  if (!Number.isFinite(rainMmSincePlanting) || rainMmSincePlanting < 0) {
    throw new RangeError('rain since planting must be finite and non-negative');
  }
  if (!Number.isFinite(daysToEmergence) || daysToEmergence < 0) {
    throw new RangeError('days to emergence must be finite and non-negative');
  }
  if (rainMmSincePlanting < 25 || daysToEmergence > 14) return 1;
  return Math.max(0.7, 1 - (rainMmSincePlanting - 25) / 500);
}

/** Frost-kill factor for emerged tissue below the crop hardiness threshold. */
export function frostKillFactor(
  minTempC: number,
  hardinessC: number,
  hardened: boolean,
): number {
  if (!Number.isFinite(minTempC) || !Number.isFinite(hardinessC)) {
    throw new RangeError('frost temperatures must be finite');
  }
  if (minTempC >= hardinessC) return 1;
  const gap = hardinessC - minTempC;
  // Tender tissue is killed by a hard frost near −3 °C; hardened winter tissue
  // tolerates a much deeper freeze. The graded ramp reaches zero at slope °C
  // below the threshold.
  const slope = hardened ? 12 : 2.2;
  return Math.max(0, 1 - gap / slope);
}

/** Green-snap loss factor for brittle vegetative corn in high wind. */
export function greenSnapFactor(windKmh: number, vegetative: boolean): number {
  if (!Number.isFinite(windKmh) || windKmh < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  if (!vegetative || windKmh <= 90) return 1;
  return Math.max(0.6, 1 - (windKmh - 90) / 300);
}

/** Flowering heat-blast factor for sustained high temperatures at anthesis. */
export function floweringHeatFactor(maxTempC: number, hotDays: number): number {
  if (!Number.isFinite(maxTempC) || !Number.isFinite(hotDays) || hotDays < 0) {
    throw new RangeError(
      'flowering heat inputs must be finite and non-negative',
    );
  }
  if (maxTempC < 35 || hotDays === 0) return 1;
  return Math.max(
    0,
    1 - ((maxTempC - 35) / 5) * Math.min(1, hotDays / 3) * 0.5,
  );
}

/** Crop groups with calibrated planting/heat rules (Plan 29 §A.1/A.3). */
export type CalibratedPlantingCropId = 'corn' | 'soybean' | 'spring_grain';

/** One contiguous late-planting penalty tier; endDay null means open-ended. */
export interface PlantingPenaltyTier {
  readonly startDay: number;
  readonly endDay: number | null;
  readonly lossPerDay: number;
}

/** Calibrated optimum window, soil-temperature gate and late tiers for a crop. */
export interface CalibratedPlantingWindow {
  readonly optimalStartDay: number;
  readonly optimalEndDay: number;
  readonly minSoilTempC: number;
  readonly lateTiers: readonly PlantingPenaltyTier[];
}

/**
 * Canonical planting calendar (Plan 29 §A.1/A.3, Jan-based DOY). Corn optimum
 * Apr 20-May 5 with -0.5%/day May 11-20 and -1.5%/day after May 20; soybean
 * optimum Apr 25-May 15 with -0.4%/day May 21-Jun 5 and -1.2%/day after Jun 5;
 * spring small grains optimum Apr 1-Apr 25 with -1.0%/day after May 1.
 * Source: Story County / Central Iowa calibrated build, editions 2024/2025 &
 * 2025/2026; applicable range central Iowa; tolerance band per tier ±0.1%/day.
 */
export const CALIBRATED_PLANTING_WINDOWS: Readonly<
  Record<CalibratedPlantingCropId, CalibratedPlantingWindow>
> = {
  corn: {
    optimalStartDay: 110,
    optimalEndDay: 125,
    minSoilTempC: 10,
    lateTiers: [
      { startDay: 131, endDay: 140, lossPerDay: 0.005 },
      { startDay: 141, endDay: null, lossPerDay: 0.015 },
    ],
  },
  soybean: {
    optimalStartDay: 115,
    optimalEndDay: 135,
    minSoilTempC: 10,
    lateTiers: [
      { startDay: 141, endDay: 156, lossPerDay: 0.004 },
      { startDay: 157, endDay: null, lossPerDay: 0.012 },
    ],
  },
  spring_grain: {
    optimalStartDay: 91,
    optimalEndDay: 115,
    minSoilTempC: 3,
    lateTiers: [{ startDay: 122, endDay: null, lossPerDay: 0.01 }],
  },
};

/** Maps a crop id to its calibrated planting group, or null if none applies. */
export function calibratedPlantingCropForCrop(
  cropId: string,
): CalibratedPlantingCropId | null {
  if (cropId === 'corn' || cropId === 'corn_early') return 'corn';
  if (cropId === 'soybean') return 'soybean';
  if (cropId === 'oats' || cropId === 'barley') return 'spring_grain';
  return null;
}

/** Yield factor from the canonical late-planting tiers (Plan 29 §A.3). */
export function calibratedPlantingYieldFactor(
  cropId: CalibratedPlantingCropId,
  plantingDay: number,
): number {
  const window = CALIBRATED_PLANTING_WINDOWS[cropId];
  if (window === undefined) {
    throw new RangeError(`unknown calibrated planting crop: ${String(cropId)}`);
  }
  assertDayOfYear(plantingDay, 'planting day');
  let penalty = 0;
  for (const tier of window.lateTiers) {
    if (plantingDay < tier.startDay) continue;
    const lastDay =
      tier.endDay === null ? plantingDay : Math.min(plantingDay, tier.endDay);
    penalty += (lastDay - tier.startDay + 1) * tier.lossPerDay;
  }
  return Math.max(0, Math.round((1 - penalty) * 1e6) / 1e6);
}

/** Soil-temperature gate from the canonical phenology table (Plan 29 §A.1). */
export function calibratedPlantingSoilTempGate(
  cropId: CalibratedPlantingCropId,
  soilTempC: number,
): boolean {
  const window = CALIBRATED_PLANTING_WINDOWS[cropId];
  if (window === undefined) {
    throw new RangeError(`unknown calibrated planting crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
  return soilTempC >= window.minSoilTempC;
}

/**
 * Crusting emergence loss (Plan 29 §A.3): heavy rain over 25 mm within 48 h
 * on loam/clay-loam cuts emergence 20-35%. Loss rises linearly to 35% by 75 mm.
 */
export const CRUSTING_EMERGENCE = {
  rainThresholdMm: 25,
  windowHours: 48,
  affectedSoils: ['loam', 'clay_loam'],
  minimumLossPct: 20,
  maximumLossPct: 35,
  rainAtMaximumLossMm: 75,
} as const;

/** Emergence-loss fraction from crusting; 0 outside the calibrated band. */
export function crustingEmergenceLossFraction(
  rainMmWithin48h: number,
  soilTexture: string,
): number {
  if (!Number.isFinite(rainMmWithin48h) || rainMmWithin48h < 0) {
    throw new RangeError('rain within 48 h must be finite and non-negative');
  }
  const affectedSoils: readonly string[] = CRUSTING_EMERGENCE.affectedSoils;
  if (
    rainMmWithin48h <= CRUSTING_EMERGENCE.rainThresholdMm ||
    !affectedSoils.includes(soilTexture)
  ) {
    return 0;
  }
  const span =
    CRUSTING_EMERGENCE.rainAtMaximumLossMm - CRUSTING_EMERGENCE.rainThresholdMm;
  const position = Math.min(
    1,
    (rainMmWithin48h - CRUSTING_EMERGENCE.rainThresholdMm) / span,
  );
  return (
    (CRUSTING_EMERGENCE.minimumLossPct +
      position *
        (CRUSTING_EMERGENCE.maximumLossPct -
          CRUSTING_EMERGENCE.minimumLossPct)) /
    100
  );
}

/**
 * Population-based replant triggers (Plan 29 §A.3): corn below 18,000 vs a
 * 32,000 target before May 25 (DOY 145); soybean below 65,000 vs a 135,000
 * target before Jun 10 (DOY 161).
 */
export const REPLANT_TRIGGERS = {
  corn: {
    thresholdPlantsPerAcre: 18_000,
    targetPlantsPerAcre: 32_000,
    deadlineDay: 145,
  },
  soybean: {
    thresholdPlantsPerAcre: 65_000,
    targetPlantsPerAcre: 135_000,
    deadlineDay: 161,
  },
} as const;

/** Published target emerged population for a replant crop, when one exists. */
export function replantTargetForCrop(cropId: string): number | undefined {
  return (
    REPLANT_TRIGGERS as Readonly<
      Record<string, { targetPlantsPerAcre: number }>
    >
  )[cropId]?.targetPlantsPerAcre;
}

/** True when the crop has a published population replant trigger. */
export function hasReplantTriggerForCrop(cropId: string): boolean {
  return Object.hasOwn(REPLANT_TRIGGERS, cropId);
}

/** True when a stand is thin enough, and early enough, to justify replanting. */
export function replantTriggered(
  cropId: keyof typeof REPLANT_TRIGGERS,
  plantsPerAcre: number,
  plantingDay: number,
): boolean {
  const trigger = REPLANT_TRIGGERS[cropId];
  if (trigger === undefined) {
    throw new RangeError(`unknown replant crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(plantsPerAcre) || plantsPerAcre < 0) {
    throw new RangeError('plant population must be finite and non-negative');
  }
  assertDayOfYear(plantingDay, 'planting day');
  return (
    plantingDay <= trigger.deadlineDay &&
    plantsPerAcre < trigger.thresholdPlantsPerAcre
  );
}

/**
 * Stage-specific flowering heat rules (Plan 29 §A.3). Corn above 35 C at
 * VT-R1 loses 5-10%/day (midpoint used); soybean above 35 C for more than 3
 * consecutive days at R1-R2 loses 3%/day; small grains above 32 C at anthesis
 * lose 4%/day. Source editions 2024/2025 & 2025/2026; central Iowa; tolerance
 * ±1 percentage point per day.
 */
export const FLOWERING_HEAT_RULES = {
  corn: {
    thresholdC: 35,
    minimumLossPctPerDay: 5,
    maximumLossPctPerDay: 10,
    minimumHotDays: 1,
    stage: 'VT_R1',
  },
  soybean: {
    thresholdC: 35,
    minimumLossPctPerDay: 3,
    maximumLossPctPerDay: 3,
    minimumHotDays: 4,
    stage: 'R1_R2',
  },
  small_grain: {
    thresholdC: 32,
    minimumLossPctPerDay: 4,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    stage: 'anthesis',
  },
} as const;

/** Yield factor for flowering heat; neutral outside the sensitive stage. */
export function floweringHeatYieldFactor(
  cropId: keyof typeof FLOWERING_HEAT_RULES,
  stage: string,
  maxTempC: number,
  hotDays: number,
): number {
  const rule = FLOWERING_HEAT_RULES[cropId];
  if (rule === undefined) {
    throw new RangeError(`unknown flowering-heat crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(maxTempC) || !Number.isFinite(hotDays) || hotDays < 0) {
    throw new RangeError('heat inputs must be finite and non-negative');
  }
  if (stage !== rule.stage || maxTempC <= rule.thresholdC) return 1;
  if (hotDays < rule.minimumHotDays) return 1;
  const lossPerDayPct =
    (rule.minimumLossPctPerDay + rule.maximumLossPctPerDay) / 2;
  return Math.max(0, 1 - (lossPerDayPct / 100) * hotDays);
}

/** Shatter/pre-harvest loss factor for delayed harvest below safe moisture. */
export function shatterLossFactor(
  moisturePct: number,
  daysDelayed: number,
): number {
  if (
    !Number.isFinite(moisturePct) ||
    !Number.isFinite(daysDelayed) ||
    daysDelayed < 0
  ) {
    throw new RangeError('shatter inputs must be finite and non-negative');
  }
  if (daysDelayed === 0) return 1;
  const dryness = Math.max(0, 20 - moisturePct) / 20;
  return Math.max(0, 1 - daysDelayed * (0.004 + dryness * 0.01));
}

/** Lodging loss factor shared with the harvest path. */
export function lodgingLossFactor(lodgingPct: number): number {
  if (!Number.isFinite(lodgingPct) || lodgingPct < 0 || lodgingPct > 100) {
    throw new RangeError('lodging percentage must be between 0 and 100');
  }
  return Math.max(0, 1 - lodgingPct / 100);
}

/** Rejects values outside the 1–365 crop-year day range. */
function assertDayOfYear(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 1 || value > 365) {
    throw new RangeError(`${label} must be an integer day within 1-365`);
  }
}

/** Published planter depth optima and tolerance for each timing crop, inches. */
const PLANTER_DEPTH: Readonly<
  Record<TimingCropId, { optimalIn: number; lossPerIn: number }>
> = {
  corn: { optimalIn: 2, lossPerIn: 0.18 },
  soybean: { optimalIn: 1.5, lossPerIn: 0.22 },
  winter_wheat: { optimalIn: 1.5, lossPerIn: 0.2 },
  oats: { optimalIn: 1.5, lossPerIn: 0.2 },
  sorghum: { optimalIn: 1.5, lossPerIn: 0.24 },
  sunflower: { optimalIn: 1.75, lossPerIn: 0.22 },
  canola: { optimalIn: 0.75, lossPerIn: 0.3 },
  barley: { optimalIn: 1.5, lossPerIn: 0.2 },
  // Provisional depths: potato hilled deep and depth-tolerant; sugar beet and
  // alfalfa shallow small seed and depth-sensitive; dry bean/pumpkin mid-range.
  potato: { optimalIn: 4, lossPerIn: 0.12 },
  sugar_beet: { optimalIn: 1, lossPerIn: 0.25 },
  dry_bean: { optimalIn: 1.5, lossPerIn: 0.22 },
  pumpkin: { optimalIn: 1, lossPerIn: 0.2 },
  alfalfa: { optimalIn: 0.5, lossPerIn: 0.3 },
  cover_mix: { optimalIn: 0.75, lossPerIn: 0.2 },
};

/**
 * Seedbed fitness for planter depth. Shallow seed dries out; deep seed
 * struggles to emerge, so both sides of the crop-specific optimum lose stand.
 */
export function planterDepthFactor(
  cropId: TimingCropId,
  depthIn: number,
): number {
  const spec = PLANTER_DEPTH[cropId];
  if (spec === undefined) {
    throw new RangeError(`unknown timing crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(depthIn) || depthIn < 0) {
    throw new RangeError('planter depth must be finite and non-negative');
  }
  if (depthIn < 0.25) return 0.4;
  const offset = Math.abs(depthIn - spec.optimalIn);
  return Math.max(0.35, 1 - offset * spec.lossPerIn);
}

/**
 * Population response curve: yields are flat inside the published optimum
 * band, then fall for thin stands (weeds, lower ear count) or crowded stands
 * (lodging, drought stress).
 */
export function populationYieldFactor(input: {
  readonly populationPerAcre: number;
  readonly optimalPopulationPerAcre: number;
  readonly lowSlope?: number;
  readonly highSlope?: number;
}): number {
  if (
    !Number.isFinite(input.populationPerAcre) ||
    input.populationPerAcre < 0 ||
    !Number.isFinite(input.optimalPopulationPerAcre) ||
    input.optimalPopulationPerAcre <= 0
  ) {
    throw new RangeError('population must be finite and non-negative');
  }
  const ratio = input.populationPerAcre / input.optimalPopulationPerAcre;
  if (ratio >= 0.9 && ratio <= 1.1) return 1;
  const lowSlope = input.lowSlope ?? 0.6;
  const highSlope = input.highSlope ?? 0.35;
  if (ratio < 0.9) {
    return Math.max(0.35, 1 - (0.9 - ratio) * lowSlope);
  }
  return Math.max(0.6, 1 - (ratio - 1.1) * highSlope);
}

/** True when the remaining season can still finish a crop before frost. */
export function replantFeasible(input: {
  readonly remainingSeasonGdd: number;
  readonly cropGddToMaturity: number;
  readonly safetyMarginPct?: number;
}): boolean {
  if (
    !Number.isFinite(input.remainingSeasonGdd) ||
    input.remainingSeasonGdd < 0
  ) {
    throw new RangeError('remaining GDD must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.cropGddToMaturity) ||
    input.cropGddToMaturity <= 0
  ) {
    throw new RangeError('crop GDD to maturity must be positive');
  }
  const margin = Math.max(0, input.safetyMarginPct ?? 0.95);
  return input.remainingSeasonGdd >= input.cropGddToMaturity * margin;
}

/**
 * Replant feasibility from the current crop-year day, using the one canonical
 * remaining-GDD formula shared with variety advice. Callers must not supply a
 * different per-day multiplier.
 */
export function replantFeasibleForDay(
  day: number,
  cropGddToMaturity: number,
  safetyMarginPct?: number,
): boolean {
  return replantFeasible({
    remainingSeasonGdd: remainingSeasonGddForDay(day),
    cropGddToMaturity,
    ...(safetyMarginPct === undefined
      ? {}
      : { safetyMarginPct }),
  });
}

/** Structured replant economics exchanged between timing curves callers. */
export interface ReplantEconomics {
  readonly feasible: boolean;
  readonly expectedRecoveredYieldPerAcre: number;
  readonly recoveredValueCentsPerAcre: number;
  readonly replantCostCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
  readonly recommendation: 'replant' | 'hold' | 'abandon';
}

/**
 * Replant/abandon economics: recovered yield from the surviving stand
 * plus a late-planted replacement, valued at the crop price, less seed, fuel,
 * labour and delay costs. The abandoned partial season is sunk either way.
 */ export function replantEconomics(input: {
  readonly remainingSeasonGdd: number;
  readonly cropGddToMaturity: number;
  /** Expected full-season yield for a timely stand, yield units/acre. */
  readonly expectedYieldPerAcre: number;
  /** Share of the original stand still expected to be harvested, 0..1. */
  readonly survivingStandFraction: number;
  /** Share of full-season yield a late replant can still reach, 0..1. */
  readonly replantYieldFraction: number;
  readonly priceCentsPerUnit: number;
  readonly replantCostCentsPerAcre: number;
  readonly safetyMarginPct?: number;
}): ReplantEconomics {
  for (const [label, value] of [
    ['expected yield', input.expectedYieldPerAcre],
    ['surviving stand', input.survivingStandFraction],
    ['replant yield', input.replantYieldFraction],
    ['price', input.priceCentsPerUnit],
    ['replant cost', input.replantCostCentsPerAcre],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const feasible = replantFeasible({
    remainingSeasonGdd: input.remainingSeasonGdd,
    cropGddToMaturity: input.cropGddToMaturity,
    ...(input.safetyMarginPct === undefined
      ? {}
      : { safetyMarginPct: input.safetyMarginPct }),
  });
  const survivingFraction = Math.max(
    0,
    Math.min(1, input.survivingStandFraction),
  );
  const replantFraction = feasible
    ? Math.max(0, Math.min(1, input.replantYieldFraction))
    : 0;
  const expectedRecoveredYieldPerAcre =
    input.expectedYieldPerAcre *
    Math.max(0, replantFraction - survivingFraction);
  const recoveredValueCentsPerAcre =
    expectedRecoveredYieldPerAcre * input.priceCentsPerUnit;
  const netBenefitCentsPerAcre = Math.round(
    recoveredValueCentsPerAcre - input.replantCostCentsPerAcre,
  );
  return {
    feasible,
    expectedRecoveredYieldPerAcre:
      Math.round(expectedRecoveredYieldPerAcre * 1000) / 1000,
    recoveredValueCentsPerAcre: Math.round(recoveredValueCentsPerAcre),
    replantCostCentsPerAcre: Math.round(input.replantCostCentsPerAcre),
    netBenefitCentsPerAcre,
    recommendation:
      netBenefitCentsPerAcre > 0
        ? 'replant'
        : survivingFraction > 0.2
          ? 'hold'
          : 'abandon',
  };
}

/**
 * Final-planting days for crops outside the RMA profile set, as Jan-based
 * day-of-year (extension-service convention, NOT crop-year run days:
 * wheat 290 = Oct 17). RMA-covered crops are merged in below so there is one
 * canonical deadline per crop rather than two disagreeing literals. Values
 * are provisional extension-service magnitudes pending calibration.
 */
const NON_RMA_FINAL_PLANTING_DAYS: Readonly<Record<string, number>> = {
  corn_early: 155,
  winter_wheat: 290,
  oats: 120,
  barley: 125,
  sorghum: 170,
  sunflower: 165,
  canola: 140,
  potato: 140,
  sugar_beet: 130,
  alfalfa: 250,
  dry_bean: 170,
  pumpkin: 160,
};

/**
 * Canonical per-crop final planting dates as Jan-based day-of-year. Deadlines
 * for RMA-insured crops are derived from {@link RMA_CROP_PROFILES}; the
 * insurance engine and the planting settlement therefore read the same day.
 * Callers pass March-based run days and must convert with
 * janDayOfYearFromRunDay() first. Planting after the deadline is committable
 * free will but voids coverage (extra fitness penalty unless overridden).
 */
export const FINAL_PLANTING_DAYS: Readonly<Record<string, number>> =
  Object.freeze({
    ...NON_RMA_FINAL_PLANTING_DAYS,
    ...Object.fromEntries(
      Object.entries(RMA_CROP_PROFILES).map(([cropId, profile]) => [
        cropId,
        profile.finalPlantingDay,
      ]),
    ),
  });

/** Final planting day for a crop, or null when unpublished. */
export function finalPlantingDayForCrop(cropId: string): number | null {
  return FINAL_PLANTING_DAYS[cropId] ?? null;
}

/** True when planting lands after the published final date. */
export function isPastFinalPlanting(
  cropId: string,
  plantingDay: number,
): boolean {
  const final = finalPlantingDayForCrop(cropId);
  if (final === null) return false;
  return plantingDay > final;
}

/**
 * final-planting decision per crop. Crops with a published final
 * date: post-deadline planting without an override voids coverage (priced
 * 0.7× fitness penalty, uninsured). Crops without a date keep the priced
 * slope fallback only. An explicit override restores coverage.
 */
export type FinalPlantingCoverage =
  | 'covered'
  | 'void_uninsured'
  | 'no_deadline_priced';

/** Final planting coverage. `plantingDay` is Jan-based; see {@link FINAL_PLANTING_DAYS}. */
export function finalPlantingCoverage(
  cropId: string,
  plantingDay: number,
  override?: boolean,
): FinalPlantingCoverage {
  if (override === true) return 'covered';
  if (finalPlantingDayForCrop(cropId) === null) return 'no_deadline_priced';
  return isPastFinalPlanting(cropId, plantingDay)
    ? 'void_uninsured'
    : 'covered';
}

/** Fitness penalty applied when post-deadline planting voids coverage. */
export const FINAL_PLANTING_VOID_FACTOR = 0.7;

/** Crops that need a buyer/co-op contract lined up before harvest settles. */
export const CONTRACT_GATED_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'sugar_beet',
  'pumpkin',
]);

/**
 * contract-settlement decision: contract-gated crops without an
 * open buyer/co-op contract keep the priced 0.8× spot/feed fallback — there
 * is no hard no-sale gate. Malting barley without a protein spec likewise
 * falls back to feed rather than going unsold.
 */
export type ContractSettlementMode = 'contract' | 'spot_fallback';

/** Contract settlement mode. */
export function contractSettlementMode(
  cropId: string,
  hasContract: boolean,
): ContractSettlementMode {
  if (!CONTRACT_GATED_CROPS.has(cropId)) return 'contract';
  return hasContract ? 'contract' : 'spot_fallback';
}

/** Settlement factor for gated crops harvested without a contract. */
export const CONTRACT_FALLBACK_FACTOR = 0.8;

/** Stubble crops earning the +2.5% mulch-before-cultivate leg. */
export const MULCH_BONUS_CROPS: ReadonlySet<string> = new Set([
  'winter_wheat',
  'barley',
  'oats',
  'sorghum',
  'sunflower',
  'soybean',
  'corn',
  'corn_early',
]);

/** Post-sowing roll window (days after planting) for the +2.5% leg. */
export const ROLL_WINDOW_DAYS = 5;
