/** Numeric helpers. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  assertFiniteNumber,
  compensatedSum,
  roundHalfEven,
} from '../../../src/farmbench/core/numerics.ts';

// @lat: [[unit-core#Core unit tests#numeric helpers]]
describe('numeric helpers', () => {
  test('rounds exact half values to even and normalizes negative zero', () => {
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    expect(roundHalfEven(-2.5)).toBe(-2);
    expect(roundHalfEven(-3.5)).toBe(-4);
    expect(Object.is(roundHalfEven(-0.2), -0)).toBe(false);
  });

  test('compensates common binary64 summation loss', () => {
    expect(compensatedSum([1e16, 1, -1e16])).toBe(1);
    expect(compensatedSum([])).toBe(0);
  });

  test('rejects non-finite numbers and unsafe rounded integers', () => {
    expect(() => assertFiniteNumber(Number.NaN)).toThrow(RangeError);
    expect(() => compensatedSum([1, Number.POSITIVE_INFINITY])).toThrow(
      RangeError,
    );
    expect(() => roundHalfEven(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      RangeError,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertFiniteNumber).not.toBeAny();
expectTypeOf(assertFiniteNumber).returns.toBeNumber();
expectTypeOf(compensatedSum).not.toBeAny();
expectTypeOf(compensatedSum).parameter(0).toEqualTypeOf<Iterable<number>>();
expectTypeOf(compensatedSum).returns.toBeNumber();
expectTypeOf(roundHalfEven).not.toBeAny();
expectTypeOf(roundHalfEven).parameter(0).toBeNumber();
expectTypeOf(roundHalfEven).returns.toBeNumber();
