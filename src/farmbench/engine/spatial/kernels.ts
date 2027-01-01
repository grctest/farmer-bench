/**
 * Pure per-cell kernels (spatial simulation): water, nutrients, spray deposit and
 * quality close, each a port of the scalar oracle with identical arithmetic at
 * uniform input. No RNG, no wall-clock, no iteration order.
 */

import {
  burnFactorsForSoil,
  DEFAULT_SENSITIVITIES,
  qDayForCell,
  SPRAY_BURN_SLOPE,
  SPRAY_DAMAGE_CAP,
  SPRAY_OVER_RATE_TRIGGER,
} from '../spatial-nutrients-spray-health.ts';

export { DEFAULT_SENSITIVITIES };

// @lat: [[spatial-internals#Spatial internals#Cell kernels]]
/** Absolute tolerance for per-cell equality vs the scalar oracle. */
export const CELL_EPSILON = 1e-4;
/** Relative tolerance for field-mean equality vs the scalar oracle. */
export const FIELD_MEAN_REL_EPSILON = 1e-6;

/** Structured water cell input exchanged between kernels callers. */
export interface WaterCellInput {
  readonly waterMm: number;
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
  /** 0..1 raster: 0 = free drainage, 1 = fully tiled. */
  readonly tile01: number;
  /** 0..1 raster: compaction penalty on infiltration. */
  readonly compaction01: number;
  /** Event length for the oracle's `hoursScale` drainage scaling. */
  readonly hours?: number;
  /** Oracle `drainageRetentionFactor` (0..0.9) held back from gravity drainage. */
  readonly drainageRetentionFactor?: number;
  /** Oracle hourly gravity-drainage capacity (mm/h); defaults to sand (90). */
  readonly drainageRateMmPerHour?: number;
  /** Oracle infiltration capacity for the event; defaults to the 50 mm cap. */
  readonly infiltrationCapacityMm?: number;
  /** Oracle tile drainage request for the event (mm). */
  readonly tileDrainageMm?: number;
}

/** Structured water cell result exchanged between kernels callers. */
export interface WaterCellResult {
  readonly waterMm: number;
  readonly infiltrationMm: number;
  readonly runoffMm: number;
  readonly drainageMm: number;
  readonly evapotranspirationMm: number;
}

/**
 * Per-cell soil water step with the same op sequence as `updateSoilWithFlux`:
 * capped infiltration, gravity drainage scaled by retention and hours, tile
 * drainage floored at the oracle's tile floor, ET bounded by plant-available
 * water, clamp between wilting point and field capacity; the compaction
 * modifier is neutral at legacy input.
 */
export function waterCellTick(input: WaterCellInput): WaterCellResult {
  const tile = Math.max(0, Math.min(1, input.tile01));
  const compaction = Math.max(0, Math.min(1, input.compaction01));
  const hours = input.hours;
  const hoursScale =
    hours === undefined ? 1 : Math.min(1, Math.max(0, hours) / 24);
  const rawInfiltrated = Math.min(
    input.precipMm,
    input.infiltrationCapacityMm ?? 50,
  );
  const infiltrated = rawInfiltrated * (1 - 0.5 * compaction);
  const runoff = input.precipMm - infiltrated;
  const retention = Math.max(
    0,
    Math.min(0.9, input.drainageRetentionFactor ?? 0),
  );
  const excessWaterMm = Math.max(
    0,
    input.waterMm + infiltrated - input.fieldCapacityMm,
  );
  const drainageRate = input.drainageRateMmPerHour ?? 90;
  const drainageFactor =
    hours === undefined ? 1 : 0.35 + 0.65 * Math.min(1, drainageRate / 90);
  const gravityDrainage =
    excessWaterMm * (1 - retention) * hoursScale * drainageFactor;
  const tileFloorMm =
    input.wiltingPointMm + 0.6 * (input.fieldCapacityMm - input.wiltingPointMm);
  const tileAvailableMm = Math.max(
    0,
    input.waterMm + infiltrated - gravityDrainage - tileFloorMm,
  );
  const tileDrainage =
    input.tileDrainageMm === undefined
      ? Math.min(excessWaterMm * tile, tileAvailableMm)
      : Math.max(0, Math.min(input.tileDrainageMm, tileAvailableMm));
  const drainage = gravityDrainage + tileDrainage;
  const waterAfterDrain = input.waterMm + infiltrated - drainage;
  const et = Math.min(waterAfterDrain - input.wiltingPointMm, input.et0Mm);
  const evapotranspiration = Math.max(0, et);
  const waterMm = Math.min(
    input.fieldCapacityMm,
    Math.max(input.wiltingPointMm, waterAfterDrain - evapotranspiration),
  );
  return {
    waterMm,
    infiltrationMm: infiltrated,
    runoffMm: runoff,
    drainageMm: drainage,
    evapotranspirationMm: evapotranspiration,
  };
}

/** Structured nutrient cell input exchanged between kernels callers. */
export interface NutrientCellInput {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  /** Per-cell tick demand (kg/ha) for each nutrient. */
  readonly demandN: number;
  readonly demandP: number;
  readonly demandK: number;
  /** N fixation credit for this tick (legumes). */
  readonly fixationN: number;
  /** OM mineralization top-up for this tick (provisional 0.5 kg/ha/day/point). */
  readonly mineralizedN: number;
}

/** Structured nutrient cell result exchanged between kernels callers. */
export interface NutrientCellResult {
  readonly uptakeN: number;
  readonly uptakeP: number;
  readonly uptakeK: number;
  /** Liebig minimum x per-cell burn factors. */
  readonly nutrientQuality: number;
  readonly burnFactorN: number;
  readonly burnFactorP: number;
  readonly burnFactorK: number;
}

/** Sufficiency. */
function sufficiency(actual: number, demand: number): number {
  return demand === 0 ? 1 : Math.min(1, actual / demand);
}

/**
 * Per-cell Liebig + burn. Thresholds come from `burnFactorsForSoil` (the
 * canonical 1.4x/0.25 N and 25x/1500kg P/K rules). Because burn is per cell,
 * a burnt half-field collapses
 * only its own `nutrientQuality` while the clean half is untouched — the
 * legacy whole-field mean applied one burn factor to every acre.
 */
export function nutrientCellTick(
  input: NutrientCellInput,
  totalDemandN: number,
  totalDemandP: number,
  totalDemandK: number,
): NutrientCellResult {
  const uptakeN = Math.min(
    input.demandN,
    input.nitrogenKgHa + input.mineralizedN,
  );
  const uptakeP = Math.min(input.demandP, input.phosphorusKgHa);
  const uptakeK = Math.min(input.demandK, input.potassiumKgHa);
  const sN = sufficiency(
    uptakeN + input.fixationN,
    input.demandN + input.fixationN,
  );
  const sP = sufficiency(uptakeP, input.demandP);
  const sK = sufficiency(uptakeK, input.demandK);
  // Single source: the grid kernel must use the same locked N/P/K burn
  // trigger, slope, floor and P/K absolute floor as the legacy/zonal scalar
  // path. Local 2.5x/10x constants previously made rulesets disagree.
  const burns = burnFactorsForSoil({
    soilNitrogenKgHa: input.nitrogenKgHa,
    soilPhosphorusKgHa: input.phosphorusKgHa,
    soilPotassiumKgHa: input.potassiumKgHa,
    totalNitrogen: totalDemandN,
    totalPhosphorus: totalDemandP,
    totalPotassium: totalDemandK,
  });
  return {
    uptakeN,
    uptakeP,
    uptakeK,
    nutrientQuality:
      Math.min(sN, sP, sK) *
      burns.burnFactor *
      burns.phosphorusBurn *
      burns.potassiumBurn,
    burnFactorN: burns.burnFactor,
    burnFactorP: burns.phosphorusBurn,
    burnFactorK: burns.potassiumBurn,
  };
}

/** Structured spray cell input exchanged between kernels callers. */
export interface SprayCellInput {
  /** Applied rate relative to label (1.0 = label). */
  readonly rateVsLabel: number;
  /** Nozzle/coverage factor 0..1.5 (overlap doubles locally). */
  readonly nozzleCoverage: number;
  /** Wind-drift retention 0..1 (1 = full deposit on target). */
  readonly driftRetention: number;
}

/** Structured spray cell result exchanged between kernels callers. */
export interface SprayCellResult {
  /** Deposit in x-label units. */
  readonly deposit: number;
  /** 0..SPRAY_DAMAGE_CAP tissue damage; nonzero only above the over-rate trigger. */
  readonly damage: number;
}

/**
 * Per-cell spray deposit. Deposit = rate x nozzle/coverage x drift
 * retention; tissue damage accrues only above 1.5x label, matching the
 * physical-quality `(1 - sprayDamage)` debit shape used in agronomy.ts.
 */
export function sprayDepositCell(input: SprayCellInput): SprayCellResult {
  const deposit =
    Math.max(0, input.rateVsLabel) *
    Math.max(0, input.nozzleCoverage) *
    Math.max(0, Math.min(1, input.driftRetention));
  // Single authority: the per-cell kernel must use the same trigger, slope and
  // cap as `sprayDamageForDeposit` so cell and zone paths cannot drift.
  const damage =
    deposit > SPRAY_OVER_RATE_TRIGGER
      ? Math.min(
          SPRAY_DAMAGE_CAP,
          (deposit - SPRAY_OVER_RATE_TRIGGER) * SPRAY_BURN_SLOPE,
        )
      : 0;
  return { deposit, damage };
}

/** Structured quality tick input exchanged between kernels callers. */
export interface QualityTickInput {
  readonly waterQuality: number;
  readonly nutrientQuality: number;
  readonly thermalQuality: number;
  readonly pestQuality: number;
  readonly physicalQuality: number;
  readonly managementQuality: number;
  /** GDD accrued this tick (thermal weight per 24 section 7.1). */
  readonly gddTick: number;
}

/** Clamps a tick quality sample to [0, 1]. */
export function clampQuality(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Accumulates one tick sample into per-cell running sums (thermal weighted by
 * tick GDD) plus the unweighted thermal sum and count the zero-GDD Night fallback needs.
 */
export function accumulateQualityTick(
  running: Record<string, number>,
  weight: Record<string, number>,
  input: QualityTickInput,
): void {
  running['water'] = (running['water'] ?? 0) + clampQuality(input.waterQuality);
  running['nutrient'] =
    (running['nutrient'] ?? 0) + clampQuality(input.nutrientQuality);
  running['thermal'] =
    (running['thermal'] ?? 0) +
    clampQuality(input.thermalQuality) * Math.max(0, input.gddTick);
  running['thermalUnweighted'] =
    (running['thermalUnweighted'] ?? 0) + clampQuality(input.thermalQuality);
  running['pest'] = (running['pest'] ?? 0) + clampQuality(input.pestQuality);
  running['physical'] =
    (running['physical'] ?? 0) + clampQuality(input.physicalQuality);
  running['management'] =
    (running['management'] ?? 0) + clampQuality(input.managementQuality);
  weight['plain'] = (weight['plain'] ?? 0) + 1;
  weight['thermal'] = (weight['thermal'] ?? 0) + Math.max(0, input.gddTick);
  weight['thermalCount'] = (weight['thermalCount'] ?? 0) + 1;
}

/**
 * Mean of one quality channel from a cell's running sums and tick weights.
 * Thermal uses its GDD weight and falls back to the unweighted mean when the
 * day carried no GDD; every other channel divides by the plain tick count.
 */
export function qualityChannelMean(
  channel: string,
  running: Record<string, number>,
  weight: Record<string, number>,
  plainW: number,
): number {
  const sum = running[channel] ?? 0;
  if (channel !== 'thermal') return sum / plainW;
  const thermalW = weight['thermal'] ?? 0;
  if (thermalW > 1e-9) return sum / thermalW;
  const thermalCount = weight['thermalCount'] ?? 0;
  return thermalCount > 0
    ? (running['thermalUnweighted'] ?? 0) / thermalCount
    : 0;
}

/** True when the thermal channel closed from the unweighted mean (no GDD). */
export function thermalFallbackUsed(weight: Record<string, number>): boolean {
  return (weight['thermal'] ?? 0) <= 1e-9 && (weight['thermalCount'] ?? 0) > 0;
}

/**
 * Closes the day for one cell: `Q_c = sum / weight`, `q_day = prod Q_c^s_c` with
 * sensitivities summing to 1; a zero thermal weight falls back to the unweighted mean.
 */
export function closeDayCell(
  running: Record<string, number>,
  weight: Record<string, number>,
  sensitivities: Record<string, number>,
): number {
  if ((weight['plain'] ?? 0) <= 0 && (weight['thermalCount'] ?? 0) <= 0) {
    return 1;
  }
  const plainW = Math.max(1e-9, weight['plain'] ?? 0);
  const channels = [
    'water',
    'nutrient',
    'thermal',
    'pest',
    'physical',
    'management',
  ];
  const sensitivityTotal = channels.reduce(
    (sum, channel) => sum + (sensitivities[channel] ?? 0),
    0,
  );
  if (Math.abs(sensitivityTotal - 1) > 1e-6) {
    throw new RangeError('quality sensitivities must sum to 1');
  }
  // Single implementation: close the channel means into the same geometric
  // product `qDayForCell` publishes, so the live close and the helper cannot
  // drift apart.
  const accumulators = {
    water: clampQuality(qualityChannelMean('water', running, weight, plainW)),
    nutrient: clampQuality(
      qualityChannelMean('nutrient', running, weight, plainW),
    ),
    thermal: clampQuality(
      qualityChannelMean('thermal', running, weight, plainW),
    ),
    pest: clampQuality(qualityChannelMean('pest', running, weight, plainW)),
    physical: clampQuality(
      qualityChannelMean('physical', running, weight, plainW),
    ),
    management: clampQuality(
      qualityChannelMean('management', running, weight, plainW),
    ),
  };
  const qDay = qDayForCell(accumulators, sensitivities);
  return Number.isFinite(qDay) ? qDay : 0;
}
