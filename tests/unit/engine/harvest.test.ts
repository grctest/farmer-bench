/** Harvest quality. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  drydownMoisture,
  harvestGrade,
  harvestToInventory,
  moistureDiscountCents,
} from '../../../src/farmbench/engine/harvest.ts';

// @lat: [[unit-engine#Engine unit tests#harvest quality]]
describe('harvest quality', () => {
  test('drydown respects the moisture floor without rewetting dry grain', () => {
    expect(drydownMoisture(20, 10, 0.5)).toBe(15);
    expect(drydownMoisture(9, 10, 0.5)).toBe(8);
    expect(drydownMoisture(6, 10, 0.5)).toBe(6);
  });

  test('grades moisture and test weight at their stated thresholds', () => {
    expect(harvestGrade(16, 54, 15.5, 54)).toBe('high moisture');
    expect(harvestGrade(15.5, 53.9, 15.5, 54)).toBe('light test weight');
    expect(harvestGrade(15.5, 58, 15.5, 54)).toBe('US No. 1');
    expect(harvestGrade(15.5, 56, 15.5, 54)).toBe('US No. 2');
  });

  test('moisture discounts apply only above the standard', () => {
    expect(moistureDiscountCents(1000, 15, 15.5)).toBe(0);
    expect(moistureDiscountCents(1000, 16.5, 15.5)).toBe(20);
  });

  test('harvest lots preserve zero-yield outcomes and validate quality values', () => {
    const empty = harvestToInventory({
      id: 'L-EMPTY',
      cropId: 'corn',
      harvestedQuantity: 0,
      unit: 'bu',
      valueCentsPerUnit: 500,
    });
    expect(empty.quantity).toBe(0);
    expect(empty.valueCents).toBe(0);
    expect(() =>
      harvestToInventory({
        id: 'L-BAD',
        cropId: 'corn',
        harvestedQuantity: 1,
        unit: 'bu',
        moisturePct: 101,
        valueCentsPerUnit: 500,
      }),
    ).toThrow(RangeError);
  });

  test('rejects invalid drying, grading, and discount inputs', () => {
    expect(() => drydownMoisture(20, -1)).toThrow(RangeError);
    expect(() => harvestGrade(Number.NaN, 54)).toThrow(RangeError);
    expect(() => moistureDiscountCents(1000.5, 16)).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(drydownMoisture).not.toBeAny();
expectTypeOf(harvestGrade).not.toBeAny();
expectTypeOf(harvestToInventory).not.toBeAny();
expectTypeOf(moistureDiscountCents).not.toBeAny();
