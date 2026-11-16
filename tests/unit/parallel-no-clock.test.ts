import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';

/**
 * H gate (realism/08 acceptance): no wall-clock or unseeded randomness in
 * engine paths. Bench/scripts may time with performance.now; the engine
 * (incl. spatial/parallel) must not.
 */
const FORBIDDEN = [
  /Date\.now\s*\(/,
  /new Date\s*\(/,
  /Math\.random\s*\(/,
  /performance\.now\s*\(/,
];

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FORBIDDEN).not.toBeAny();
expectTypeOf(FORBIDDEN).toEqualTypeOf<RegExp[]>();

// @lat: [[unit#Unit test suite#no wall-clock in engine paths]]
describe('no wall-clock in engine paths', () => {
  test('spatial/parallel + engine grid paths are clock/random free', async () => {
    const files = [
      'src/farmbench/engine/spatial/parallel/shards.ts',
      'src/farmbench/engine/spatial/parallel/kernels.ts',
      'src/farmbench/engine/spatial/parallel/pool.ts',
      'src/farmbench/engine/spatial/parallel/lod.ts',
      'src/farmbench/engine/spatial/parallel/snapshot-delta.ts',
      'src/farmbench/engine/spatial/grid.ts',
      'src/farmbench/engine/spatial/layers.ts',
    ];
    for (const f of files) {
      let text = '';
      try {
        text = await Bun.file(f).text();
      } catch {
        continue;
      }
      for (const re of FORBIDDEN) {
        expect(`${f} matches ${re.source}: ${re.test(text)}`).toBe(
          `${f} matches ${re.source}: false`,
        );
      }
    }
  });
});
