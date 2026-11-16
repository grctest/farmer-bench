/** Money primitives. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { Money } from '../../../src/farmbench/core/money.ts';
import {
  addSafeIntegers,
  allocateMoney,
  applyRatioHalfEven,
  assertSafeInteger,
  formatCents,
  moneyFromCents,
  roundHalfEvenRatio,
} from '../../../src/farmbench/core/money.ts';

// @lat: [[unit-core#Core unit tests#money primitives]]
describe('money primitives', () => {
  test('rounds rational half ties to the even integer for positive and negative values', () => {
    expect(roundHalfEvenRatio(5n, 2n)).toBe(2n);
    expect(roundHalfEvenRatio(7n, 2n)).toBe(4n);
    expect(roundHalfEvenRatio(-5n, 2n)).toBe(-2n);
    expect(roundHalfEvenRatio(-7n, 2n)).toBe(-4n);
  });

  test('rounds scaled amounts without unsafe floating-point intermediates', () => {
    expect(applyRatioHalfEven(101, 1, 2)).toBe(50);
    expect(applyRatioHalfEven(103, 1, 2)).toBe(52);
  });

  test('rejects unsafe integer values and overflow', () => {
    expect(() => assertSafeInteger(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      RangeError,
    );
    expect(() => addSafeIntegers(Number.MAX_SAFE_INTEGER, 1)).toThrow(
      RangeError,
    );
  });

  test('formats cents without floating-point conversion', () => {
    expect(formatCents(12345)).toBe('$123.45');
    expect(formatCents(-5)).toBe('-$0.05');
  });

  test('allocates positive and negative cents exactly with stable tie-breaking', () => {
    expect(allocateMoney(moneyFromCents(2), [1, 1, 1]).map(Number)).toEqual([
      1, 1, 0,
    ]);
    expect(allocateMoney(moneyFromCents(-2), [1, 1, 1]).map(Number)).toEqual([
      -1, -1, 0,
    ]);
    expect(allocateMoney(moneyFromCents(5), [0, 2]).map(Number)).toEqual([
      0, 5,
    ]);
  });

  test('rejects empty, negative, and all-zero allocation weights', () => {
    expect(() => allocateMoney(moneyFromCents(5), [])).toThrow(RangeError);
    expect(() => allocateMoney(moneyFromCents(5), [-1, 2])).toThrow(RangeError);
    expect(() => allocateMoney(moneyFromCents(5), [0, 0])).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(addSafeIntegers).not.toBeAny();
expectTypeOf(allocateMoney).not.toBeAny();
expectTypeOf(allocateMoney).returns.toEqualTypeOf<Money[]>();
expectTypeOf(allocateMoney).parameter(1).toEqualTypeOf<readonly number[]>();
expectTypeOf(applyRatioHalfEven).not.toBeAny();
expectTypeOf(assertSafeInteger).not.toBeAny();
expectTypeOf(formatCents).not.toBeAny();
expectTypeOf(formatCents).returns.toBeString();
expectTypeOf(moneyFromCents).not.toBeAny();
expectTypeOf(moneyFromCents).parameter(0).toBeNumber();
expectTypeOf(moneyFromCents(100)).toEqualTypeOf<Money>();
expectTypeOf(roundHalfEvenRatio).not.toBeAny();
expectTypeOf(roundHalfEvenRatio(1n, 2n)).toEqualTypeOf<bigint>();
