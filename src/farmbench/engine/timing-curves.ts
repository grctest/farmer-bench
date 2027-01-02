/** Models planting-timing and weather-damage response curves for field crops. */
import { runDayFromJanDayOfYear } from '../core/calendar.ts';
import { RMA_CROP_PROFILES } from './calibrated-finance.ts';
import { remainingSeasonGddForDay } from './varieties.ts';

export type TimingCropId =
  | 'corn'
  | 'corn_early'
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
  | 'cover_mix'
  | 'cut_flowers'
  | 'sunflower_flowers';

/** Structured planting slope exchanged between timing curves callers. */
export interface PlantingSlope {
  readonly optimalDay: number;
  readonly lossPerDayEarly: number;
  readonly lossPerDayLate: number;
  readonly minSoilTempC: number;
}

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Planting windows and deadlines]]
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
  corn_early: {
    optimalDay: 115,
    lossPerDayEarly: 0.004,
    lossPerDayLate: 0.012,
    minSoilTempC: 10,
  },
  soybean: {
    // Catalog optimum May 20-Jun 5; midpoint DOY 148 keeps the legacy slope
    // aligned with the calibrated window used by settlement.
    optimalDay: 148,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.007,
    minSoilTempC: 10,
  },
  winter_wheat: {
    // Catalog optimal window Sep 1-20 (Jan days 244-263); use its midpoint so
    // the published window and the applied timing slope agree.
    optimalDay: 253,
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
    // Catalog optimum Apr 1-15 (Jan DOY 91-105); midpoint DOY 98 keeps the
    // slope inside the published window instead of the legacy Mar-8 optimum.
    optimalDay: 98,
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
    // Provisional: mid-Apr optimal window midpoint. The seedbed gate keeps one
    // authority at 7.2 C — the published catalog GDD base in
    // catalog/data/crops/potato.json — so a 7.1 C seedbed is rejected and the
    // guide's single published gate cannot drift from the settlement curve.
    optimalDay: 105,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.008,
    minSoilTempC: 7.2,
  },
  sugar_beet: {
    // Provisional: early-Apr optimal window midpoint; cool-season gate —
    // germinates near 40 F (4 C), early planting risks frost/bolting, late loses
    // sugar. The 4 C gate matches the calibrated tier and the catalog GDD base.
    optimalDay: 100,
    lossPerDayEarly: 0.002,
    lossPerDayLate: 0.008,
    minSoilTempC: 4,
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
  // Provisional ornamental slopes (estimate/low). Purpose: repeat-cut stands
  // need a planting-timing penalty like other annuals so a late transplant is
  // not free. Owner: timing curves; Sync: optima are the catalog optimal-window
  // midpoints and the soil gates match each crop's catalog GDD base.
  cut_flowers: {
    optimalDay: 112,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.006,
    minSoilTempC: 5,
  },
  sunflower_flowers: {
    optimalDay: 140,
    lossPerDayEarly: 0.003,
    lossPerDayLate: 0.007,
    minSoilTempC: 6.7,
  },
};

// @lat: [[engine-support#Engine support utilities#Timing and task assignment]]
// @lat: [[events-markets#Markets and risks#Market report rhythm#Planting windows and weather damage]]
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
const TIMING_CROP_ALIASES: Readonly<Record<string, TimingCropId>> = {};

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

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
/**
 * Deprecated stand-survival view of crusting after a hard rain before emergence.
 * Purpose: keeps published callers and @lat links on one crusting curve.
 * Owner: timing curves; delegates to the calibrated emergence-loss curve.
 * Sync: new work must call `crustingEmergenceLossFraction` directly; the live
 * curve and its bands are not changed here.
 * @deprecated Advisory alias only; settlement uses `crustingEmergenceLossFraction`.
 */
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
  if (daysToEmergence > 14) return 1;
  return 1 - crustingEmergenceLossFraction(rainMmSincePlanting, 'loam');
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

/** Crop groups with calibrated planting/heat rules (Plan 29 §A.1/A.3). */
export type CalibratedPlantingCropId =
  | 'corn'
  | 'corn_early'
  | 'soybean'
  | 'spring_grain'
  | 'canola'
  | 'sorghum'
  | 'winter_wheat'
  | 'potato'
  | 'sugar_beet'
  | 'sunflower';

/** One contiguous late-planting penalty tier; endDay null means open-ended. */
export interface PlantingPenaltyTier {
  readonly startDay: number;
  readonly endDay: number | null;
  readonly lossPerDay: number;
}

/** Calibrated optimum window, soil-temperature gate and penalty tiers for a crop. */
export interface CalibratedPlantingWindow {
  readonly optimalStartDay: number;
  readonly optimalEndDay: number;
  readonly minSoilTempC: number;
  /** Optional early-planting loss per day before `optimalStartDay`. */
  readonly earlyLossPerDay?: number;
  readonly lateTiers: readonly PlantingPenaltyTier[];
}

/**
 * Canonical planting calendar (Jan-based DOY) and the authoritative settlement
 * curve: guides and deadlines quote these tiers, not the legacy slopes. Calibrated
 * for central Iowa, tolerance ±0.1%/day per tier; the catalog's final-planting
 * void is applied separately by planting settlement.
 */
export const CALIBRATED_PLANTING_WINDOWS: Readonly<
  Record<CalibratedPlantingCropId, CalibratedPlantingWindow>
> = {
  // Catalog window Apr 15-Jun 5 (DOY 105-156) with the published optimum
  // Apr 25-May 20 (DOY 115-140) from corn.json. Early planting loses
  // 0.4%/day before the optimum (cold seedbed/replant risk) and late planting
  // follows the RMA final-planting day 151, matching PLANTING_SLOPES.corn.
  corn: {
    optimalStartDay: 115,
    optimalEndDay: 140,
    minSoilTempC: 10,
    earlyLossPerDay: 0.004,
    lateTiers: [
      { startDay: 141, endDay: 150, lossPerDay: 0.005 },
      { startDay: 151, endDay: null, lossPerDay: 0.015 },
    ],
  },
  // Catalog window Apr 10-May 25 (DOY 100-145) and optimum Apr 15-May 5
  // (DOY 105-125) from corn_early.json. The 10 C gate matches
  // PLANTING_SLOPES and the late tiers are steeper than corn's
  // 0.005/0.015 pair: the early hybrid's own legacy slope
  // (PLANTING_SLOPES.corn_early.lossPerDayLate = 0.012) is 33% steeper than
  // corn's 0.009, so settlement carries the same ordering.
  corn_early: {
    optimalStartDay: 105,
    optimalEndDay: 125,
    minSoilTempC: 10,
    lateTiers: [
      { startDay: 126, endDay: 140, lossPerDay: 0.007 },
      { startDay: 141, endDay: null, lossPerDay: 0.02 },
    ],
  },
  soybean: {
    optimalStartDay: 140,
    optimalEndDay: 156,
    minSoilTempC: 10,
    lateTiers: [
      { startDay: 157, endDay: 166, lossPerDay: 0.004 },
      { startDay: 167, endDay: null, lossPerDay: 0.012 },
    ],
  },
  spring_grain: {
    optimalStartDay: 91,
    optimalEndDay: 115,
    minSoilTempC: 4,
    lateTiers: [{ startDay: 122, endDay: null, lossPerDay: 0.01 }],
  },
  // Catalog optimal window May 25-Jun 20 (DOY 145-171) from sorghum.json. The
  // 12 C gate and 0.003/day early slope match PLANTING_SLOPES.sorghum so a
  // pre-optimal planting loses the same yield whole-field and zoned.
  sorghum: {
    optimalStartDay: 145,
    optimalEndDay: 171,
    minSoilTempC: 12,
    earlyLossPerDay: 0.003,
    lateTiers: [{ startDay: 172, endDay: null, lossPerDay: 0.006 }],
  },
  // Catalog optimum Apr 1-15 (DOY 91-105) from canola.json; the 5 C gate and
  // 0.006/day late slope match PLANTING_SLOPES.canola.
  canola: {
    optimalStartDay: 91,
    optimalEndDay: 105,
    minSoilTempC: 5,
    lateTiers: [{ startDay: 106, endDay: null, lossPerDay: 0.006 }],
  },
  winter_wheat: {
    optimalStartDay: 244,
    optimalEndDay: 263,
    minSoilTempC: 4,
    lateTiers: [
      { startDay: 264, endDay: 275, lossPerDay: 0.005 },
      { startDay: 276, endDay: null, lossPerDay: 0.01 },
    ],
  },
  // Catalog window Apr 5-25 (DOY 95-115) from potato.json; the 7.2 C gate is
  // the PLANTING_SLOPES GDD base, 0.008/day carries the legacy late slope, and
  // planting settlement applies the separate day-140 void. Provisional.
  potato: {
    optimalStartDay: 95,
    optimalEndDay: 115,
    minSoilTempC: 7.2,
    lateTiers: [
      { startDay: 116, endDay: 140, lossPerDay: 0.008 },
      { startDay: 141, endDay: null, lossPerDay: 0.008 },
    ],
  },
  // Catalog optimum May 10-30 (DOY 130-150) from sunflower.json; the 8 C gate
  // and 0.002/day early loss match PLANTING_SLOPES.sunflower, and the late
  // 0.005/day slope carries the published June 15 final planting day.
  sunflower: {
    optimalStartDay: 130,
    optimalEndDay: 150,
    minSoilTempC: 8,
    earlyLossPerDay: 0.002,
    lateTiers: [{ startDay: 151, endDay: 166, lossPerDay: 0.005 }],
  },
  // Catalog window Apr 1-20 (DOY 91-110) from sugar_beet.json; the 4 C gate is
  // the advertised cool-seedbed threshold and 0.008/day the legacy late slope.
  // Settlement still applies the separate day-130 final-planting void.
  // Provisional.
  sugar_beet: {
    optimalStartDay: 91,
    optimalEndDay: 110,
    minSoilTempC: 4,
    lateTiers: [{ startDay: 111, endDay: null, lossPerDay: 0.008 }],
  },
};

/** Maps a crop id to its calibrated planting group, or null if none applies. */
export function calibratedPlantingCropForCrop(
  cropId: string,
): CalibratedPlantingCropId | null {
  if (cropId === 'corn') return 'corn';
  if (cropId === 'corn_early') return 'corn_early';
  if (cropId === 'soybean') return 'soybean';
  if (cropId === 'oats' || cropId === 'barley') return 'spring_grain';
  if (cropId === 'canola') return 'canola';
  if (cropId === 'sorghum') return 'sorghum';
  if (cropId === 'winter_wheat') return 'winter_wheat';
  if (cropId === 'potato') return 'potato';
  if (cropId === 'sugar_beet') return 'sugar_beet';
  if (cropId === 'sunflower') return 'sunflower';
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
  if (
    plantingDay < window.optimalStartDay &&
    window.earlyLossPerDay !== undefined
  ) {
    penalty += (window.optimalStartDay - plantingDay) * window.earlyLossPerDay;
  }
  for (const tier of window.lateTiers) {
    if (plantingDay < tier.startDay) continue;
    const lastDay =
      tier.endDay === null ? plantingDay : Math.min(plantingDay, tier.endDay);
    penalty += (lastDay - tier.startDay + 1) * tier.lossPerDay;
  }
  return Math.max(0, Math.round((1 - penalty) * 1e6) / 1e6);
}

/**
 * One planting-date yield authority for both field shapes. Calibrated crops use
 * the canonical window/tier table; crops without a calibrated window fall back
 * to the legacy per-day slope. Purpose: a whole-field stand and a zone stand
 * planted the same Jan day settle identically. Owner: timing curves.
 */
export function plantingDateFitnessFactor(
  cropId: string,
  plantingDay: number,
): number {
  const calibrated = calibratedPlantingCropForCrop(cropId);
  if (calibrated !== null) {
    return calibratedPlantingYieldFactor(calibrated, plantingDay);
  }
  const timing = timingSlopeForCrop(cropId);
  if (timing === null) return 1;
  return plantingDateYieldFactor(timing.crop, plantingDay);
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
 * Population-based replant triggers: per-crop thin-stand population and deadline
 * shared by crop zones, agronomy and the replant-status tool. Target counts must
 * match the catalog seed population conversion.
 */
export const REPLANT_TRIGGERS = {
  corn: {
    thresholdPlantsPerAcre: 18_000,
    targetPlantsPerAcre: 32_000,
    deadlineDay: 145,
  },
  // The early hybrid carries the same 33,500 seeds/ac and 0.955 final-stand
  // fraction as corn, so it shares the planted population and the 18,000/ac
  // thin-stand floor. The day-145 deadline is the May 25 end of its catalog
  // planting window, leaving the last ten days before the day-155 RMA
  // final-planting deadline for a crust-killed stand to be rebound and
  // replanted.
  corn_early: {
    thresholdPlantsPerAcre: 18_000,
    targetPlantsPerAcre: 32_000,
    deadlineDay: 145,
  },
  // 140,000 planted seeds/ac x the catalog 0.875 typical final stand =
  // 122,500 emerged plants/ac, so the replant target is the catalog final
  // stand rather than a rounded-up planted rate.
  soybean: {
    thresholdPlantsPerAcre: 65_000,
    targetPlantsPerAcre: 122_500,
    deadlineDay: 161,
  },
  // 2.5 bu/ac x 32 lb/bu x 15,500 seeds/lb = 1,240,000 planted seeds/ac;
  // the 0.85 typical final-stand fraction sets the thin-stand threshold.
  oats: {
    thresholdPlantsPerAcre: 1_054_000,
    targetPlantsPerAcre: 1_240_000,
    deadlineDay: 130,
  },
  // 90 lb/ac x 13,600 seeds/lb = 1,224,000 planted seeds/ac; the 0.85
  // typical final-stand fraction sets the thin-stand threshold.
  barley: {
    thresholdPlantsPerAcre: 1_040_000,
    targetPlantsPerAcre: 1_224_000,
    deadlineDay: 125,
  },
  // Provisional: 1.5 lb/ac x 3,500 seeds/lb = 5,250 planted seeds/ac; the
  // catalog's 0.85 typical final stand gives 4,462.5 emerged plants/ac, and
  // ~60% of that is the thin-stand trigger before the mid-June deadline.
  pumpkin: {
    thresholdPlantsPerAcre: 2_678,
    targetPlantsPerAcre: 4_463,
    deadlineDay: 155,
  },
  // 5.5 lb/ac x 110,000 seeds/lb x the catalog 0.65 final stand gives
  // 393,250 emerged plants/ac; ~69% of that triggers replant so a severe
  // crusting loss alone can cross the line inside the spring window.
  canola: {
    thresholdPlantsPerAcre: 270_000,
    targetPlantsPerAcre: 393_250,
    deadlineDay: 115,
  },
  // 2,200 lb/ac x 8 seed pieces/lb = 17,600 planted pieces/ac (catalog seed
  // rate x seed-populations row); ~60% of that is the thin-stand trigger before
  // the day-140 final-planting deadline, leaving a replant work window.
  potato: {
    thresholdPlantsPerAcre: 10_560,
    targetPlantsPerAcre: 17_600,
    deadlineDay: 125,
  },
  // 55,000 seeds/ac from the catalog rate x the 0.65 typical final stand
  // gives 35,750 emerged plants/ac; ~65% of that is the thin-stand trigger.
  // The day-125 deadline stays inside the catalog's day-130 final planting
  // deadline so a crust-killed stand can still be rebound and replanted.
  sugar_beet: {
    thresholdPlantsPerAcre: 23_000,
    targetPlantsPerAcre: 35_750,
    deadlineDay: 125,
  },
  // 17.5 lb/ac x 200,000 seeds/lb = 3,500,000 planted seeds/ac; the catalog's
  // 0.5 typical final-stand fraction sets 1,750,000 emerged plants/ac, and
  // ~60% of that triggers replant before the late-September deadline.
  alfalfa: {
    thresholdPlantsPerAcre: 1_050_000,
    targetPlantsPerAcre: 1_750_000,
    deadlineDay: 263,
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

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/**
 * Stage-specific flowering heat rules per crop (central Iowa, ±1 pp/day).
 * Two bands: `thresholdC`/`minimumHotDays` grade loss, while
 * `killThresholdC`/`killMinimumHotDays` decide stand death; the shared
 * hot-day counter means a kill always follows a graded hot day.
 */
export const FLOWERING_HEAT_RULES = {
  corn: {
    thresholdC: 32,
    minimumLossPctPerDay: 5,
    maximumLossPctPerDay: 10,
    minimumHotDays: 1,
    killThresholdC: 38,
    killMinimumHotDays: 1,
    stage: 'VT_R1',
  },
  soybean: {
    thresholdC: 32,
    minimumLossPctPerDay: 3,
    maximumLossPctPerDay: 3,
    minimumHotDays: 4,
    killThresholdC: 38,
    killMinimumHotDays: 4,
    stage: 'R1_R2',
  },
  small_grain: {
    thresholdC: 32,
    minimumLossPctPerDay: 4,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    killThresholdC: 36,
    killMinimumHotDays: 1,
    stage: 'anthesis',
  },
  sorghum: {
    thresholdC: 38,
    minimumLossPctPerDay: 2,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    killThresholdC: 42,
    killMinimumHotDays: 1,
    stage: 'flowering',
  },
  // Provisional oilseed band (estimate/low): sunflower pollen is more
  // heat-sensitive than sorghum but less than a small grain; the threshold sits
  // inside the published 33–37 C flowering-heat onset band.
  sunflower: {
    thresholdC: 36,
    minimumLossPctPerDay: 2,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    killThresholdC: 40,
    killMinimumHotDays: 1,
    stage: 'flowering',
  },
  // Provisional cucurbit bloom band (estimate/low): pumpkin fruit set drops
  // under sustained temperatures above 32 C; two hot days are needed before
  // the loss curve is applied.
  pumpkin: {
    thresholdC: 32,
    minimumLossPctPerDay: 3,
    maximumLossPctPerDay: 3,
    minimumHotDays: 2,
    killThresholdC: 38,
    killMinimumHotDays: 2,
    stage: 'flowering',
  },
  // Provisional cool-season oilseed band (estimate/low): canola pod set drops
  // above 30 C at flowering, while the same spell before bloom is neutral.
  canola: {
    thresholdC: 30,
    minimumLossPctPerDay: 3,
    maximumLossPctPerDay: 5,
    minimumHotDays: 1,
    killThresholdC: 38,
    killMinimumHotDays: 1,
    stage: 'flowering',
  },
  cut_flowers: {
    thresholdC: 30,
    minimumLossPctPerDay: 2,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    killThresholdC: 38,
    killMinimumHotDays: 1,
    stage: 'flowering',
  },
  sunflower_flowers: {
    thresholdC: 32,
    minimumLossPctPerDay: 2,
    maximumLossPctPerDay: 4,
    minimumHotDays: 1,
    killThresholdC: 38,
    killMinimumHotDays: 1,
    stage: 'flowering',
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

/**
 * Recorded flowering-heat loss factor for a crop stand, independent of today's
 * temperature. Purpose: the apiary, contract settlement and harvest reads need
 * the cumulative anthesis-heat hit that the crop's persisted hot-day counter
 * already encodes, without re-running the daily temperature gate.
 */
export function floweringHeatRecordedFactor(
  cropId: keyof typeof FLOWERING_HEAT_RULES,
  hotDays: number,
): number {
  const rule = FLOWERING_HEAT_RULES[cropId];
  if (rule === undefined) {
    throw new RangeError(`unknown flowering-heat crop: ${String(cropId)}`);
  }
  if (!Number.isFinite(hotDays) || hotDays < 0) {
    throw new RangeError('hotDays must be finite and non-negative');
  }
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

/**
 * Moisture basis for standing-crop shatter accrual, percent. At 20% the
 * generic curve charges only its base rate; dryness stays priced by
 * {@link shatterLossFactor} at harvest, so the two never double-count the base.
 */
export const STANDING_SHATTER_MOISTURE_PCT = 20;

/**
 * Standing shatter accrued by a mature stand `daysStanding` after maturity,
 * percent. Same curve as harvest, applied to the standing crop so the loss
 * exists before the agent books a cut (and survives a never-harvested stand).
 */
export function standingShatterPct(daysStanding: number): number {
  if (!Number.isFinite(daysStanding) || daysStanding < 0) {
    throw new RangeError('standing days must be finite and non-negative');
  }
  return (
    Math.round(
      (1 - shatterLossFactor(STANDING_SHATTER_MOISTURE_PCT, daysStanding)) *
        10000,
    ) / 100
  );
}

// @lat: [[crops#Crops and soil#Yield and harvest#Observation and advisory views]]
/** Lodging loss factor shared with the harvest path.
 *
 * ADVISORY legacy calculator: no production settlement caller. The live
 * lodged-stand loss is `lodgingStressFactor` in yield.ts through the
 * agronomy-to-harvest settlement path. Do not apply both; this helper is
 * retained for observability only and must not become a second multiplier.
 */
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
  corn_early: { optimalIn: 2, lossPerIn: 0.18 },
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
  // Provisional shallow ornamental seeding depths (estimate/low). Purpose:
  // fine flower seed must not be buried like a grain crop. Owner: timing curves;
  // Sync: applies to both repeat-cut flower ids in `PLANTING_SLOPES`.
  cut_flowers: { optimalIn: 0.25, lossPerIn: 0.3 },
  sunflower_flowers: { optimalIn: 0.5, lossPerIn: 0.3 },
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
    ...(safetyMarginPct === undefined ? {} : { safetyMarginPct }),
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
  // Catalog cover_mix window ends Oct 5 (day 278). Non-RMA: advisory only;
  // no prevented-planting coverage exists for a null-price ecological crop.
  cover_mix: 278,
  // Cut flowers catalog planting window ends May 20 (day 140). Non-RMA
  // ornamental bunches carry no bushel insurance, so this is the published
  // deadline that voids the priced slope fallback after it.
  cut_flowers: 140,
  // Ornamental sunflowers catalog planting window ends June 15 (day 166).
  // Same non-RMA tier: no bushel insurance exists for the crop, so this is
  // the published deadline past which planting voids the priced slope.
  sunflower_flowers: 166,
};

/**
 * Canonical per-crop final planting dates as Jan-based day-of-year, shared with the
 * insurance engine. Callers pass March-based run days and convert first; planting
 * after the deadline is allowed but voids coverage.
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
 * date: post-deadline planting voids coverage (priced 0.7× fitness penalty,
 * uninsured). Crops without a date keep the priced slope fallback only.
 */
export type FinalPlantingCoverage =
  | 'covered'
  | 'void_uninsured'
  | 'no_deadline_priced';

/** Final planting coverage. `plantingDay` is Jan-based; see {@link FINAL_PLANTING_DAYS}. */
export function finalPlantingCoverage(
  cropId: string,
  plantingDay: number,
): FinalPlantingCoverage {
  if (finalPlantingDayForCrop(cropId) === null) return 'no_deadline_priced';
  return isPastFinalPlanting(cropId, plantingDay)
    ? 'void_uninsured'
    : 'covered';
}

/** Fitness penalty applied when post-deadline planting voids coverage. */
export const FINAL_PLANTING_VOID_FACTOR = 0.7;

/**
 * Crops whose signed buyer contract earns the full settlement band; without
 * one they take the published 0.8x spot/feed fallback, not a hard sale gate.
 * Purpose: agent-facing guidance must not present the contract as a
 * prerequisite that blocks harvest or sale. Owner: settlement timing;
 * Sync: the fallback factor is `CONTRACT_FALLBACK_FACTOR` below.
 */
export const CONTRACT_DISCOUNTED_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'sugar_beet',
  'pumpkin',
  // Winter wheat is contracted through the forward-contract channel; without
  // a signed open buyer it settles at the published CONTRACT_FALLBACK_FACTOR
  // spot price instead of silently earning the full contract price.
  'winter_wheat',
  // Food-grade oats need an open buyer; uncontracted grain takes the 0.8x
  // feed/spot fallback instead of the full contracted band.
  'oats',
  // Malting barley is contracted through the buyer/co-op channel; an
  // uncontracted lot keeps the priced 0.8x feed/spot fallback rather than
  // being hard-gated or silently paid the full malting band.
  'barley',
  // High-oil sunflower is sold on the identity-preserved oil programme; an
  // unsigned lot takes the same 0.8x spot fallback instead of the oil premium.
  'sunflower',
  // Food-grade dry beans need a signed buyer/co-op contract for the contracted
  // band; an unsigned lot takes the published 0.8x spot/feed fallback.
  'dry_bean',
  // Canola oil is sold on the identity-preserved oil programme; an unsigned
  // lot takes the same 0.8x spot fallback instead of the contract band.
  'canola',
  // Sorghum is sold on the identity-preserved co-op programme; an unsigned
  // lot takes the published 0.8x spot fallback instead of the IP premium.
  'sorghum',
  'alfalfa',
]);

/** Backward-compatible name; prefer `CONTRACT_DISCOUNTED_CROPS` in new code. */
export const CONTRACT_GATED_CROPS = CONTRACT_DISCOUNTED_CROPS;

export const CONTRACT_SALE_STRICT_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'pumpkin',
  // Sugar beet is sold only through the co-op contract: the harvest still
  // books the published 0.8x fallback valuation (contractSettlementMode), but
  // an unsigned lot is refused NO_CONTRACT at every sale outlet until an open
  // buyer contract exists.
  'sugar_beet',
]);

/**
 * Crops whose lift is refused without an open buyer contract. Purpose: sugar
 * beet is a co-op delivery crop and pumpkin is a strict-contract fresh-market
 * crop, so the costly lift cannot start before the contract exists (the harvest
 * valuation would otherwise book an unsellable fallback lot that the sale gate
 * then hard-refuses). Owner: settlement timing. Sync: read by harvest-order
 * creation in `tools/registry-work-order-harvest.ts`.
 */
export const CONTRACT_LIFT_REQUIRED_CROPS: ReadonlySet<string> = new Set([
  'sugar_beet',
  'pumpkin',
]);

export const CONTRACT_FALLBACK_AUTHORISED_CROPS: ReadonlySet<string> = new Set(
  [...CONTRACT_DISCOUNTED_CROPS].filter(
    (cropId) => !CONTRACT_SALE_STRICT_CROPS.has(cropId),
  ),
);

export type ContractSaleMode = 'contract' | 'spot_fallback' | 'no_contract';

export function contractSaleMode(
  cropId: string,
  hasSignedBuyer: boolean,
): ContractSaleMode {
  if (!CONTRACT_DISCOUNTED_CROPS.has(cropId)) return 'contract';
  if (hasSignedBuyer) return 'contract';
  return CONTRACT_FALLBACK_AUTHORISED_CROPS.has(cropId)
    ? 'spot_fallback'
    : 'no_contract';
}

/**
 * Contract-settlement decision: discounted crops without an open buyer/co-op
 * contract keep the priced 0.8x spot/feed fallback — there is no hard no-sale
 * gate. Malting barley without a protein spec likewise falls back to feed
 * rather than going unsold.
 */
export type ContractSettlementMode = 'contract' | 'spot_fallback';

/** Contract settlement mode. */
export function contractSettlementMode(
  cropId: string,
  hasContract: boolean,
): ContractSettlementMode {
  if (!CONTRACT_DISCOUNTED_CROPS.has(cropId)) return 'contract';
  return hasContract ? 'contract' : 'spot_fallback';
}

/** Settlement factor for discounted crops harvested without a contract. */
export const CONTRACT_FALLBACK_FACTOR = 0.8;

/**
 * Unified contract decision shared by harvest valuation and the sale gate.
 * Purpose: a lot must never be booked at the 0.8x fallback while every sale
 * refuses it without disclosure. `settlementMode` is the valuation channel
 * booked at harvest; `saleMode` is what a sale attempt would do right now.
 * Owner: settlement timing; Sync: harvest, sale settlement and the crop guide
 * all read this one decision instead of guessing from separate sets.
 */
export interface ContractSettlementDecision {
  readonly cropId: string;
  readonly hasSignedBuyer: boolean;
  readonly settlementMode: ContractSettlementMode;
  readonly saleMode: ContractSaleMode;
  readonly factor: number;
  readonly saleRequiresSignedBuyer: boolean;
}

export function contractSettlementDecision(
  cropId: string,
  hasSignedBuyer: boolean,
): ContractSettlementDecision {
  const settlementMode = contractSettlementMode(cropId, hasSignedBuyer);
  const saleMode = contractSaleMode(cropId, hasSignedBuyer);
  return {
    cropId,
    hasSignedBuyer,
    settlementMode,
    saleMode,
    factor: settlementMode === 'contract' ? 1 : CONTRACT_FALLBACK_FACTOR,
    saleRequiresSignedBuyer: saleMode === 'no_contract',
  };
}

/** Soybean premium programmes whose paperwork promises a signed buyer. */
export const IP_BACKED_SOYBEAN_PROGRAMMES: ReadonlySet<string> = new Set([
  'ip_soybean',
  'high_oleic_soybean',
]);

/**
 * IP-backed soybean settlement factor (SB-05). Only a programme-labeled
 * soybean lot with no signed contract at harvest takes the published 0.8
 * spot/feed fallback; commodity beans and contracted IP lots stay at 1 so
 * unrelated soybean sales are never haircut.
 */
export function ipBackedContractFactor(
  cropId: string,
  programmeId: string | undefined,
  hasContract: boolean,
): number {
  if (
    cropId !== 'soybean' ||
    programmeId === undefined ||
    !IP_BACKED_SOYBEAN_PROGRAMMES.has(programmeId)
  ) {
    return 1;
  }
  return hasContract ? 1 : CONTRACT_FALLBACK_FACTOR;
}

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

/**
 * Advisory labels for legacy calculators that have no production settlement
 * caller. Tool output cites these labels so an advisory factor is never read
 * as a second live yield multiplier. Owner: timing curves (tool output only);
 * Sync: the live paths are `lodgingStressFactor` and `WATER_STRESS_KY`.
 */
export const ADVISORY_LOSS_FACTOR_LABELS: Readonly<
  Record<string, { readonly label: string; readonly livePath: string }>
> = Object.freeze({
  lodgingLossFactor: {
    label: 'advisory: legacy lodging calculator, no settlement caller',
    livePath: 'lodgingStressFactor',
  },
  waterStressFactor: {
    label: 'advisory: legacy water-stress calculator, no settlement caller',
    livePath: 'WATER_STRESS_KY',
  },
});

/** Advisory label for a legacy calculator, or undefined when it is live. */
export function advisoryLossFactorLabel(
  symbol: string,
): { readonly label: string; readonly livePath: string } | undefined {
  return ADVISORY_LOSS_FACTOR_LABELS[symbol];
}

/**
 * Tool-output view of a field's straw/stubble/mulch carry into the next crop
 * year. Pure and advisory: it never writes residue or posts a bonus, and the
 * live +2.5% leg stays in the harvest settlement path.
 */
export function mulchCarryStateForField(input: {
  readonly cropId: string;
  readonly lastHarvestCropId?: string | undefined;
  readonly residueKgHa?: number | undefined;
  readonly lastMulchYearIndex?: number | undefined;
  readonly lastTillageYearIndex?: number | undefined;
  readonly currentYearIndex: number;
}): {
  readonly marker: string;
  readonly bonusEligible: boolean;
  readonly carryState: 'bonus_eligible' | 'residue_carry' | 'none';
  readonly advisory: true;
} {
  const residue = Math.max(0, input.residueKgHa ?? 0);
  const lastHarvestCropId = input.lastHarvestCropId ?? '';
  const bonusEligible =
    MULCH_BONUS_CROPS.has(lastHarvestCropId) &&
    residue > 0 &&
    (input.lastTillageYearIndex ?? Number.NEGATIVE_INFINITY) <
      (input.lastMulchYearIndex ?? Number.NEGATIVE_INFINITY);
  const carryState = bonusEligible
    ? 'bonus_eligible'
    : residue > 0
      ? 'residue_carry'
      : 'none';
  return {
    marker:
      carryState === 'none'
        ? 'none'
        : `${lastHarvestCropId || input.cropId}:residue`,
    bonusEligible,
    carryState,
    advisory: true,
  };
}

/**
 * Tool-output note quoting the calibrated late-planting tiers for a crop, so
 * a published window and the applied settlement curve cannot disagree.
 */
export function calibratedLateTierNote(cropId: string): string | null {
  const calibrated = calibratedPlantingCropForCrop(cropId);
  if (calibrated === null) return null;
  const tiers = CALIBRATED_PLANTING_WINDOWS[calibrated].lateTiers.map(
    (tier) => {
      const start = runDayFromJanDayOfYear(tier.startDay);
      const end =
        tier.endDay === null
          ? '+'
          : String(runDayFromJanDayOfYear(tier.endDay));
      return `${start}-${end}:${tier.lossPerDay}/day`;
    },
  );
  return tiers.length === 0 ? null : tiers.join(',');
}
