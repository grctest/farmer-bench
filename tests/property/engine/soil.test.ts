/** Soil nutrient properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  applyNutrientFlux,
  createSoil,
  type NutrientApplication,
  nitrogenStress,
  nutrientMassBalance,
  updateSoilWithFlux,
  waterStress,
} from '../../../src/farmbench/engine/soil.ts';

const nutrientAmounts = fc.record({
  nitrogenKgHa: fc.integer({ min: 0, max: 100_000 }).map((value) => value / 10),
  phosphorusKgHa: fc
    .integer({ min: 0, max: 100_000 })
    .map((value) => value / 10),
  potassiumKgHa: fc
    .integer({ min: 0, max: 100_000 })
    .map((value) => value / 10),
});

const fraction = fc
  .integer({ min: 0, max: 1_000 })
  .map((value) => value / 1_000);

/** Scale nutrients. */
function scaleNutrients(
  nutrients: NutrientApplication,
  amount: number,
): NutrientApplication {
  return {
    nitrogenKgHa: (nutrients.nitrogenKgHa ?? 0) * amount,
    phosphorusKgHa: (nutrients.phosphorusKgHa ?? 0) * amount,
    potassiumKgHa: (nutrients.potassiumKgHa ?? 0) * amount,
  };
}

/** Subtract nutrients. */
function subtractNutrients(
  available: NutrientApplication,
  removed: NutrientApplication,
): NutrientApplication {
  return {
    nitrogenKgHa: (available.nitrogenKgHa ?? 0) - (removed.nitrogenKgHa ?? 0),
    phosphorusKgHa:
      (available.phosphorusKgHa ?? 0) - (removed.phosphorusKgHa ?? 0),
    potassiumKgHa:
      (available.potassiumKgHa ?? 0) - (removed.potassiumKgHa ?? 0),
  };
}

/** Add nutrients. */
function addNutrients(
  left: NutrientApplication,
  right: NutrientApplication,
): NutrientApplication {
  return {
    nitrogenKgHa: (left.nitrogenKgHa ?? 0) + (right.nitrogenKgHa ?? 0),
    phosphorusKgHa: (left.phosphorusKgHa ?? 0) + (right.phosphorusKgHa ?? 0),
    potassiumKgHa: (left.potassiumKgHa ?? 0) + (right.potassiumKgHa ?? 0),
  };
}

function withMineralNitrogen<T extends ReturnType<typeof createSoil>>(
  soil: T,
  nitrogenKgHa: number,
): T {
  return {
    ...soil,
    nitrogenKgHa,
    nitrateNitrogenKgHa: nitrogenKgHa,
    ammoniumNitrogenKgHa: 0,
  };
}

// @lat: [[property-engine#Engine property tests#soil nutrient properties]]
describe('soil nutrient properties', () => {
  test('application, uptake, and losses conserve each tracked nutrient pool', () => {
    fc.assert(
      fc.property(
        nutrientAmounts,
        nutrientAmounts,
        fraction,
        fraction,
        (initial, applied, uptakeFraction, lossFraction) => {
          const available = addNutrients(initial, applied);
          const cropUptake = scaleNutrients(available, uptakeFraction);
          const remaining = subtractNutrients(available, cropUptake);
          const losses = scaleNutrients(remaining, lossFraction);
          const flux = { applied, cropUptake, losses };
          const before = withMineralNitrogen(
            {
              ...createSoil('loam'),
              phosphorusKgHa: initial.phosphorusKgHa ?? 0,
              potassiumKgHa: initial.potassiumKgHa ?? 0,
            },
            initial.nitrogenKgHa ?? 0,
          );
          const after = applyNutrientFlux(before, flux);
          const balance = nutrientMassBalance(before, after, flux);

          expect(balance.nitrogenKgHa).toBeCloseTo(0, 7);
          expect(balance.phosphorusKgHa).toBeCloseTo(0, 7);
          expect(balance.potassiumKgHa).toBeCloseTo(0, 7);
          expect(after.nitrogenKgHa).toBeGreaterThanOrEqual(0);
          expect(after.phosphorusKgHa).toBeGreaterThanOrEqual(0);
          expect(after.potassiumKgHa).toBeGreaterThanOrEqual(0);
        },
      ),
    );
  });

  test('nitrogen stress never increases as soil supply increases', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100_000 }),
        fc.integer({ min: 0, max: 100_000 }),
        fc.integer({ min: 1, max: 100_000 }),
        (lowSupply, addedSupply, demand) => {
          const lowSoil = withMineralNitrogen(
            createSoil('loam'),
            lowSupply / 10,
          );
          const highSoil = {
            ...lowSoil,
            nitrogenKgHa: lowSoil.nitrogenKgHa + addedSupply / 10,
            nitrateNitrogenKgHa: lowSoil.nitrateNitrogenKgHa + addedSupply / 10,
          };
          const demandKgHa = demand / 10;

          expect(nitrogenStress(highSoil, demandKgHa)).toBeLessThanOrEqual(
            nitrogenStress(lowSoil, demandKgHa),
          );
        },
      ),
    );
  });
});

// @lat: [[property-engine#Engine property tests#soil water properties]]
describe('soil water properties', () => {
  test('water inputs, runoff, drainage, ET, and storage conserve water', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'sand',
          'sandy_loam',
          'loam',
          'silt_loam',
          'clay_loam',
          'clay',
        ),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 2_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: -300, max: 400 }),
        (texture, waterFraction, precipitation, et0, airTemperature) => {
          const profile = createSoil(texture);
          const before = {
            ...profile,
            waterMm:
              profile.wiltingPointMm +
              ((profile.fieldCapacityMm - profile.wiltingPointMm) *
                waterFraction) /
                1_000,
          };
          const update = {
            precipMm: precipitation / 10,
            et0Mm: et0 / 10,
            airTempC: airTemperature / 10,
          };
          const result = updateSoilWithFlux(before, update);
          const flux = result.waterFlux;

          expect(
            before.waterMm +
              flux.precipitationMm -
              flux.runoffMm -
              flux.drainageMm -
              flux.evapotranspirationMm -
              result.soil.waterMm,
          ).toBeCloseTo(0, 8);
          expect(flux.infiltrationMm + flux.runoffMm).toBeCloseTo(
            flux.precipitationMm,
            8,
          );
          expect(result.soil.waterMm).toBeGreaterThanOrEqual(
            result.soil.wiltingPointMm,
          );
          expect(result.soil.waterMm).toBeLessThanOrEqual(
            result.soil.fieldCapacityMm,
          );
        },
      ),
    );
  });

  test('more rain never increases water stress', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'sand',
          'sandy_loam',
          'loam',
          'silt_loam',
          'clay_loam',
          'clay',
        ),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        fc.integer({ min: 0, max: 1_000 }),
        (texture, waterFraction, precipitation, extraRain) => {
          const profile = createSoil(texture);
          const soil = {
            ...profile,
            waterMm:
              profile.wiltingPointMm +
              ((profile.fieldCapacityMm - profile.wiltingPointMm) *
                waterFraction) /
                1_000,
          };
          const dry = updateSoilWithFlux(soil, {
            precipMm: precipitation / 10,
            et0Mm: 20,
            airTempC: 20,
          }).soil;
          const wet = updateSoilWithFlux(soil, {
            precipMm: (precipitation + extraRain) / 10,
            et0Mm: 20,
            airTempC: 20,
          }).soil;

          expect(waterStress(wet)).toBeLessThanOrEqual(waterStress(dry));
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyNutrientFlux).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(nitrogenStress).not.toBeAny();
expectTypeOf(nutrientMassBalance).not.toBeAny();
expectTypeOf(updateSoilWithFlux).not.toBeAny();
expectTypeOf(waterStress).not.toBeAny();
