/** Input price index dynamics. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  supplierConstrainedQuantity,
  supplierQuotedUnitPriceCents,
} from '../../../src/farmbench/engine/input-market.ts';

// @lat: [[unit-catalog#Catalog unit tests#input price index dynamics]]
describe('input price index dynamics', () => {
  test('quotes scale with the published index and active shocks', () => {
    const base = 100;
    expect(supplierQuotedUnitPriceCents(base, 100, false, 50)).toBe(100);
    expect(supplierQuotedUnitPriceCents(base, 120, false, 50)).toBe(120);
    expect(supplierQuotedUnitPriceCents(base, 120, true, 50)).toBe(180);
    expect(supplierQuotedUnitPriceCents(base, 80, false, 0)).toBe(80);
  });

  test('quotes are monotone in the index and reject invalid indices', () => {
    let previous = 0;
    for (const index of [50, 75, 100, 125, 150, 200]) {
      const quote = supplierQuotedUnitPriceCents(97, index, false, 0);
      expect(quote).toBeGreaterThanOrEqual(previous);
      previous = quote;
    }
    expect(() => supplierQuotedUnitPriceCents(100, 0, false, 0)).toThrow(
      /price index/,
    );
    expect(() => supplierQuotedUnitPriceCents(100, 100, true, -1)).toThrow(
      /price shock/,
    );
  });

  test('supplier scarcity constrains the requested quantity', () => {
    expect(supplierConstrainedQuantity(100, 80, 50)).toBe(40);
    expect(supplierConstrainedQuantity(30, 80, 50)).toBe(15);
    expect(supplierConstrainedQuantity(100, 80, 0)).toBe(0);
    expect(supplierConstrainedQuantity(100, 80, 100)).toBe(80);
    expect(() => supplierConstrainedQuantity(100, 80, 101)).toThrow(
      /percentage/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(supplierConstrainedQuantity).not.toBeAny();
expectTypeOf(supplierQuotedUnitPriceCents).not.toBeAny();
