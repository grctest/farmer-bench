/** Grain drying. */
import { describe, expect, test } from 'bun:test';
import {
  dryingCostCents,
  estimateDrying,
  safeStorageMoisture,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';

describe('grain drying', () => {
  test('preserves dry matter while shrinking wet bushels to target moisture', () => {
    const estimate = estimateDrying(100, 20, 15, 8);
    expect(estimate.outputQuantityBu).toBeCloseTo(80 / 0.85, 10);
    expect(estimate.shrinkBushels).toBeCloseTo(
      100 - estimate.outputQuantityBu,
      10,
    );
    expect(estimate.outputQuantityBu * 0.85).toBeCloseTo(80, 10);
    expect(estimate.moisturePointsRemoved).toBe(5);
    expect(estimate.dryingCostCents).toBe(800);
    expect(estimate.dryingHours).toBe(0.2);
    expect(estimate.fuelGallons).toBe(10);
  });

  test('does not charge or shrink grain already at safe moisture', () => {
    const estimate = estimateDrying(100, 14, 15, 8);
    expect(estimate.outputQuantityBu).toBe(100);
    expect(estimate.shrinkBushels).toBe(0);
    expect(estimate.targetMoisturePct).toBe(14);
    expect(estimate.dryingCostCents).toBe(0);
    expect(estimate.dryingHours).toBe(0);
    expect(estimate.fuelGallons).toBe(0);
  });

  test('allows empty lots and validates drying inputs', () => {
    expect(estimateDrying(0, 20, 15, 8).outputQuantityBu).toBe(0);
    expect(() => estimateDrying(-1, 20, 15, 8)).toThrow(RangeError);
    expect(() => estimateDrying(10, 101, 15, 8)).toThrow(RangeError);
    expect(() => estimateDrying(10, 20, 15, -1)).toThrow(RangeError);
    expect(() => estimateDrying(10, 14, 15, -1)).toThrow(RangeError);
    expect(() => estimateDrying(1e308, 100, 0, 8)).toThrow(RangeError);
  });

  test('rejects invalid drying cost, storage moisture, and spoilage inputs', () => {
    expect(() => dryingCostCents(10, 1.5)).toThrow(RangeError);
    expect(() => safeStorageMoisture(-1, 15)).toThrow(RangeError);
    expect(() => wetBinSpoilageBu(100, 2, 1.1)).toThrow(RangeError);
  });
});
