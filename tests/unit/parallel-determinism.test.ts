/** H determinism across worker counts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { nightCloseParallel } from '../../scripts/bench/parallel-workers.ts';
import { uniform } from '../../src/farmbench/core/rng.ts';
import {
  checksumScalar,
  referenceNightClose,
} from '../../src/farmbench/engine/spatial/parallel/kernels.ts';
import { decideLOD } from '../../src/farmbench/engine/spatial/parallel/lod.ts';
import {
  nightCloseShardedInline,
  nightCloseSync,
} from '../../src/farmbench/engine/spatial/parallel/pool.ts';
import {
  computeDirtyChunks,
  decodeDelta,
  encodeDelta,
} from '../../src/farmbench/engine/spatial/parallel/snapshot-delta.ts';

/** Fixtures. */
function fixtures() {
  const cells = 8192;
  const layers = 3;
  const rasters = [
    new Float32Array(cells * layers),
    new Float32Array(cells * layers),
  ];
  for (const [f, r] of rasters.entries()) {
    for (let cellIndex = 0; cellIndex < r.length; cellIndex += 1) {
      r[cellIndex] = uniform(
        'h-seed',
        cellIndex % 2 === 0 ? 'grid.soil' : 'grid.weather_noise',
        1,
        `t|field-${f}|chunk-${cellIndex % 8}`,
        cellIndex % 997,
      );
    }
  }
  const herd = new Float64Array(256);
  for (let headIndex = 0; headIndex < herd.length; headIndex += 1) {
    herd[headIndex] =
      50 +
      uniform('h-seed', 'herd.individual', 1, `t|herd-0|head-${headIndex}`, 0) *
        600;
  }
  return { rasters, herd, cells, layers };
}

// @lat: [[unit#Unit test suite#H determinism across worker counts]]
describe('H determinism across worker counts', () => {
  test('0/1/2/4/8 workers agree (1 vs 2 vs 4 vs 8 + fallback)', async () => {
    const { rasters, herd, cells, layers } = fixtures();
    const input = { rasters, layers, herd, cellsPerField: cells };
    const ref = nightCloseSync(input).value;
    const inline = nightCloseShardedInline(input).value;
    expect(checksumScalar(inline)).toBe(checksumScalar(ref));
    for (const w of [1, 2, 4, 8]) {
      const parallelResult = await nightCloseParallel(input, w);
      expect(checksumScalar(parallelResult.value)).toBe(checksumScalar(ref));
    }
    // Untouched by worker count: direct reference equals sync.
    expect(
      checksumScalar(referenceNightClose(rasters, layers, herd, cells)),
    ).toBe(checksumScalar(ref));
  });

  test('auto-LOD never silent + snapshot delta round-trips', () => {
    const lodDecision = decideLOD({
      base1mCells: 324_000,
      layers: 12,
      requestedCellM: 1,
      maxGridMB: 8,
    });
    expect(lodDecision.degraded).toBe(true);
    expect(lodDecision.cellM).toBe(5);
    expect(lodDecision.warning).toContain('LOD guard');
    const ok = decideLOD({
      base1mCells: 100,
      layers: 3,
      requestedCellM: 1,
      maxGridMB: 256,
    });
    expect(ok.degraded).toBe(false);
    expect(ok.warning).toBeNull();

    const base = new Float32Array(4096 * 2).fill(0.25);
    const curr = base.slice();
    curr[5] = 0.75;
    curr[5000] = 0.5;
    const dirty = computeDirtyChunks(base, curr, 4096);
    expect(dirty).toEqual([0, 1]);
    const delta = encodeDelta(curr, dirty, 4096);
    expect(delta.dirtyChunks).toEqual([0, 1]);
    expect(decodeDelta(base, delta)).toEqual(curr);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(checksumScalar).not.toBeAny();
expectTypeOf(computeDirtyChunks).not.toBeAny();
expectTypeOf(decideLOD).not.toBeAny();
expectTypeOf(decodeDelta).not.toBeAny();
expectTypeOf(encodeDelta).not.toBeAny();
expectTypeOf(nightCloseParallel).not.toBeAny();
expectTypeOf(nightCloseShardedInline).not.toBeAny();
expectTypeOf(nightCloseSync).not.toBeAny();
expectTypeOf(referenceNightClose).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
