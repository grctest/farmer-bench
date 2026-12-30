/**
 * Fixed-seed probe 2 — cell quality + rollup weighting (seed 1 constants).
 * Exercises qDayForCell / closeDayCell / accumulateQualityTick, then checks
 * whether qDayRollup and rollupZoneScalars weight by acreage rather than a
 * plain arithmetic mean, and that the rollup cache is memo-only.
 * Run: bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-02-rollup-weighted.seed1.ts
 */
import { qDayForCell, qDayRollup } from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  accumulateQualityTick,
  closeDayCell,
  DEFAULT_SENSITIVITIES,
} from '../../../../../src/farmbench/engine/spatial/kernels.ts';
import { rollupZoneScalars } from '../../../../../src/farmbench/engine/field-zones.ts';
import { zoneMean } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import {
  cachedZoneMean,
  createRollupCache,
  markRollupDirty,
  rollupCacheStats,
} from '../../../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import { allocFieldGrid } from '../../../../../src/farmbench/engine/spatial/layers.ts';

// --- Cell quality: bounded, geometric, GDD-weighted ---------------------
const highGddAcc = {
  water: 1,
  nutrient: 1,
  thermal: 0.4,
  thermalUnweighted: 0.4,
  pest: 1,
  physical: 1,
  management: 1,
};
const highGddW = { plain: 1, thermal: 100, thermalCount: 1 };
const lowGddW = { plain: 1, thermal: 1, thermalCount: 1 };
const boundedAcc = { ...highGddAcc, water: 5, nutrient: -2, thermal: 0.4 };
const qDayForCellValue = qDayForCell({
  water: 1,
  nutrient: 1,
  thermal: 0.4,
  pest: 1,
  physical: 1,
  management: 1,
} as any);
const qDayFromHighGdd = closeDayCell(highGddAcc, highGddW, {
  ...DEFAULT_SENSITIVITIES,
});
const qDayFromLowGdd = closeDayCell(highGddAcc, lowGddW, {
  ...DEFAULT_SENSITIVITIES,
});

// Two ticks, same thermal quality (0.4) but different GDD: the GDD-weighted
// mean must stay below the plain average of (1.0, 0.4) = 0.7 because the
// 0.4 sample carries far more weight.
const running: Record<string, number> = {};
const weight: Record<string, number> = {};
accumulateQualityTick(running, weight, {
  waterQuality: 1,
  nutrientQuality: 1,
  thermalQuality: 1,
  pestQuality: 1,
  physicalQuality: 1,
  managementQuality: 1,
  gddTick: 1,
});
accumulateQualityTick(running, weight, {
  waterQuality: 1,
  nutrientQuality: 1,
  thermalQuality: 0.4,
  pestQuality: 1,
  physicalQuality: 1,
  managementQuality: 1,
  gddTick: 99,
});
const gddWeightedThermalMean = running['thermal']! / weight['thermal']!;
const plainThermalMean = running['thermalUnweighted']! / weight['thermalCount']!;

// Sensitivity guard: weights must sum to 1.
let sensitivityGuard = 'no-throw';
try {
  qDayForCell(
    {
      water: 1,
      nutrient: 1,
      thermal: 1,
      pest: 1,
      physical: 1,
      management: 1,
    } as any,
    { water: 0.9 } as any,
  );
} catch (error) {
  sensitivityGuard = (error as Error).constructor.name;
}

// --- Zone rollup: unequal zones (90 ac low quality, 10 ac high quality) --
const cellsByZone = {
  'Z-BIG': [0.2, 0.2, 0.2],
  'Z-SMALL': [1.0, 1.0, 1.0],
};
const zoneAcres = { 'Z-BIG': 90, 'Z-SMALL': 10 };
const rollup = qDayRollup({ cellsByZone, zoneAcres });
const arithmeticMean = (0.2 + 1.0) / 2;
const expectedWeighted = (0.2 * 90 + 1.0 * 10) / 100;

// --- rollupZoneScalars: unequal zones -----------------------------------
const scalarRollup = rollupZoneScalars([
  { id: 'Z-BIG', acres: 90, yieldPotentialPct: 100, pestLevel: 0.2 },
  { id: 'Z-SMALL', acres: 10, yieldPotentialPct: 100, pestLevel: 1.0 },
] as any);

// --- Rollup cache: memo-only, cannot change the value --------------------
const grid = allocFieldGrid('F-CACHE', 20, 20, 1, {
  nitrogenKgHa: 50,
  phosphorusKgHa: 20,
  potassiumKgHa: 120,
  ph: 6.5,
  organicMatterPct: 3,
  moistureMm: 100,
  fieldCapacityMm: 180,
  wiltingPointMm: 70,
} as any);
grid.layers.moistureMm.fill(120);
const strips = [{ startRow: 0, startCol: 0, rows: 2, cols: 20 }];
const fresh = zoneMean(grid, 'moistureMm', strips);
const cache = createRollupCache();
const first = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const second = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const versionBefore = cache.version;
markRollupDirty(cache, 'probe');
const afterBump = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);

console.log(
  JSON.stringify(
    {
      cellQuality: {
        qDayForCellValue,
        qDayForCellBounded: qDayForCellValue >= 0 && qDayForCellValue <= 1,
        qDayFromHighGdd,
        qDayFromLowGdd,
        gddWeightedThermalMean,
        plainThermalMean,
        gddWeightedBelowPlain: gddWeightedThermalMean < plainThermalMean,
        sensitivityGuard,
      },
      zoneMeans: {
        rollup,
        arithmeticMeanOfZoneMeans: arithmeticMean,
        expectedAcreWeighted: expectedWeighted,
        fieldMatchesAcreWeighted:
          Math.abs(rollup.field - expectedWeighted) < 1e-9,
        fieldIsNotArithmeticMean: Math.abs(rollup.field - arithmeticMean) > 1e-6,
        smallZoneDidNotDominate: rollup.field < 0.5,
      },
      zoneScalars: {
        pestLevel: scalarRollup.pestLevel,
        expectedAcreWeighted: (0.2 * 90 + 1.0 * 10) / 100,
        weighted: Math.abs((scalarRollup.pestLevel ?? 0) - 0.28) < 1e-9,
      },
      rollupCache: {
        fresh,
        first,
        second,
        matchFresh: first === fresh && second === fresh,
        hitCount: cache.hits,
        versionBefore,
        versionAfter: cache.version,
        afterBumpMatchesFresh: afterBump === fresh,
        stats: rollupCacheStats(cache),
      },
    },
    null,
    2,
  ),
);
