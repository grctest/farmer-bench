/** H determinism across worker counts. */
import { describe, expect, test } from 'bun:test';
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
    for (let i = 0; i < r.length; i += 1) {
      r[i] = uniform(
        'h-seed',
        i % 2 === 0 ? 'grid.soil' : 'grid.weather_noise',
        1,
        `t|field-${f}|chunk-${i % 8}`,
        i % 997,
      );
    }
  }
  const herd = new Float64Array(256);
  for (let i = 0; i < herd.length; i += 1) {
    herd[i] =
      50 +
      uniform('h-seed', 'herd.individual', 1, `t|herd-0|head-${i}`, 0) * 600;
  }
  return { rasters, herd, cells, layers };
}

describe('H determinism across worker counts', () => {
  test('0/1/2/4/8 workers agree (1 vs 2 vs 4 vs 8 + fallback)', async () => {
    const { rasters, herd, cells, layers } = fixtures();
    const input = { rasters, layers, herd, cellsPerField: cells };
    const ref = nightCloseSync(input).value;
    const inline = nightCloseShardedInline(input).value;
    expect(checksumScalar(inline)).toBe(checksumScalar(ref));
    for (const w of [1, 2, 4, 8]) {
      const r = await nightCloseParallel(input, w);
      expect(checksumScalar(r.value)).toBe(checksumScalar(ref));
    }
    // Untouched by worker count: direct reference equals sync.
    expect(
      checksumScalar(referenceNightClose(rasters, layers, herd, cells)),
    ).toBe(checksumScalar(ref));
  });

  test('auto-LOD never silent + snapshot delta round-trips', () => {
    const d = decideLOD({
      base1mCells: 324_000,
      layers: 12,
      requestedCellM: 1,
      maxGridMB: 8,
    });
    expect(d.degraded).toBe(true);
    expect(d.cellM).toBe(5);
    expect(d.warning).toContain('LOD guard');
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
