/** Canonical unit conversions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { BushelCrop } from '../../../src/farmbench/core/units.ts';
import {
  acresToHectares,
  acresToSquareMetres,
  BUSHEL_WEIGHT_POUNDS,
  bushelsToKilograms,
  celsiusDaysToFahrenheitDays,
  celsiusToFahrenheit,
  fahrenheitDaysToCelsiusDays,
  fahrenheitToCelsius,
  fromScaledInteger,
  hectaresToAcres,
  hundredweightsToKilograms,
  kilogramsPerHectareToPoundsPerAcre,
  kilogramsToBushels,
  kilogramsToHundredweights,
  kilogramsToPounds,
  kilogramsToShortTons,
  kilogramsToTonnes,
  litresToUsGallons,
  poundsPerAcreToKilogramsPerHectare,
  poundsToKilograms,
  shortTonsToKilograms,
  squareMetresToAcres,
  tonnesToKilograms,
  toScaledInteger,
  usGallonsToLitres,
} from '../../../src/farmbench/core/units.ts';

// @lat: [[unit-core#Core unit tests#canonical unit conversions]]
describe('canonical unit conversions', () => {
  test('matches frozen area, liquid, mass, and crop bushel anchors', () => {
    expect(acresToSquareMetres(1)).toBe(4046.8564224);
    expect(hectaresToAcres(1)).toBeCloseTo(2.4710538147, 9);
    expect(acresToHectares(1)).toBeCloseTo(0.4046856422, 9);
    expect(usGallonsToLitres(1)).toBe(3.785411784);
    expect(poundsToKilograms(1)).toBe(0.45359237);
    expect(hundredweightsToKilograms(1)).toBe(45.359237);
    expect(shortTonsToKilograms(1)).toBe(907.18474);
    expect(BUSHEL_WEIGHT_POUNDS).toEqual({
      corn: 56,
      sorghum: 56,
      soybeans: 60,
      wheat: 60,
      oats: 32,
      barley: 48,
      canola: 50,
    });
    expect(bushelsToKilograms('corn', 1)).toBeCloseTo(25.4012, 4);
  });

  test('round-trips the supported display conversions', () => {
    const acres = 125.75;
    expect(squareMetresToAcres(acresToSquareMetres(acres))).toBeCloseTo(
      acres,
      12,
    );
    expect(litresToUsGallons(usGallonsToLitres(17.2))).toBeCloseTo(17.2, 12);
    expect(kilogramsToPounds(poundsToKilograms(73))).toBeCloseTo(73, 12);
    expect(
      kilogramsToHundredweights(hundredweightsToKilograms(12.5)),
    ).toBeCloseTo(12.5, 12);
    expect(kilogramsToShortTons(shortTonsToKilograms(2.75))).toBeCloseTo(
      2.75,
      12,
    );
    expect(kilogramsToTonnes(tonnesToKilograms(4.5))).toBe(4.5);
    expect(
      kilogramsToBushels('soybeans', bushelsToKilograms('soybeans', 80)),
    ).toBeCloseTo(80, 12);
  });

  test('converts temperatures, fertilizer rates, and GDD differences', () => {
    expect(fahrenheitToCelsius(32)).toBe(0);
    expect(celsiusToFahrenheit(100)).toBe(212);
    expect(fahrenheitToCelsius(celsiusToFahrenheit(-12.4))).toBeCloseTo(
      -12.4,
      12,
    );
    expect(
      poundsPerAcreToKilogramsPerHectare(
        kilogramsPerHectareToPoundsPerAcre(150),
      ),
    ).toBeCloseTo(150, 12);
    expect(fahrenheitDaysToCelsiusDays(18)).toBe(10);
    expect(celsiusDaysToFahrenheitDays(10)).toBe(18);
  });

  test('uses half-even fixed-point conversion and rejects invalid inputs', () => {
    expect(toScaledInteger(1.25, 2)).toBe(2);
    expect(toScaledInteger(1.75, 2)).toBe(4);
    expect(fromScaledInteger(124, 100)).toBe(1.24);
    expect(() => toScaledInteger(Number.NaN, 100)).toThrow(RangeError);
    expect(() => fromScaledInteger(1, 0)).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BUSHEL_WEIGHT_POUNDS).not.toBeAny();
expectTypeOf(BUSHEL_WEIGHT_POUNDS.corn).toEqualTypeOf<56>();
expectTypeOf(BUSHEL_WEIGHT_POUNDS).toMatchObjectType<{ readonly corn: 56 }>();
expectTypeOf(acresToHectares).not.toBeAny();
expectTypeOf(acresToHectares).parameter(0).toBeNumber();
expectTypeOf(acresToHectares).returns.toBeNumber();
expectTypeOf(acresToSquareMetres).not.toBeAny();
expectTypeOf(acresToSquareMetres).returns.toBeNumber();
expectTypeOf(bushelsToKilograms).not.toBeAny();
expectTypeOf(bushelsToKilograms).parameter(0).toEqualTypeOf<BushelCrop>();
expectTypeOf(bushelsToKilograms).returns.toBeNumber();
expectTypeOf(celsiusDaysToFahrenheitDays).not.toBeAny();
expectTypeOf(celsiusToFahrenheit).not.toBeAny();
expectTypeOf(fahrenheitDaysToCelsiusDays).not.toBeAny();
expectTypeOf(fahrenheitToCelsius).not.toBeAny();
expectTypeOf(fromScaledInteger).not.toBeAny();
expectTypeOf(hectaresToAcres).not.toBeAny();
expectTypeOf(hundredweightsToKilograms).not.toBeAny();
expectTypeOf(kilogramsPerHectareToPoundsPerAcre).not.toBeAny();
expectTypeOf(kilogramsToBushels).not.toBeAny();
expectTypeOf(kilogramsToHundredweights).not.toBeAny();
expectTypeOf(kilogramsToPounds).not.toBeAny();
expectTypeOf(kilogramsToShortTons).not.toBeAny();
expectTypeOf(kilogramsToTonnes).not.toBeAny();
expectTypeOf(litresToUsGallons).not.toBeAny();
expectTypeOf(poundsPerAcreToKilogramsPerHectare).not.toBeAny();
expectTypeOf(poundsToKilograms).not.toBeAny();
expectTypeOf(shortTonsToKilograms).not.toBeAny();
expectTypeOf(squareMetresToAcres).not.toBeAny();
expectTypeOf(toScaledInteger).not.toBeAny();
expectTypeOf(tonnesToKilograms).not.toBeAny();
expectTypeOf(usGallonsToLitres).not.toBeAny();
