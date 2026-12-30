/** Crop nutrient lifecycle. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applyCropNutrientUptake,
  settleCropNutrientsAtHarvest,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  cropNutrientRemovalKgHa,
  cropNutrientYieldScale,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  applyNutrientFlux,
  applyNutrients,
  createSoil,
} from '../../../src/farmbench/engine/soil.ts';

// @lat: [[unit-engine#Engine unit tests#crop nutrient lifecycle]]
describe('crop nutrient lifecycle', () => {
  test('scales uptake across the catalog yield units and perennial cuts', () => {
    expect(
      cropNutrientYieldScale({
        cropId: 'dry_bean',
        yieldPotentialPerAcre: 2_000,
        yieldUnit: 'lb',
      }),
    ).toBeCloseTo(0.8);
    expect(
      cropNutrientYieldScale({
        cropId: 'alfalfa',
        yieldPotentialPerAcre: 1.5,
        yieldUnit: 't',
      }),
    ).toBeCloseTo(0.25);
  });

  test('converts canonical grain removal to elemental soil units', () => {
    const corn = cropNutrientRemovalKgHa({
      cropId: 'corn',
      harvestedYieldPerAcre: 200,
      yieldUnit: 'bu',
    });
    expect(corn?.nitrogenKgHa).toBeCloseTo(180 * 1.120851156, 6);
    expect(corn?.phosphorusKgHa).toBeCloseTo(80 * 1.120851156 * 0.4364, 6);
    expect(corn?.potassiumKgHa).toBeCloseTo(60 * 1.120851156 * 0.8302, 6);
    expect(
      cropNutrientRemovalKgHa({
        cropId: 'soybean',
        harvestedYieldPerAcre: 60,
        yieldUnit: 'bu',
      })?.nitrogenKgHa,
    ).toBeCloseTo(0.5 * 60 * 1.120851156, 6);
  });

  test('uses BNF supply for soybean and soil pools for corn', () => {
    const soybeanSoil = {
      ...createSoil('loam'),
      nitrogenKgHa: 0,
      nitrateNitrogenKgHa: 0,
      ammoniumNitrogenKgHa: 0,
      phosphorusKgHa: 1_000,
      potassiumKgHa: 1_000,
    };
    const soybean = createCropStand({
      cropId: 'soybean',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 60,
      yieldUnit: 'bu',
    });
    const soybeanUptake = applyCropNutrientUptake(soybeanSoil, soybean, 500);
    expect(soybeanUptake.nutrientQuality).toBeCloseTo(0.6);
    expect(soybeanUptake.soilUptakeKgHa.nitrogenKgHa).toBe(0);

    const cornSoil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 300,
      phosphorusKgHa: 1_000,
      potassiumKgHa: 1_000,
    });
    const corn = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    const cornUptake = applyCropNutrientUptake(cornSoil, corn, 500);
    expect(cornUptake.nutrientQuality).toBe(1);
    expect(cornUptake.soilUptakeKgHa.nitrogenKgHa).toBeGreaterThan(0);
    expect(cornUptake.soil.nitrogenKgHa).toBeLessThan(cornSoil.nitrogenKgHa);
  });

  test('over-applied P/K burns quality while normal calibrated soil does not', () => {
    const corn = () =>
      createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_000,
        plantingDay: 1,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
      });
    const normalSoil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 300,
      phosphorusKgHa: 1_000,
      potassiumKgHa: 1_000,
    });
    const normal = applyCropNutrientUptake(normalSoil, corn(), 500);
    expect(normal.nutrientQuality).toBe(1);
    const overAppliedSoil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 300,
      phosphorusKgHa: 2_000,
      potassiumKgHa: 6_000,
    });
    const overApplied = applyCropNutrientUptake(overAppliedSoil, corn(), 500);
    expect(overApplied.nutrientQuality).toBeLessThan(normal.nutrientQuality);
    expect(overApplied.nutrientQuality).toBeCloseTo(0.49, 6);
  });

  test('extreme nitrogen burns the crop instead of helping it', () => {
    const burnedSoil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 1_000,
      phosphorusKgHa: 1_000,
      potassiumKgHa: 1_000,
    });
    const corn = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    const burned = applyCropNutrientUptake(burnedSoil, corn, 500);
    expect(burned.nutrientQuality).toBeLessThan(1);
    expect(burned.nutrientQuality).toBeGreaterThanOrEqual(0.3);
  });

  test('returns residue and leaves only harvest export in soil', () => {
    const initialSoil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 500,
      phosphorusKgHa: 500,
      potassiumKgHa: 500,
    });
    const uptake = {
      nitrogenKgHa: 200,
      phosphorusKgHa: 80,
      potassiumKgHa: 100,
    };
    const soilAfterUptake = applyNutrientFlux(initialSoil, {
      applied: {},
      cropUptake: uptake,
      losses: {},
    });
    const settlement = settleCropNutrientsAtHarvest({
      soil: soilAfterUptake,
      cropId: 'corn',
      soilUptakeKgHa: uptake,
      harvestedYieldPerAcre: 100,
      yieldUnit: 'bu',
    });
    const removal = cropNutrientRemovalKgHa({
      cropId: 'corn',
      harvestedYieldPerAcre: 100,
      yieldUnit: 'bu',
    });
    if (removal === null) throw new Error('missing corn nutrient removal data');

    expect(settlement.exportedKgHa).toEqual(removal);
    expect(settlement.returnedKgHa.nitrogenKgHa).toBeGreaterThan(0);
    expect(settlement.returnedKgHa.phosphorusKgHa).toBeGreaterThan(0);
    expect(settlement.returnedKgHa.potassiumKgHa).toBeGreaterThan(0);
    expect(
      settlement.soil.nitrogenKgHa + settlement.soil.activeOrganicNitrogenKgHa,
    ).toBeCloseTo(
      soilAfterUptake.nitrogenKgHa +
        soilAfterUptake.activeOrganicNitrogenKgHa -
        removal.nitrogenKgHa +
        uptake.nitrogenKgHa,
      8,
    );
    expect(settlement.soil.phosphorusKgHa).toBeCloseTo(
      soilAfterUptake.phosphorusKgHa +
        uptake.phosphorusKgHa -
        removal.phosphorusKgHa,
      8,
    );
    expect(settlement.soil.potassiumKgHa).toBeCloseTo(
      soilAfterUptake.potassiumKgHa +
        uptake.potassiumKgHa -
        removal.potassiumKgHa,
      8,
    );
  });

  test('returns all crop uptake when harvest yield is zero', () => {
    const initialSoil = createSoil('loam');
    const soilBeforeUptake = applyNutrients(initialSoil, {
      nitrogenKgHa: 500,
      phosphorusKgHa: 500,
      potassiumKgHa: 500,
    });
    const uptake = {
      nitrogenKgHa: 200,
      phosphorusKgHa: 80,
      potassiumKgHa: 100,
    };
    const soilAfterUptake = applyNutrientFlux(soilBeforeUptake, {
      applied: {},
      cropUptake: uptake,
      losses: {},
    });
    const settlement = settleCropNutrientsAtHarvest({
      soil: soilAfterUptake,
      cropId: 'corn',
      soilUptakeKgHa: uptake,
      harvestedYieldPerAcre: 0,
      yieldUnit: 'bu',
    });

    expect(settlement.exportedKgHa).toEqual({
      nitrogenKgHa: 0,
      phosphorusKgHa: 0,
      potassiumKgHa: 0,
    });
    expect(settlement.returnedKgHa).toEqual(uptake);
    expect(
      settlement.soil.nitrogenKgHa + settlement.soil.activeOrganicNitrogenKgHa,
    ).toBeCloseTo(
      soilBeforeUptake.nitrogenKgHa +
        soilBeforeUptake.activeOrganicNitrogenKgHa,
      8,
    );
    expect(settlement.soil.phosphorusKgHa).toBeCloseTo(
      soilBeforeUptake.phosphorusKgHa,
      8,
    );
    expect(settlement.soil.potassiumKgHa).toBeCloseTo(
      soilBeforeUptake.potassiumKgHa,
      8,
    );
  });

  test('returns all cover-crop uptake to soil at termination', () => {
    const soil = createSoil('loam');
    const uptake = {
      nitrogenKgHa: 15,
      phosphorusKgHa: 5,
      potassiumKgHa: 10,
    };
    const afterUptake = applyNutrientFlux(soil, {
      applied: {},
      cropUptake: uptake,
      losses: {},
    });
    const settlement = settleCropNutrientsAtHarvest({
      soil: afterUptake,
      cropId: 'cover_mix',
      soilUptakeKgHa: uptake,
      harvestedYieldPerAcre: 0,
      yieldUnit: 'dry t',
    });

    expect(settlement.exportedKgHa).toEqual({
      nitrogenKgHa: 0,
      phosphorusKgHa: 0,
      potassiumKgHa: 0,
    });
    expect(settlement.soil.activeOrganicNitrogenKgHa).toBe(
      soil.activeOrganicNitrogenKgHa + uptake.nitrogenKgHa,
    );
    expect(settlement.soil.phosphorusKgHa).toBe(soil.phosphorusKgHa);
    expect(settlement.soil.potassiumKgHa).toBe(soil.potassiumKgHa);
  });
});

describe('depletion clamp (F01)', () => {
  test('drawing the N pool to zero never leaves a negative ammonium residue or crashes the next tick', () => {
    const corn = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_425,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    let soil = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 95,
      phosphorusKgHa: 500,
      potassiumKgHa: 500,
    });
    let stand = corn;
    for (let step = 0; step < 120; step += 1) {
      const uptake = applyCropNutrientUptake(soil, stand, 1_425 / 120);
      soil = uptake.soil;
      stand = { ...stand, gddAccrued: stand.gddAccrued + 1_425 / 120 };
      expect(soil.ammoniumNitrogenKgHa).toBeGreaterThanOrEqual(0);
      expect(soil.nitrateNitrogenKgHa).toBeGreaterThanOrEqual(0);
    }
    expect(soil.nitrogenKgHa).toBe(0);
    // The next tick must return, not throw from validateNutrientPools.
    expect(() =>
      applyCropNutrientUptake(soil, stand, 1_425 / 120),
    ).not.toThrow();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyCropNutrientUptake).not.toBeAny();
expectTypeOf(applyNutrientFlux).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(cropNutrientRemovalKgHa).not.toBeAny();
expectTypeOf(cropNutrientYieldScale).not.toBeAny();
expectTypeOf(settleCropNutrientsAtHarvest).not.toBeAny();
