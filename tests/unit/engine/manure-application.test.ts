/** Manure application nutrient profiles. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  calculateManureNutrients,
  isManureApplicationMethod,
  isWithinProvisionalWinterManureBan,
  manureProfileIdForSpecies,
} from '../../../src/farmbench/engine/manure-application.ts';

// @lat: [[unit-engine#Engine unit tests#manure application nutrient profiles]]
describe('manure application nutrient profiles', () => {
  test('converts provisional liquid-manure units and accounts for first-year N loss', () => {
    const calculation = calculateManureNutrients({
      speciesId: 'swine',
      manureKg: 3_785.411784,
      acres: 1,
      fieldAcres: 2,
      applicationMethod: 'surface_broadcast',
    });

    expect(calculation).not.toBeNull();
    expect(calculation).toMatchObject({
      profileId: 'swine_liquid_pit',
      totalNitrogenLb: 50,
      yearOneAvailableNitrogenLb: 47.5,
      volatilizedNitrogenLb: 19,
      appliedNitrogenLb: 28.5,
      phosphorusP2o5Lb: 35,
      potassiumK2oLb: 30,
      appliedNitrogenLbPerAcre: 28.5,
    });
    expect(calculation?.soilApplication.nitrogenKgHa).toBeGreaterThan(0);
    expect(calculation?.soilApplication.phosphorusKgHa).toBeGreaterThan(0);
    expect(calculation?.soilApplication.potassiumKgHa).toBeGreaterThan(0);
  });

  test('keeps unsupported species explicit and rejects invalid application areas', () => {
    // Sheep is a supported solid-manure feedstock; a genuinely unknown species
    // stays explicit rather than silently mapping to beef.
    expect(manureProfileIdForSpecies('sheep')).toBe('beef_solid_feedlot');
    expect(manureProfileIdForSpecies('unicorn')).toBeNull();
    expect(() =>
      calculateManureNutrients({
        speciesId: 'layer',
        manureKg: 100,
        acres: 2,
        fieldAcres: 1,
        applicationMethod: 'immediate_incorporation',
      }),
    ).toThrow(RangeError);
  });

  test('validates application method input', () => {
    expect(isManureApplicationMethod('immediate_incorporation')).toBe(true);
    expect(isManureApplicationMethod('surface_broadcast')).toBe(true);
    expect(isManureApplicationMethod('unknown')).toBe(false);
  });

  test('bounds the provisional winter restriction to its inclusive crop-year dates', () => {
    expect(isWithinProvisionalWinterManureBan(295)).toBe(false);
    expect(isWithinProvisionalWinterManureBan(296)).toBe(true);
    expect(isWithinProvisionalWinterManureBan(32)).toBe(true);
    expect(isWithinProvisionalWinterManureBan(33)).toBe(false);
    expect(() => isWithinProvisionalWinterManureBan(0)).toThrow(
      'crop-year day must be an integer from 1 to 365',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(calculateManureNutrients).not.toBeAny();
expectTypeOf(isManureApplicationMethod).not.toBeAny();
expectTypeOf(isWithinProvisionalWinterManureBan).not.toBeAny();
expectTypeOf(manureProfileIdForSpecies).not.toBeAny();
