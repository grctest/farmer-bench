/** Harvest quality properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  drydownMoisture,
  moistureDiscountCents,
} from '../../../src/farmbench/engine/harvest.ts';

// @lat: [[property-engine#Engine property tests#harvest quality properties]]
describe('harvest quality properties', () => {
  test('drydown never adds moisture and respects its lower bound', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 100 }),
        (initial, days, addedDays, rate) => {
          const initialMoisture = initial / 10;
          const ratePctPerDay = rate / 10;
          const afterDays = drydownMoisture(
            initialMoisture,
            days,
            ratePctPerDay,
          );
          const afterMoreDays = drydownMoisture(
            initialMoisture,
            days + addedDays,
            ratePctPerDay,
          );

          expect(afterDays).toBeLessThanOrEqual(initialMoisture);
          expect(afterDays).toBeGreaterThanOrEqual(
            Math.min(8, initialMoisture),
          );
          expect(afterMoreDays).toBeLessThanOrEqual(afterDays);
        },
      ),
    );
  });

  test('moisture discounts never decrease as moisture increases', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 10_000 }),
        (price, firstMoisture, secondMoisture, rate) => {
          const low = Math.min(firstMoisture, secondMoisture) / 10;
          const high = Math.max(firstMoisture, secondMoisture) / 10;
          const discountRate = rate / 100_000;

          expect(
            moistureDiscountCents(price, high, 15.5, discountRate),
          ).toBeGreaterThanOrEqual(
            moistureDiscountCents(price, low, 15.5, discountRate),
          );
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(drydownMoisture).not.toBeAny();
expectTypeOf(moistureDiscountCents).not.toBeAny();
