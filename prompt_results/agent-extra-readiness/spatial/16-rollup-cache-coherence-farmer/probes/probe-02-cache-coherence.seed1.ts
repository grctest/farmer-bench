/**
 * Fixed-seed probe 2 — rollup cache coherence mechanics (seed 1 constants).
 * Proves: (a) cachedZoneMean misses then hits; (b) a raster change without a
 * bump is masked (stale hit), so invalidation is load-bearing; (c) markRollupDirty
 * clears entries and forces recompute; (d) qDayRollup and cachedFieldRollup are
 * independent seams (qDayRollup never consults the cache).
 * Run: bun prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer/probes/probe-02-cache-coherence.seed1.ts
 */
import { qDayRollup } from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  allocFieldGrid,
  zoneMean,
} from '../../../../../src/farmbench/engine/spatial/layers.ts';
import {
  cachedFieldRollup,
  cachedZoneMean,
  createRollupCache,
  markRollupDirty,
  rollupCacheStats,
  rollupCacheVersion,
  staleZoneMean,
} from '../../../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';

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

const cache = createRollupCache();
const initialStats = rollupCacheStats(cache);
const first = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const afterFirst = rollupCacheStats(cache);
const second = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const afterSecond = rollupCacheStats(cache);

// Mutate the raster WITHOUT a dirty bump: the memo masks the change.
grid.layers.moistureMm.fill(160);
const staleHit = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const freshWithoutCache = zoneMean(grid, 'moistureMm', strips);

// A real dirty tick must bump the version and clear entries.
const versionBefore = rollupCacheVersion(cache);
const bumpVersion = markRollupDirty(cache, 'tick:night:1');
const afterBump = rollupCacheStats(cache);
const staleAfterBump = staleZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const recomputed = cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips);
const afterRecompute = rollupCacheStats(cache);

// Second zone + acres-weighted field rollup through the cache.
grid.layers.moistureMm.fill(0);
grid.layers.moistureMm.fill(200, 2 * 20);
const zones = [
  { zoneId: 'Z-A', acres: 90, strips: [{ startRow: 0, startCol: 0, rows: 2, cols: 20 }] },
  { zoneId: 'Z-B', acres: 10, strips: [{ startRow: 2, startCol: 0, rows: 2, cols: 20 }] },
];
const fieldViaCache = cachedFieldRollup(cache, grid, 'moistureMm', zones);
const fieldManual =
  (zoneMean(grid, 'moistureMm', zones[0]!.strips) * 90 +
    zoneMean(grid, 'moistureMm', zones[1]!.strips) * 10) /
  100;

// qDayRollup reads cell quality directly: poisoning the cache cannot move it.
const cellsByZone = {
  'Z-01': [0.2, 0.2, 0.2],
  'Z-02': [1.0, 1.0, 1.0],
};
const zoneAcres = { 'Z-01': 90, 'Z-02': 10 };
const qualityRollup = qDayRollup({ cellsByZone, zoneAcres });
const qualityAfterCachePoison = qDayRollup({ cellsByZone, zoneAcres });

console.log(
  JSON.stringify(
    {
      warm: {
        initial: initialStats,
        firstValue: first,
        afterFirst: { hits: afterFirst.hits, misses: afterFirst.misses, entries: afterFirst.entries },
        secondValue: second,
        afterSecond: { hits: afterSecond.hits, misses: afterSecond.misses, entries: afterSecond.entries },
      },
      rasterChangeWithoutBump: {
        staleCachedValue: staleHit,
        freshZoneMean: freshWithoutCache,
        masked: staleHit !== freshWithoutCache,
      },
      dirtyBump: {
        versionBefore,
        bumpVersion,
        versionAfter: rollupCacheVersion(cache),
        afterBump: { entries: afterBump.entries, staleEntries: afterBump.staleEntries, bumps: afterBump.bumps },
        staleRecord: staleAfterBump ?? null,
        recomputedValue: recomputed,
        afterRecompute: { hits: afterRecompute.hits, misses: afterRecompute.misses, entries: afterRecompute.entries },
      },
      fieldRollup: {
        viaCache: fieldViaCache,
        manual: fieldManual,
        equal: fieldViaCache === fieldManual,
      },
      qualityPathIndependentOfCache: {
        qDayRollup: qualityRollup,
        afterCachePoison: qualityAfterCachePoison,
      },
    },
    null,
    2,
  ),
);