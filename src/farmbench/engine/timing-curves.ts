/** Models planting-timing and weather-damage response curves for field crops. */

export type TimingCropId =
  | 'corn'
  | 'soybean'
  | 'winter_wheat'
  | 'oats'
  | 'sorghum'
  | 'sunflower'
  | 'canola'
  | 'barley';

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
};

/** Yield factor for a planting day relative to the per-crop optimum. */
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
  const slope = hardened ? 12 : 6;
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
