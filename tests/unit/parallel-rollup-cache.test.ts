/** §H/H1 roll-up cache correctness + H5 LOD enforcement. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  allocFieldGrid,
  fieldRollup,
  zoneMean,
} from '../../src/farmbench/engine/spatial/layers.ts';
import {
  enforceLOD,
  lodBriefingWarning,
} from '../../src/farmbench/engine/spatial/parallel/lod.ts';
import {
  cachedFieldRollup,
  cachedZoneMean,
  createRollupCache,
  globalRollupCache,
  markRollupDirty,
  notifyZoneCommits,
  rollupCacheStats,
  rollupCacheVersion,
} from '../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';

/** Builds a 4x4-cell field with a nitrogen gradient. */
function fixture() {
  const field = allocFieldGrid('field-0', 4, 4, 1, {
    nitrogenKgHa: 10,
    phosphorusKgHa: 5,
    potassiumKgHa: 5,
    ph: 7,
    organicMatterPct: 3,
    moistureMm: 20,
    fieldCapacityMm: 30,
    wiltingPointMm: 10,
  });
  const nitrogen = field.layers.nitrogenKgHa;
  for (let cellIndex = 0; cellIndex < nitrogen.length; cellIndex += 1)
    nitrogen[cellIndex] = 10 + cellIndex;
  const left = [{ startRow: 0, startCol: 0, rows: 4, cols: 2 }];
  const right = [{ startRow: 0, startCol: 2, rows: 4, cols: 2 }];
  return { field, left, right };
}

// @lat: [[unit#Unit test suite#roll-up cache (dirty-version)]]
describe('roll-up cache (dirty-version)', () => {
  test('cached zone mean equals recompute, then hits without rescan', () => {
    const { field, left } = fixture();
    const cache = createRollupCache();
    const fresh = zoneMean(field, 'nitrogenKgHa', left);
    const first = cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-left', left);
    expect(first).toBe(fresh);
    const stats1 = rollupCacheStats(cache);
    expect(stats1.misses).toBe(1);
    expect(stats1.hits).toBe(0);
    const second = cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-left', left);
    expect(second).toBe(fresh);
    expect(rollupCacheStats(cache).hits).toBe(1);
  });

  test('dirty bump forces exactly one recompute with the new value', () => {
    const { field, left, right } = fixture();
    const cache = createRollupCache();
    const before = cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-left', left);
    // Mutate the raster, then bump: cached value must track recompute.
    field.layers.nitrogenKgHa[0] = 1000;
    const recomputed = zoneMean(field, 'nitrogenKgHa', left);
    expect(recomputed).not.toBe(before);
    const v0 = rollupCacheVersion(cache);
    markRollupDirty(cache, 'test-mutation');
    expect(rollupCacheVersion(cache)).toBe(v0 + 1);
    const after = cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-left', left);
    expect(after).toBe(recomputed);
    // Untouched zone still recomputes once at the new version, then hits.
    const rFresh = zoneMean(field, 'nitrogenKgHa', right);
    expect(cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-right', right)).toBe(
      rFresh,
    );
    expect(cachedZoneMean(cache, field, 'nitrogenKgHa', 'z-right', right)).toBe(
      rFresh,
    );
    expect(rollupCacheStats(cache).hits).toBeGreaterThanOrEqual(1);
  });

  test('cached field roll-up equals acres-weighted recompute', () => {
    const { field, left, right } = fixture();
    const cache = createRollupCache();
    const zones = [
      { zoneId: 'z-left', acres: 1, strips: left },
      { zoneId: 'z-right', acres: 3, strips: right },
    ] as const;
    const got = cachedFieldRollup(cache, field, 'nitrogenKgHa', zones);
    const want = fieldRollup(
      [
        zoneMean(field, 'nitrogenKgHa', left),
        zoneMean(field, 'nitrogenKgHa', right),
      ],
      [1, 3],
    );
    expect(got).toBe(want);
    // Second call at the same version is all hits.
    const hitsBefore = rollupCacheStats(cache).hits;
    expect(cachedFieldRollup(cache, field, 'nitrogenKgHa', zones)).toBe(want);
    expect(rollupCacheStats(cache).hits).toBeGreaterThan(hitsBefore);
  });

  test('scheduler hook bumps only on real commits', () => {
    const before = rollupCacheStats(globalRollupCache).bumps;
    notifyZoneCommits(0);
    expect(rollupCacheStats(globalRollupCache).bumps).toBe(before);
    notifyZoneCommits(2);
    expect(rollupCacheStats(globalRollupCache).bumps).toBe(before + 1);
  });
});

// @lat: [[unit#Unit test suite#LOD enforcement (briefing warning live)]]
describe('LOD enforcement (briefing warning live)', () => {
  test('degraded decision always carries a briefing warning', () => {
    const { decision, briefingWarning, mustWarn } = enforceLOD({
      base1mCells: 324_000,
      layers: 12,
      requestedCellM: 1,
      maxGridMB: 8,
    });
    expect(decision.degraded).toBe(true);
    expect(decision.cellM).toBe(5);
    expect(mustWarn).toBe(true);
    expect(briefingWarning).not.toBeNull();
    expect(briefingWarning).toContain('LOD guard');
    expect(lodBriefingWarning(decision)).toBe(briefingWarning);
  });

  test('fitting budget is silent (null warning)', () => {
    const { decision, briefingWarning, mustWarn } = enforceLOD({
      base1mCells: 100,
      layers: 3,
      requestedCellM: 1,
      maxGridMB: 256,
    });
    expect(decision.degraded).toBe(false);
    expect(mustWarn).toBe(false);
    expect(briefingWarning).toBeNull();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(allocFieldGrid).not.toBeAny();
expectTypeOf(cachedFieldRollup).not.toBeAny();
expectTypeOf(cachedZoneMean).not.toBeAny();
expectTypeOf(createRollupCache).not.toBeAny();
expectTypeOf(enforceLOD).not.toBeAny();
expectTypeOf(fieldRollup).not.toBeAny();
expectTypeOf(globalRollupCache).not.toBeAny();
expectTypeOf(lodBriefingWarning).not.toBeAny();
expectTypeOf(markRollupDirty).not.toBeAny();
expectTypeOf(notifyZoneCommits).not.toBeAny();
expectTypeOf(rollupCacheStats).not.toBeAny();
expectTypeOf(rollupCacheVersion).not.toBeAny();
expectTypeOf(zoneMean).not.toBeAny();
