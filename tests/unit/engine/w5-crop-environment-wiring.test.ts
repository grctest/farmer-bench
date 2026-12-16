/** Focused, isolated coverage for W5 crop-environment wiring. */
import { describe, expect, test } from 'bun:test';
import {
  cropWeatherStress,
  floweringHeatGroup,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { leafWetnessHours } from '../../../src/farmbench/engine/pests.ts';
import { sprayStopBreach } from '../../../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  crustingEmergenceLossFraction,
  floweringHeatYieldFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';

// @lat: [[unit-engine#Engine unit tests#w5-crop-environment-wiring]]
function cropField(input: {
  readonly cropId: string;
  readonly texture: string;
  readonly stage: string;
  readonly precipMm?: number;
  readonly relativeHumidityPct?: number;
  readonly plantingDay?: number;
  readonly crustRain48hMm?: number;
  readonly populationFactor?: number;
}): FarmState['fields'][number] {
  return {
    id: 'f1',
    soilClass: 'loam',
    soil: {
      texture: input.texture,
      waterMm: 120,
      saturation: 0.463,
      phosphorusKgHa: 20,
      potassiumKgHa: 130,
      nitrogenKgHa: 60,
    },
    cropStand: {
      cropId: input.cropId,
      stage: input.stage,
      plantingDay: input.plantingDay ?? 60,
      plantingYear: 0,
      gddTarget: 1200,
      gddAccrued: 0,
      baseTempC: 10,
      populationFactor: input.populationFactor ?? 1,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      qualityAccumulator: null,
      qualityHistory: [],
      cumulativeQuality: 1,
      dailyQuality: 1,
      ...(input.crustRain48hMm === undefined
        ? {}
        : { crustRain48hMm: input.crustRain48hMm }),
    },
  } as unknown as FarmState['fields'][number];
}

describe('W5 crop-environment wiring', () => {
  test('crusting thins a pre-emergence stand and triggers a replant', () => {
    const stand = cropField({
      cropId: 'corn',
      texture: 'loam',
      stage: 'planted',
      precipMm: 40,
      crustRain48hMm: 24,
      populationFactor: 0.7,
    });
    const stress = cropWeatherStress({
      field: stand,
      weather: {
        day: 60,
        precipMm: 40,
        tMinC: 12,
        tMaxC: 20,
        relativeHumidityPct: 80,
      } as never,
      drought: false,
      workOrders: [],
      ticks: 240,
    });
    expect(stress.crustRain48hMm).toBeCloseTo(31);
    expect(stress.crustLossFraction).toBeGreaterThan(0);
    expect(stress.replantTarget).toBe(32_000);
    expect(stress.emergedPlants ?? 0).toBeLessThan(32_000);
    expect(stress.replantRecommended).toBe(true);
    expect(stress.crustEmergenceFactor).toBeLessThan(1);
  });

  test('crust loss fraction is zero outside the calibrated band', () => {
    expect(crustingEmergenceLossFraction(10, 'loam')).toBe(0);
    expect(crustingEmergenceLossFraction(60, 'sand')).toBe(0);
  });

  test('leaf-wetness hours rise with humidity at fixed rain', () => {
    const base = { precipMm: 0, tMinC: 4, tMaxC: 18 };
    expect(leafWetnessHours({ ...base, humidityPct: 95 })).toBeGreaterThan(
      leafWetnessHours({ ...base, humidityPct: 40 }),
    );
  });

  test('corn disease pressure bootstraps from wet weather on a clean stand', () => {
    const field = cropField({
      cropId: 'corn',
      texture: 'loam',
      stage: 'vegetative',
    });
    const stand = {
      ...field,
      cropStand: { ...field.cropStand!, gddAccrued: 480 },
    };
    const wet = cropWeatherStress({
      field: stand,
      weather: {
        day: 120,
        precipMm: 12,
        tMinC: 12,
        tMaxC: 22,
        relativeHumidityPct: 90,
      } as never,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    const dry = cropWeatherStress({
      field: stand,
      weather: {
        day: 120,
        precipMm: 0,
        tMinC: 20,
        tMaxC: 28,
        relativeHumidityPct: 40,
      } as never,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    expect(wet.infectionPressure).toBeGreaterThan(0);
    expect(dry.infectionPressure).toBe(0);
  });

  test('flowering heat group maps catalog ids to calibrated stages', () => {
    expect(floweringHeatGroup('corn_early')).toEqual({
      crop: 'corn',
      stage: 'VT_R1',
    });
    expect(floweringHeatGroup('soybean')).toEqual({
      crop: 'soybean',
      stage: 'R1_R2',
    });
    expect(floweringHeatGroup('winter_wheat')).toEqual({
      crop: 'small_grain',
      stage: 'anthesis',
    });
    expect(floweringHeatYieldFactor('corn', 'VT_R1', 36, 2)).toBeLessThan(1);
    expect(floweringHeatYieldFactor('corn', 'vegetative', 36, 2)).toBe(1);
  });

  test('spray stop breach reads wind and rain cutoffs', () => {
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'x',
      rateLPerAcre: 1,
      acres: 1,
      stopRule: { windKphMax: 10, rainRisk: 1 },
    };
    expect(
      sprayStopBreach({
        effectData,
        weather: { windKph: 5, precipMm: 0 },
      }).breached,
    ).toBe(false);
    expect(
      sprayStopBreach({
        effectData,
        weather: { windKph: 20, precipMm: 0 },
      }).reasons,
    ).toContain('wind');
    expect(
      sprayStopBreach({
        effectData,
        weather: { windKph: 5, precipMm: 4 },
      }).reasons,
    ).toContain('rain');
  });
});
