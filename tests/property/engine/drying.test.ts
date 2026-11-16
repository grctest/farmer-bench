/** Grain drying properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { estimateDrying } from '../../../src/farmbench/engine/drying.ts';

// @lat: [[property-engine#Engine property tests#grain drying properties]]
describe('grain drying properties', () => {
  test('dry matter is conserved and drying never increases bushels', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        (quantity, firstMoisture, secondMoisture, rateCentsPerBu) => {
          const quantityBu = quantity / 10;
          const initialMoisturePct =
            Math.max(firstMoisture, secondMoisture) / 10;
          const targetMoisturePct =
            Math.min(firstMoisture, secondMoisture) / 10;
          const estimate = estimateDrying(
            quantityBu,
            initialMoisturePct,
            targetMoisturePct,
            rateCentsPerBu,
          );
          const target = estimate.targetMoisturePct;
          const dryMatterBefore = quantityBu * (1 - initialMoisturePct / 100);
          const dryMatterAfter = estimate.outputQuantityBu * (1 - target / 100);

          expect(estimate.outputQuantityBu).toBeLessThanOrEqual(quantityBu);
          expect(estimate.outputQuantityBu).toBeGreaterThanOrEqual(0);
          expect(estimate.shrinkBushels).toBeCloseTo(
            quantityBu - estimate.outputQuantityBu,
            8,
          );
          expect(dryMatterAfter).toBeCloseTo(dryMatterBefore, 8);
          expect(estimate.dryingCostCents).toBeGreaterThanOrEqual(0);
          if (initialMoisturePct > targetMoisturePct) {
            expect(estimate.dryingHours).toBe(quantityBu / 500);
            expect(estimate.fuelGallons).toBe(
              quantityBu * (initialMoisturePct - targetMoisturePct) * 0.02,
            );
          } else {
            expect(estimate.dryingHours).toBe(0);
            expect(estimate.fuelGallons).toBe(0);
          }
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(estimateDrying).not.toBeAny();
