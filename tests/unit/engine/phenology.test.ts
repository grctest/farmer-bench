/** Phenology. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import {
  advanceCropStandTick,
  advanceStandDay,
  createCropStand,
  dailyQualityProduct,
  gddForDay,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import {
  biologicalYield,
  harvestedYield,
  yieldPotential,
} from '../../../src/farmbench/engine/yield.ts';

// @lat: [[unit-engine#Engine unit tests#phenology]]
describe('phenology', () => {
  test('gdd uses crop base temperature', () => {
    expect(gddForDay(10, 12, 24)).toBe(8);
    expect(gddForDay(10, 5, 8)).toBe(0);
  });

  test('caps maximum temperature at the crop upper threshold', () => {
    expect(gddForDay(10, 20, 40, 30)).toBe(15);
    expect(() => gddForDay(10, 20, 40, 10)).toThrow(RangeError);
  });

  test('stage progresses with gdd', () => {
    expect(stageForGdd(0, 1000)).toBe('planted');
    expect(stageForGdd(200, 1000)).toBe('vegetative');
    expect(stageForGdd(1000, 1000)).toBe('mature');
  });

  test('rejects invalid GDD values, targets, and quality sensitivities', () => {
    expect(() => gddForDay(10, 20, 10)).toThrow(RangeError);
    expect(() => stageForGdd(Number.NaN, 1000)).toThrow(RangeError);
    expect(() => stageForGdd(0, 0)).toThrow(RangeError);
    expect(() =>
      dailyQualityProduct({
        waterQuality: 1.1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
      }),
    ).toThrow(RangeError);
    expect(() =>
      dailyQualityProduct({
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        sensitivities: [1, 1, 1, 1, 1, 1],
      }),
    ).toThrow(RangeError);
  });

  test('validates crop targets and tick calendar coordinates', () => {
    const standInput = {
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    };
    const stand = createCropStand(standInput);
    expect(() => createCropStand({ ...standInput, gddTarget: 0 })).toThrow(
      RangeError,
    );
    expect(() =>
      createCropStand({ ...standInput, upperTempC: standInput.baseTempC }),
    ).toThrow(RangeError);
    expect(() =>
      advanceCropStandTick(stand, {
        day: 366,
        yearIndex: 0,
        phase: 'morning',
        gdd: 0,
        quality: {
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          sensitivities: stand.sensitivities,
        },
      }),
    ).toThrow(RangeError);
  });

  test('daily quality product weights sensitivities', () => {
    const qualityProduct = dailyQualityProduct({
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    });
    expect(qualityProduct).toBe(1);
  });

  test('advance stand accumulates gdd and quality', () => {
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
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

  test('closes one GDD-weighted quality record at Night, not per tick', () => {
    let stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    stand = {
      ...stand,
      sensitivities: [0, 0, 1, 0, 0, 0],
    };
    const thermalQuality = [0.2, 0.8, 0.5, 0.5];
    const gdd = [1, 3, 0, 0];
    const phases = ['morning', 'afternoon', 'evening', 'night'] as const;
    for (let index = 0; index < phases.length; index += 1) {
      const phase = phases[index];
      const quality = thermalQuality[index];
      if (phase === undefined || quality === undefined) {
        throw new Error('test phase or quality sample is missing');
      }
      stand = advanceCropStandTick(stand, {
        day: 1,
        yearIndex: 0,
        phase,
        gdd: gdd[index] ?? 0,
        quality: {
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: quality,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          sensitivities: stand.sensitivities,
        },
      });
      if (phase !== 'night') {
        expect(stand.qualityHistory).toHaveLength(0);
      }
    }

    expect(stand.qualityHistory).toHaveLength(1);
    expect(stand.qualityHistory[0]).toMatchObject({
      day: 1,
      tickCount: 4,
    });
    expect(stand.qualityHistory[0]?.thermalQuality).toBeCloseTo(0.65);
    expect(stand.qualityHistory[0]?.dailyQuality).toBeCloseTo(0.65);
    expect(stand.cumulativeQuality).toBeCloseTo(0.65);
    expect(stand.qualityAccumulator).toBeNull();
  });

  test('uses Liebig stress for daily biomass and a seasonal quality index', () => {
    let stand = createCropStand({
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
    const sensitivities = stand.sensitivities;
    stand = advanceCropStandTick(stand, {
      day: 1,
      yearIndex: 0,
      phase: 'night',
      gdd: 100,
      quality: {
        waterQuality: 1,
        nutrientQuality: 0.2,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        sensitivities,
      },
    });
    expect(stand.biologicalYieldPerAcre).toBeCloseTo(4);
    expect(stand.qualityHistory[0]?.growthSufficiency).toBeCloseTo(0.2);

    stand = advanceCropStandTick(stand, {
      day: 2,
      yearIndex: 0,
      phase: 'night',
      gdd: 900,
      quality: {
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        sensitivities,
      },
    });
    expect(stand.biologicalYieldPerAcre).toBeCloseTo(184);
    expect(stand.cumulativeQuality).toBeCloseTo(0.6 ** (1 / 6));
  });
});

// @lat: [[unit-engine#Engine unit tests#yield and harvest]]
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
      id: 'L-WO-001',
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

  test('rejects harvested lots without an ID', () => {
    expect(() =>
      harvestToInventory({
        id: '',
        cropId: 'corn',
        harvestedQuantity: 1,
        unit: 'bu',
        valueCentsPerUnit: 500,
      }),
    ).toThrow(/ID/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceCropStandTick).not.toBeAny();
expectTypeOf(advanceStandDay).not.toBeAny();
expectTypeOf(biologicalYield).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(dailyQualityProduct).not.toBeAny();
expectTypeOf(gddForDay).not.toBeAny();
expectTypeOf(harvestToInventory).not.toBeAny();
expectTypeOf(harvestedYield).not.toBeAny();
expectTypeOf(stageForGdd).not.toBeAny();
expectTypeOf(yieldPotential).not.toBeAny();
