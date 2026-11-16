/** Nutrient demand curves. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { poundsPerAcreToKilogramsPerHectare } from '../../../src/farmbench/core/units.ts';
import {
  betaUptakePeak,
  cropNutrientRemovalKgHa,
  cropPotentialNutrientUptakeKgHa,
  cropUptakeBaseline,
  cropUptakeShapes,
  cumulativeBetaUptake,
  nutrientDemandForGddInterval,
} from '../../../src/farmbench/engine/nutrient-demand.ts';

// @lat: [[unit-engine#Engine unit tests#nutrient demand curves]]
describe('nutrient demand curves', () => {
  test('computes a normalized beta cumulative distribution', () => {
    const shape = { alpha: 2, beta: 3 };
    expect(cumulativeBetaUptake(0, shape)).toBe(0);
    expect(cumulativeBetaUptake(0.5, shape)).toBeCloseTo(0.6875, 12);
    expect(cumulativeBetaUptake(1, shape)).toBe(1);
    expect(cumulativeBetaUptake(0.5, { alpha: 3.2, beta: 3.2 })).toBeCloseTo(
      0.5,
      12,
    );
  });

  test('allocates seasonal uptake by thermal-time intervals', () => {
    const shape = { alpha: 3.5, beta: 2.5 };
    const first = nutrientDemandForGddInterval(200, 0, 500, 1000, shape);
    const second = nutrientDemandForGddInterval(200, 500, 1000, 1000, shape);
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(0);
    expect(first + second).toBeCloseTo(200, 10);
    expect(nutrientDemandForGddInterval(200, 1000, 1100, 1000, shape)).toBe(0);
    expect(betaUptakePeak(shape)).toBeCloseTo(0.625, 12);
  });

  test('provides supplied shapes and gross uptake baselines for crops', () => {
    expect(cropUptakeShapes('corn_early')).toEqual(cropUptakeShapes('corn'));
    for (const cropId of [
      'corn',
      'corn_early',
      'soybean',
      'winter_wheat',
      'oats',
      'sorghum',
      'sunflower',
      'canola',
      'pumpkin',
      'dry_bean',
      'barley',
      'potato',
      'sugar_beet',
      'alfalfa',
      'cover_mix',
    ]) {
      expect(cropUptakeShapes(cropId)).not.toBeNull();
    }
    expect(cropUptakeShapes('cover_mix')?.nitrogen).toEqual({
      alpha: 2.2,
      beta: 3.5,
    });
    expect(
      cropUptakeBaseline('soybean')?.includesBiologicalNitrogenFixation,
    ).toBe(true);
    expect(
      cropUptakeBaseline('cover_mix')?.returnsToOrganicPoolAtTermination,
    ).toBe(true);
    expect(cropUptakeBaseline('corn_early')).toEqual(
      cropUptakeBaseline('corn'),
    );
    expect(cropPotentialNutrientUptakeKgHa('corn', 'phosphorus')).toBeCloseTo(
      112 * 0.4364,
      10,
    );
    expect(
      cropPotentialNutrientUptakeKgHa('corn', 'potassium', 0.5),
    ).toBeCloseTo(224 * 0.8302 * 0.5, 10);
  });

  test('matches canonical soybean nitrogen removal at harvested yield', () => {
    const removal = cropNutrientRemovalKgHa({
      cropId: 'soybean',
      harvestedYieldPerAcre: 60,
      yieldUnit: 'bu',
    });

    expect(removal?.nitrogenKgHa).toBeCloseTo(
      poundsPerAcreToKilogramsPerHectare(60 * 0.5),
      10,
    );
  });

  test('rejects invalid beta parameters, intervals, and seasonal uptake', () => {
    expect(() => cumulativeBetaUptake(0.5, { alpha: 1, beta: 2 })).toThrow(
      RangeError,
    );
    expect(() => cumulativeBetaUptake(1.1, { alpha: 2, beta: 2 })).toThrow(
      RangeError,
    );
    expect(() =>
      nutrientDemandForGddInterval(1, 2, 1, 10, { alpha: 2, beta: 2 }),
    ).toThrow(RangeError);
    expect(() =>
      nutrientDemandForGddInterval(-1, 0, 1, 10, { alpha: 2, beta: 2 }),
    ).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(betaUptakePeak).not.toBeAny();
expectTypeOf(cropNutrientRemovalKgHa).not.toBeAny();
expectTypeOf(cropPotentialNutrientUptakeKgHa).not.toBeAny();
expectTypeOf(cropUptakeBaseline).not.toBeAny();
expectTypeOf(cropUptakeShapes).not.toBeAny();
expectTypeOf(cumulativeBetaUptake).not.toBeAny();
expectTypeOf(nutrientDemandForGddInterval).not.toBeAny();
expectTypeOf(poundsPerAcreToKilogramsPerHectare).not.toBeAny();
