/** Phenology properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  type CropStage,
  dailyQualityProduct,
  gddForDay,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';

const STAGE_ORDER: Record<CropStage, number> = {
  planted: 0,
  emergence: 1,
  vegetative: 2,
  flowering: 3,
  grain_fill: 4,
  mature: 5,
  failed: 6,
};

const qualityValue = fc
  .integer({ min: 0, max: 1_000 })
  .map((value) => value / 1_000);
const sensitivityWeights = fc
  .tuple(
    fc.integer({ min: 1, max: 1_000 }),
    fc.integer({ min: 1, max: 1_000 }),
    fc.integer({ min: 1, max: 1_000 }),
    fc.integer({ min: 1, max: 1_000 }),
    fc.integer({ min: 1, max: 1_000 }),
    fc.integer({ min: 1, max: 1_000 }),
  )
  .map((weights) => {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    return [
      weights[0] / total,
      weights[1] / total,
      weights[2] / total,
      weights[3] / total,
      weights[4] / total,
      weights[5] / total,
    ] as const;
  });

// @lat: [[property-engine#Engine property tests#phenology properties]]
describe('phenology properties', () => {
  test('warmer days never accrue less GDD and crop stages never regress', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200 }),
        fc.integer({ min: -400, max: 400 }),
        fc.integer({ min: 0, max: 600 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 1, max: 10_000 }),
        (base, minimum, temperatureRange, warming, gdd, target) => {
          expect(
            gddForDay(
              base,
              minimum + warming / 10,
              minimum + warming / 10 + temperatureRange / 10,
            ),
          ).toBeGreaterThanOrEqual(
            gddForDay(base, minimum, minimum + temperatureRange / 10),
          );
          expect(
            STAGE_ORDER[stageForGdd(gdd + warming, target)],
          ).toBeGreaterThanOrEqual(STAGE_ORDER[stageForGdd(gdd, target)]);
        },
      ),
    );
  });

  test('valid daily quality inputs produce a bounded product', () => {
    fc.assert(
      fc.property(
        qualityValue,
        qualityValue,
        qualityValue,
        qualityValue,
        qualityValue,
        qualityValue,
        sensitivityWeights,
        (
          waterQuality,
          nutrientQuality,
          thermalQuality,
          pestQuality,
          physicalQuality,
          managementQuality,
          sensitivities,
        ) => {
          const quality = dailyQualityProduct({
            waterQuality,
            nutrientQuality,
            thermalQuality,
            pestQuality,
            physicalQuality,
            managementQuality,
            sensitivities,
          });
          expect(quality).toBeGreaterThanOrEqual(0);
          expect(quality).toBeLessThanOrEqual(1);
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(dailyQualityProduct).not.toBeAny();
expectTypeOf(gddForDay).not.toBeAny();
expectTypeOf(stageForGdd).not.toBeAny();
