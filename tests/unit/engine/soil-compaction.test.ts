/** Soil compaction pricing (split from `soil-planting-rewards.test.ts` for the file-size gate). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { compactionUplift } from '../../../src/farmbench/engine/soil.ts';

// @lat: [[unit-engine#Engine unit tests#compaction]]
describe('compaction', () => {
  test('heavy implement on saturated ground uplifts more; lanes confine it', () => {
    const heavyWet = compactionUplift({
      implementWeightKg: 8000,
      tyrePressureKpa: 180,
      saturation: 0.9,
    });
    const lightWet = compactionUplift({
      implementWeightKg: 2500,
      tyrePressureKpa: 100,
      saturation: 0.9,
    });
    expect(heavyWet).toBeGreaterThan(lightWet);
    const laned = compactionUplift({
      implementWeightKg: 8000,
      tyrePressureKpa: 180,
      trafficLaneId: 'tramline-a',
      saturation: 0.9,
    });
    expect(laned).toBeLessThan(heavyWet);
    const dry = compactionUplift({
      implementWeightKg: 8000,
      tyrePressureKpa: 180,
      saturation: 0.5,
    });
    expect(dry).toBeLessThan(heavyWet);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(compactionUplift).not.toBeAny();
