import { describe, expect, test } from 'bun:test';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import {
  advanceStandDay,
  dailyQualityProduct,
  gddForDay,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import {
  biologicalYield,
  harvestedYield,
  yieldPotential,
} from '../../../src/farmbench/engine/yield.ts';

describe('phenology', () => {
  test('gdd uses crop base temperature', () => {
    expect(gddForDay(10, 12, 24)).toBe(8);
    expect(gddForDay(10, 5, 8)).toBe(0);
  });

  test('stage progresses with gdd', () => {
    expect(stageForGdd(0, 1000)).toBe('planted');
    expect(stageForGdd(200, 1000)).toBe('vegetative');
    expect(stageForGdd(1000, 1000)).toBe('mature');
  });

  test('daily quality product weights sensitivities', () => {
    const q = dailyQualityProduct({
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    });
    expect(q).toBe(1);
  });

  test('advance stand accumulates gdd and quality', () => {
    const stand = {
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 1,
      stage: 'planted' as const,
      gddAccrued: 0,
      dailyQuality: 0,
      populationFactor: 1,
      seedQuality: 1,
    };
    const next = advanceStandDay(stand, 12, 24, {
      waterQuality: 0.9,
      nutrientQuality: 0.9,
      thermalQuality: 0.9,
      pestQuality: 0.9,
      physicalQuality: 0.9,
      managementQuality: 0.9,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    });
    expect(next.gddAccrued).toBe(8);
    expect(next.dailyQuality).toBeGreaterThan(0);
  });
});

describe('yield and harvest', () => {
  test('yield potential and biological yield', () => {
    const potential = yieldPotential({
      catalogMaxYield: 200,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      seedQuality: 1,
      populationFactor: 1,
    });
    expect(potential).toBe(200);
    expect(biologicalYield(potential, 0.8)).toBe(160);
    expect(harvestedYield(160, 0.95, 0.98)).toBeCloseTo(148.96);
  });

  test('harvest creates inventory lot', () => {
    const lot = harvestToInventory({
      cropId: 'corn',
      harvestedQuantity: 160,
      unit: 'bu',
      moisturePct: 15,
      testWeight: 56,
      grade: 'grade_1',
      valueCentsPerUnit: 500,
    });
    expect(lot.productId).toBe('corn');
    expect(lot.quantity).toBe(160);
    expect(lot.valueCents).toBe(80000);
  });
});
