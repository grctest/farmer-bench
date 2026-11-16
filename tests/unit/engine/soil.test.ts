/** Soil model. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applyNutrients,
  createSoil,
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  isTrafficable,
  k2oKgHaToElementalKKgHa,
  nutrientMassBalance,
  nutrientSufficiency,
  p2o5KgHaToElementalPKgHa,
  projectWeedSeedbank,
  soilTestPpmToKgHa,
  updateSoil,
  updateSoilWithFlux,
  waterStress,
} from '../../../src/farmbench/engine/soil.ts';

// @lat: [[unit-engine#Engine unit tests#soil model]]
describe('soil model', () => {
  test('creates a profile with sane defaults', () => {
    const soil = createSoil('loam');
    expect(soil.texture).toBe('loam');
    expect(soil.fieldCapacityMm).toBe(200);
    expect(soil.wiltingPointMm).toBe(80);
    expect(soil.waterMm).toBeGreaterThan(soil.wiltingPointMm);
  });

  test('rain increases water and drainage caps at field capacity', () => {
    const soil = createSoil('loam');
    const wet = updateSoil(soil, { precipMm: 100, et0Mm: 2, airTempC: 20 });
    expect(wet.waterMm).toBeLessThanOrEqual(soil.fieldCapacityMm);
    expect(wet.waterMm).toBeGreaterThanOrEqual(soil.waterMm);
  });

  test('reports runoff, drainage, and actual evapotranspiration', () => {
    const profile = createSoil('loam');
    const soil = { ...profile, waterMm: profile.fieldCapacityMm };
    const result = updateSoilWithFlux(soil, {
      precipMm: 100,
      et0Mm: 10,
      airTempC: 20,
    });

    expect(result.waterFlux.infiltrationMm).toBe(50);
    expect(result.waterFlux.runoffMm).toBe(50);
    expect(result.waterFlux.drainageMm).toBe(50);
    expect(result.waterFlux.evapotranspirationMm).toBe(10);
    expect(result.soil.waterMm).toBe(190);
  });

  test('drought raises water stress', () => {
    const soil = createSoil('loam');
    const dry = updateSoil(soil, { precipMm: 0, et0Mm: 8, airTempC: 30 });
    const stress = waterStress(dry);
    expect(stress).toBeGreaterThan(waterStress(soil));
    expect(stress).toBeLessThanOrEqual(1);
  });

  test('frozen or saturated soil is not trafficable', () => {
    const frozen = { ...createSoil('loam'), temperatureC: 0 };
    expect(isTrafficable(frozen)).toBe(false);
    const saturated = { ...createSoil('loam'), waterMm: 199 };
    expect(isTrafficable(saturated)).toBe(false);
    const ok = createSoil('loam');
    expect(isTrafficable(ok)).toBe(true);
  });

  test('metamorphic: more rain never increases drought stress', () => {
    const soil = createSoil('clay');
    const dry = updateSoil(soil, { precipMm: 0, et0Mm: 6, airTempC: 25 });
    const wet = updateSoil(soil, { precipMm: 30, et0Mm: 6, airTempC: 25 });
    expect(waterStress(wet)).toBeLessThanOrEqual(waterStress(dry));
  });

  test('reports nitrogen leaching and balances every tracked nutrient pool', () => {
    const profile = createSoil('loam');
    const soil = { ...profile, waterMm: profile.fieldCapacityMm };
    const result = updateSoilWithFlux(soil, {
      precipMm: 100,
      et0Mm: 0,
      airTempC: 20,
    });
    const balance = nutrientMassBalance(soil, result.soil, result.nutrientFlux);
    const leachedN = result.nutrientFlux.losses.nitrogenKgHa ?? 0;

    expect(leachedN).toBeGreaterThan(0);
    expect(balance.nitrogenKgHa).toBeCloseTo(0, 10);
    expect(balance.phosphorusKgHa).toBe(0);
    expect(balance.potassiumKgHa).toBe(0);
    expect(nutrientMassBalance(soil, result.soil, 0, 0, leachedN)).toBeCloseTo(
      0,
      10,
    );
    expect(
      updateSoil(soil, {
        precipMm: 100,
        et0Mm: 0,
        airTempC: 20,
      }),
    ).toEqual(result.soil);
  });

  test('applies daily mineralization and denitrification with mass balance', () => {
    const soil = createSoil('clay');
    const result = updateSoilWithFlux(
      { ...soil, waterMm: soil.fieldCapacityMm },
      { precipMm: 100, et0Mm: 0, airTempC: 20 },
    );
    const balance = nutrientMassBalance(soil, result.soil, result.nutrientFlux);

    expect(result.nitrogenProcessFlux.mineralizationKgHa).toBeGreaterThan(0);
    expect(result.nitrogenProcessFlux.denitrificationKgHa).toBeGreaterThan(0);
    expect(result.nitrogenProcessFlux.leachingKgHa).toBeGreaterThan(0);
    expect(result.soil.activeOrganicNitrogenKgHa).toBeLessThan(
      soil.activeOrganicNitrogenKgHa,
    );
    expect(result.soil.ammoniumNitrogenKgHa).toBeGreaterThan(
      soil.ammoniumNitrogenKgHa,
    );
    expect(balance.nitrogenKgHa).toBeCloseTo(0, 10);
  });

  test('rejects invalid nutrient applications', () => {
    const soil = createSoil('loam');
    expect(() => applyNutrients(soil, { nitrogenKgHa: -1 })).toThrow(
      RangeError,
    );
    expect(() =>
      applyNutrients(soil, { phosphorusKgHa: Number.POSITIVE_INFINITY }),
    ).toThrow(RangeError);
  });

  test('computes bounded nutrient sufficiency from uptake and demand', () => {
    expect(nutrientSufficiency(60, 100)).toBe(0.6);
    expect(nutrientSufficiency(120, 100)).toBe(1);
    expect(nutrientSufficiency(0, 0)).toBe(1);
    expect(() => nutrientSufficiency(-1, 100)).toThrow(RangeError);
    expect(() => nutrientSufficiency(100, Number.POSITIVE_INFINITY)).toThrow(
      RangeError,
    );
  });

  test('rejects invalid water inputs and profiles', () => {
    const soil = createSoil('loam');
    expect(() =>
      updateSoilWithFlux(soil, {
        precipMm: -1,
        et0Mm: 0,
        airTempC: 20,
      }),
    ).toThrow(RangeError);
    expect(() =>
      updateSoilWithFlux(soil, {
        precipMm: 0,
        et0Mm: Number.NaN,
        airTempC: 20,
      }),
    ).toThrow(RangeError);
    expect(() =>
      updateSoilWithFlux(
        { ...soil, waterMm: soil.wiltingPointMm - 1 },
        { precipMm: 0, et0Mm: 0, airTempC: 20 },
      ),
    ).toThrow(RangeError);
  });

  test('converts oxide nutrients and soil-test concentration to elemental pools', () => {
    expect(p2o5KgHaToElementalPKgHa(100)).toBeCloseTo(43.64, 10);
    expect(k2oKgHaToElementalKKgHa(100)).toBeCloseTo(83.02, 10);
    expect(soilTestPpmToKgHa(1, 15, 1300)).toBeCloseTo(1.95, 10);
    expect(soilTestPpmToKgHa(1, 30, 1300)).toBeCloseTo(3.9, 10);
    expect(() => p2o5KgHaToElementalPKgHa(-1)).toThrow(RangeError);
    expect(() => soilTestPpmToKgHa(1, 0, 1300)).toThrow(RangeError);
  });

  test('calculates bounded temperature- and moisture-driven N processes', () => {
    const mineralization = {
      activeOrganicNitrogenKgHa: 1000,
      soilTemperatureC: 20,
      waterContent: 0.25,
      wiltingPoint: 0.1,
      fieldCapacity: 0.25,
      saturation: 0.5,
    };
    expect(dailyNitrogenMineralizationKgHa(mineralization)).toBeCloseTo(5, 10);
    expect(
      dailyNitrogenMineralizationKgHa({
        ...mineralization,
        soilTemperatureC: 35,
      }),
    ).toBeCloseTo(12.5, 10);
    expect(
      dailyNitrogenMineralizationKgHa({
        ...mineralization,
        soilTemperatureC: 0,
      }),
    ).toBe(0);
    expect(
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 100,
        soilTemperatureC: 15,
        waterFilledPoreSpace: 0.6,
      }),
    ).toBe(0);
    expect(
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 100,
        soilTemperatureC: 15,
        waterFilledPoreSpace: 0.8,
      }),
    ).toBeCloseTo(1, 10);
    expect(
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 1,
        soilTemperatureC: 35,
        waterFilledPoreSpace: 1,
        ratePerDay: 100,
      }),
    ).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#weed seedbank projection (M5-08)]]
describe('weed seedbank projection (M5-08)', () => {
  test('escapes build the bank, control draws it down', () => {
    // 0.15 + 0.06 escape + 0.01 base growth - 0.18 control = 0.04;
    // the next season floors at 0.
    expect(
      projectWeedSeedbank({
        seasons: 3,
        escapesPerSeason: 1,
        controlsPerSeason: 1,
      }),
    ).toEqual([0.04, 0, 0]);
    // Uncontrolled escapes compound.
    const neglected = projectWeedSeedbank({
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    });
    expect(neglected).toEqual([0.21, 0.27, 0.33]);
    expect(neglected[2]).toBeGreaterThan(neglected[0] as number);
  });

  test('cover crops add suppression on top of control', () => {
    const bare = projectWeedSeedbank({
      seasons: 2,
      escapesPerSeason: 1,
      controlsPerSeason: 1,
    });
    const covered = projectWeedSeedbank({
      seasons: 2,
      escapesPerSeason: 1,
      controlsPerSeason: 1,
      coverCrop: true,
    });
    expect(covered[0]).toBeLessThan(bare[0] as number);
  });

  test('rejects negative seasons', () => {
    expect(() => projectWeedSeedbank({ seasons: -1 })).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(dailyDenitrificationLossKgHa).not.toBeAny();
expectTypeOf(dailyNitrogenMineralizationKgHa).not.toBeAny();
expectTypeOf(isTrafficable).not.toBeAny();
expectTypeOf(k2oKgHaToElementalKKgHa).not.toBeAny();
expectTypeOf(nutrientMassBalance).not.toBeAny();
expectTypeOf(nutrientSufficiency).not.toBeAny();
expectTypeOf(p2o5KgHaToElementalPKgHa).not.toBeAny();
expectTypeOf(projectWeedSeedbank).not.toBeAny();
expectTypeOf(soilTestPpmToKgHa).not.toBeAny();
expectTypeOf(updateSoil).not.toBeAny();
expectTypeOf(updateSoilWithFlux).not.toBeAny();
expectTypeOf(waterStress).not.toBeAny();
