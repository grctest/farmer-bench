/** Unit conversion properties. */
import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import {
  acresToSquareMetres,
  bushelsToKilograms,
  kilogramsToBushels,
  litresToUsGallons,
  poundsToKilograms,
  squareMetresToAcres,
  usGallonsToLitres,
} from '../../../src/farmbench/core/units.ts';

// @lat: [[property-core#Core property tests#unit conversion properties]]
describe('unit conversion properties', () => {
  test('area, volume, and mass conversions round-trip within binary64 tolerance', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 0, max: 1_000_000 }),
        (acres, gallons, quantity) => {
          expect(squareMetresToAcres(acresToSquareMetres(acres))).toBeCloseTo(
            acres,
            7,
          );
          expect(litresToUsGallons(usGallonsToLitres(gallons))).toBeCloseTo(
            gallons,
            7,
          );
          expect(
            kilogramsToBushels('corn', bushelsToKilograms('corn', quantity)),
          ).toBeCloseTo(quantity, 7);
          expect(poundsToKilograms(quantity)).toBeCloseTo(
            quantity * 0.45359237,
            7,
          );
        },
      ),
    );
  });
});
