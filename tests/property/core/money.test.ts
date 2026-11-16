/** Money allocation properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import type { Money } from '../../../src/farmbench/core/money.ts';
import {
  allocateMoney,
  moneyFromCents,
} from '../../../src/farmbench/core/money.ts';

// @lat: [[property-core#Core property tests#money allocation properties]]
describe('money allocation properties', () => {
  test('allocations preserve the exact signed total for non-negative weights', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        fc
          .array(fc.integer({ min: 0, max: 10_000 }), {
            minLength: 1,
            maxLength: 20,
          })
          .filter((weights) => weights.some((weight) => weight > 0)),
        (total, weights) => {
          const allocation = allocateMoney(moneyFromCents(total), weights);
          const allocatedCents = allocation.reduce(
            (sum, cents) => sum + BigInt(cents),
            0n,
          );
          expect(allocatedCents).toBe(BigInt(total));
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(allocateMoney).not.toBeAny();
expectTypeOf(allocateMoney(moneyFromCents(0), [1])).toEqualTypeOf<Money[]>();
expectTypeOf(moneyFromCents).not.toBeAny();
expectTypeOf(moneyFromCents(0)).toEqualTypeOf<Money>();
