import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import {
  applyNutrientFlux,
  createSoil,
  type NutrientApplication,
  nitrogenStress,
  nutrientMassBalance,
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
          const before = { ...createSoil('loam'), ...initial };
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
          const lowSoil = {
            ...createSoil('loam'),
            nitrogenKgHa: lowSupply / 10,
          };
          const highSoil = {
            ...lowSoil,
            nitrogenKgHa: lowSoil.nitrogenKgHa + addedSupply / 10,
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
