/**
 * Pure per-cell kernels (spatial simulation — realism/02 section 2).
 *
 * Every kernel is a pure function of its scalar inputs: no RNG, no
 * `Math.random`, no wall-clock, no iteration order. Ports of the scalar
 * oracles with identical math at uniform input:
 *
 * - `waterCellTick` — `updateSoilWithFlux` (soil.ts) water branch, plus a
 * per-cell tile/drainage modifier raster and a compaction infiltration
 * penalty. At compaction 0 and tile factor 1 the arithmetic is the same
 * operation sequence as the scalar, so a uniform 1-zone field matches the
 * legacy scalar within float-summation epsilon (see EPSILON note below).
 * - `nutrientCellTick` — `applyCropNutrientUptake` (crop-nutrients.ts)
 * Liebig minimum + salt burn, evaluated **per cell**. This fixes the
 * whole-field mean bug (crop-nutrients.ts:210-216) where one hot mean
 * burned the entire field.
 * - `sprayDepositCell` — deposit = rate x nozzle x coverage x wind-drift;
 * `sprayDamage` when deposit exceeds 1.5x the label rate.
 * - `accumulateQualityTick` / `closeDayCell` — 24 section 7.1: tick samples
 * accumulate per cell and close to one `q_day` per cell at Night only.
 *
 * EPSILON: per-cell arithmetic is identical to the scalar oracle, so a
 * single cell matches bit-near (Float32 rounding of the same op sequence,
 * <= 1e-6 absolute on moistureKg-scale values). Field means additionally
 * accumulate summation-order error: for 162k cells expect relative error
 * <= 1e-6. The 1-zone equivalence test asserts absolute tolerance 1e-4 on
 * moistureMm and 1e-6 on quality channels.
 */

import { burnFactorsForSoil } from '../spatial-nutrients-spray-health.ts';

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
 * Per-cell soil water step. Same op sequence as `updateSoilWithFlux`:
 * capped infiltration, excess drainage, ET bounded by plant-available
 * water, clamp at wilting point. Drainage is accelerated by tile
 * (`drainage *= 1 + tile01`) and infiltration is penalised by compaction
 * (`infiltration *= 1 - 0.5 * compaction01`); both modifiers are 1.0/0.0
 * at uniform legacy input, reproducing the scalar exactly.
 */
export function waterCellTick(input: WaterCellInput): WaterCellResult {
  const tile = Math.max(0, Math.min(1, input.tile01));
  const compaction = Math.max(0, Math.min(1, input.compaction01));
  const rawInfiltrated = Math.min(input.precipMm, 50);
  const infiltrated = rawInfiltrated * (1 - 0.5 * compaction);
  const runoff = input.precipMm - infiltrated;
  const rawDrainage = Math.max(
    0,
    input.waterMm + infiltrated - input.fieldCapacityMm,
  );
  const drainage = rawDrainage * (1 + tile);
  const waterAfterDrain = input.waterMm + infiltrated - drainage;
  const et = Math.min(waterAfterDrain - input.wiltingPointMm, input.et0Mm);
  const evapotranspiration = Math.max(0, et);
  const waterMm = Math.max(
    input.wiltingPointMm,
    waterAfterDrain - evapotranspiration,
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
  /** 0..0.5 tissue damage; nonzero only above 1.5x label. */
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
  const damage = deposit > 1.5 ? Math.min(0.5, (deposit - 1.5) * 0.4) : 0;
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
 * Accumulates one tick sample into per-cell running sums. `weight` is 1
 * for every channel except thermal, which is weighted by tick GDD
 * (24 section 7.1). Call once per tick (M/A/E/N); call `closeDayCell`
 * once at the Night tick.
 *
 * Zero-GDD note: the GDD-weighted thermal sum is necessarily ~0 on a
 * zero-GDD day, so the Night fallback cannot recover the unweighted
 * thermal mean from it. The unweighted thermal sum + sample count ride
 * alongside (`running.thermalUnweighted`, `weight.thermalCount`)
 * for exactly that fallback; the six canonical channels are unchanged.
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
 * Closes the day for one cell: `Q_c = sum / weight`, `q_day = prod Q_c^s_c`
 * (24 section 7.1). Sensitivities must sum to 1. A zero thermal weight
 * (no GDD all day — e.g. a frozen March day for a base-10 crop) falls
 * back to the unweighted thermal mean from `thermalUnweighted` /
 * `thermalCount` (recorded by `accumulateQualityTick`), so Night always
 * produces a finite `q_day`. No unweighted samples at all degrades to 0.
 */
export function closeDayCell(
  running: Record<string, number>,
  weight: Record<string, number>,
  sensitivities: Record<string, number>,
): number {
  const plainW = Math.max(1e-9, weight['plain'] ?? 0);
  const thermalW = weight['thermal'] ?? 0;
  const thermalCount = weight['thermalCount'] ?? 0;
  const thermalUnweighted = running['thermalUnweighted'] ?? 0;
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
  let qDay = 1;
  for (const channel of channels) {
    const sum = running[channel] ?? 0;
    const mean =
      channel === 'thermal'
        ? thermalW > 1e-9
          ? sum / thermalW
          : thermalCount > 0
            ? thermalUnweighted / thermalCount
            : 0
        : sum / plainW;
    const sensitivity = sensitivities[channel] ?? 0;
    qDay *= clampQuality(mean) ** sensitivity;
  }
  return Number.isFinite(qDay) ? qDay : 0;
}

/** Default crop sensitivity weights (sum to 1; E owns agronomy, B owns mechanism). */
export const DEFAULT_SENSITIVITIES: Readonly<Record<string, number>> = {
  water: 0.25,
  nutrient: 0.2,
  thermal: 0.2,
  pest: 0.15,
  physical: 0.1,
  management: 0.1,
};
