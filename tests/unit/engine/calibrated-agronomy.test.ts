/** Calibrated agronomy tables from Plan 29 batch 1. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  celsiusDaysToFahrenheitDays,
  fahrenheitDaysToCelsiusDays,
  GDD_FAHRENHEIT_PER_CELSIUS_DAY,
} from '../../../src/farmbench/core/units.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  calibratedPlantingCropForCrop,
  calibratedPlantingSoilTempGate,
  calibratedPlantingYieldFactor,
  crustingEmergenceLossFraction,
  floweringHeatYieldFactor,
  REPLANT_TRIGGERS,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  CONTINUOUS_CORN_YIELD_PENALTY_PCT,
  continuousCornYieldFactor,
  etDeficitYieldFactor,
  kyForCropStage,
  WATER_STRESS_KY,
} from '../../../src/farmbench/engine/yield.ts';

// @lat: [[unit-engine#Engine unit tests#calibrated agronomy bands (Plan 29 batch 1)]]
describe('calibrated agronomy bands (Plan 29 batch 1)', () => {
  test('GDD stays Celsius-days internally and converts by scaling only', () => {
    expect(GDD_FAHRENHEIT_PER_CELSIUS_DAY).toBe(1.8);
    expect(celsiusDaysToFahrenheitDays(1425)).toBeCloseTo(2565, 10);
    expect(fahrenheitDaysToCelsiusDays(2700)).toBeCloseTo(1500, 10);
    expect(celsiusDaysToFahrenheitDays(0)).toBe(0);
  });

  test('planting-delay tiers match the canonical per-crop table', () => {
    expect(calibratedPlantingCropForCrop('corn_early')).toBe('corn_early');
    expect(calibratedPlantingCropForCrop('barley')).toBe('spring_grain');
    expect(calibratedPlantingCropForCrop('winter_wheat')).toBe('winter_wheat');
    expect(calibratedPlantingCropForCrop('unmapped_crop')).toBeNull();
    expect(CALIBRATED_PLANTING_WINDOWS.corn.optimalStartDay).toBe(115);
    expect(CALIBRATED_PLANTING_WINDOWS.corn.optimalEndDay).toBe(140);
    // Corn: optimum Apr 25-May 20 (DOY 115-140) matches the catalog; early
    // planting loses 0.4%/day, late -0.5%/day through the RMA final day 151
    // and -1.5%/day after.
    expect(calibratedPlantingYieldFactor('corn', 105)).toBeCloseTo(0.96);
    expect(calibratedPlantingYieldFactor('corn', 121)).toBe(1);
    expect(calibratedPlantingYieldFactor('corn', 140)).toBe(1);
    expect(calibratedPlantingYieldFactor('corn', 145)).toBeCloseTo(0.975);
    expect(calibratedPlantingYieldFactor('corn', 151)).toBeCloseTo(0.935);
    // Soybean: catalog optimum May 20-Jun 5 (DOY 140-156), then -0.4%/day
    // through Jun 16 and -1.2%/day after. A Jun 1 plant inside the published
    // window keeps full fitness so the guide does not punish its own advice.
    expect(calibratedPlantingYieldFactor('soybean', 145)).toBe(1);
    expect(calibratedPlantingYieldFactor('soybean', 156)).toBe(1);
    expect(calibratedPlantingYieldFactor('soybean', 157)).toBeCloseTo(0.996);
    expect(calibratedPlantingYieldFactor('soybean', 167)).toBeCloseTo(0.948);
    // Spring grains: -1.0%/day after May 1.
    expect(calibratedPlantingYieldFactor('spring_grain', 125)).toBeCloseTo(
      0.96,
    );
    expect(() => calibratedPlantingYieldFactor('corn', 0)).toThrow(RangeError);
  });

  test('planting soil-temperature gates use the canonical minima', () => {
    expect(calibratedPlantingSoilTempGate('corn', 10)).toBe(true);
    expect(calibratedPlantingSoilTempGate('corn', 9.9)).toBe(false);
    expect(calibratedPlantingSoilTempGate('soybean', 10)).toBe(true);
    expect(calibratedPlantingSoilTempGate('spring_grain', 3)).toBe(true);
    expect(calibratedPlantingSoilTempGate('spring_grain', 2.9)).toBe(false);
  });

  test('crusting cuts emergence 20-35% for heavy rain on loam soils', () => {
    expect(crustingEmergenceLossFraction(25, 'loam')).toBe(0);
    expect(crustingEmergenceLossFraction(30, 'sand')).toBe(0);
    expect(crustingEmergenceLossFraction(25.1, 'loam')).toBeGreaterThan(0.2);
    expect(crustingEmergenceLossFraction(25.1, 'loam')).toBeLessThan(0.21);
    expect(crustingEmergenceLossFraction(75, 'clay_loam')).toBeCloseTo(
      0.35,
      10,
    );
    expect(crustingEmergenceLossFraction(200, 'loam')).toBeCloseTo(0.35, 10);
  });

  test('replant triggers use population thresholds before the deadlines', () => {
    expect(REPLANT_TRIGGERS.corn.thresholdPlantsPerAcre).toBe(18_000);
    expect(REPLANT_TRIGGERS.soybean.thresholdPlantsPerAcre).toBe(65_000);
    expect(replantTriggered('corn', 18_000, 120)).toBe(false);
    expect(replantTriggered('corn', 17_999, 120)).toBe(true);
    expect(replantTriggered('corn', 10_000, 146)).toBe(false);
    expect(replantTriggered('soybean', 64_999, 161)).toBe(true);
    expect(replantTriggered('soybean', 64_999, 162)).toBe(false);
  });

  test('flowering heat loss is stage- and crop-specific', () => {
    expect(floweringHeatYieldFactor('corn', 'VT_R1', 30, 5)).toBe(1);
    expect(floweringHeatYieldFactor('corn', 'vegetative', 40, 5)).toBe(1);
    expect(floweringHeatYieldFactor('corn', 'VT_R1', 36, 2)).toBeCloseTo(0.85);
    // Soybean needs more than three consecutive hot days at R1-R2.
    expect(floweringHeatYieldFactor('soybean', 'R1_R2', 38, 3)).toBe(1);
    expect(floweringHeatYieldFactor('soybean', 'R1_R2', 38, 4)).toBeCloseTo(
      0.88,
    );
    expect(
      floweringHeatYieldFactor('small_grain', 'anthesis', 33, 1),
    ).toBeCloseTo(0.96);
  });

  test('Ky water-stress factors use the canonical crop/stage table', () => {
    expect(WATER_STRESS_KY.corn.overall).toBe(1.3);
    expect(kyForCropStage('corn', 'VT_R1')).toBe(1.5);
    expect(kyForCropStage('corn', 'unknown_stage')).toBe(1.3);
    // 1 - Y/Ym = Ky * (1 - ETa/ETm); a 50% ET deficit at VT costs 75%.
    expect(etDeficitYieldFactor('corn', 50, 100, 'VT_R1')).toBeCloseTo(0.25);
    expect(etDeficitYieldFactor('corn', 50, 100)).toBeCloseTo(0.35);
    expect(etDeficitYieldFactor('soybean', 100, 100)).toBe(1);
    expect(() => etDeficitYieldFactor('alfalfa', 5, 0)).toThrow(RangeError);
  });

  test('continuous corn carries a 5-15% yield-ceiling penalty', () => {
    expect(CONTINUOUS_CORN_YIELD_PENALTY_PCT.minimum).toBe(5);
    expect(continuousCornYieldFactor(1)).toBe(1);
    expect(continuousCornYieldFactor(2)).toBeCloseTo(0.95);
    expect(continuousCornYieldFactor(3)).toBeCloseTo(0.9);
    expect(continuousCornYieldFactor(6)).toBeCloseTo(0.85);
    expect(() => continuousCornYieldFactor(0)).toThrow(RangeError);
  });
});

expectTypeOf(calibratedPlantingYieldFactor).not.toBeAny();
expectTypeOf(etDeficitYieldFactor).not.toBeAny();
expectTypeOf(continuousCornYieldFactor).not.toBeAny();
