/** §H/H3 persistent pool determinism (pool on/off + --workers=0 fallback). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  nightCloseParallel,
  PersistentNightClosePool,
} from '../../scripts/bench/parallel-workers.ts';
import { uniform } from '../../src/farmbench/core/rng.ts';
import { checksumScalar } from '../../src/farmbench/engine/spatial/parallel/kernels.ts';
import {
  nightCloseShardedInline,
  nightCloseSync,
} from '../../src/farmbench/engine/spatial/parallel/pool.ts';

/** Small deterministic fixtures. */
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
        'pool-seed',
        cellIndex % 2 === 0 ? 'grid.soil' : 'grid.weather_noise',
        1,
        `p|field-${f}|chunk-${cellIndex % 8}`,
        cellIndex % 997,
      );
    }
  }
  const herd = new Float64Array(256);
  for (let headIndex = 0; headIndex < herd.length; headIndex += 1) {
    herd[headIndex] =
      50 +
      uniform(
        'pool-seed',
        'herd.individual',
        1,
        `p|herd-0|head-${headIndex}`,
        0,
      ) *
        600;
  }
  return { rasters, herd, cells, layers };
}

// @lat: [[unit#Unit test suite#persistent pool determinism]]
describe('persistent pool determinism', () => {
  test('--workers=0 fallback is bit-identical to inline/sharded paths', async () => {
    const { rasters, herd, cells, layers } = fixtures();
    const input = { rasters, layers, herd, cellsPerField: cells };
    const ref = nightCloseSync(input).value;
    expect(checksumScalar(nightCloseShardedInline(input).value)).toBe(
      checksumScalar(ref),
    );
    const one = await nightCloseParallel(input, 1);
    expect(checksumScalar(one.value)).toBe(checksumScalar(ref));
    const pool0 = new PersistentNightClosePool(0);
    expect(checksumScalar((await pool0.run(input)).value)).toBe(
      checksumScalar(ref),
    );
    await pool0.close();
  });

  test('persistent pool on/off agree across ticks (reused workers)', async () => {
    const { rasters, herd, cells, layers } = fixtures();
    const input = { rasters, layers, herd, cellsPerField: cells };
    const ref = nightCloseSync(input).value;
    const pool = new PersistentNightClosePool(4);
    for (let tick = 0; tick < 3; tick += 1) {
      const poolResult = await pool.run(input);
      expect(checksumScalar(poolResult.value)).toBe(checksumScalar(ref));
      expect(poolResult.workers).toBe(4);
      expect(poolResult.fallback).toBe(false);
    }
    await pool.close();
    // Close is idempotent; run-after-close throws.
    await pool.close();
    await expect(pool.run(input)).rejects.toThrow('pool is closed');
  });

  test('persistent pool matches one-shot threads at several counts', async () => {
    const { rasters, herd, cells, layers } = fixtures();
    const input = { rasters, layers, herd, cellsPerField: cells };
    const ref = nightCloseSync(input).value;
    for (const w of [2, 4]) {
      const oneShot = await nightCloseParallel(input, w);
      expect(checksumScalar(oneShot.value)).toBe(checksumScalar(ref));
      const pool = new PersistentNightClosePool(w);
      const reused = await pool.run(input);
      expect(checksumScalar(reused.value)).toBe(checksumScalar(ref));
      await pool.close();
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PersistentNightClosePool).not.toBeAny();
expectTypeOf(checksumScalar).not.toBeAny();
expectTypeOf(nightCloseParallel).not.toBeAny();
expectTypeOf(nightCloseShardedInline).not.toBeAny();
expectTypeOf(nightCloseSync).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
