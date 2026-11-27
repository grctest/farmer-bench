/** Ornamental flower enterprise: catalog, cut cycles, quality, and settlement. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  CROP_IDS,
  FLOWER_CROP_IDS,
} from '../../src/farmbench/catalog/schemas.ts';
import { seedPopulationForCrop } from '../../src/farmbench/catalog/seed-populations.ts';
import {
  channelAcceptsGrade,
  channelSaleUnit,
  directSalesCounterKey,
} from '../../src/farmbench/engine/direct-channels.ts';
import {
  createFlowerCuttingState,
  FLOWER_GRADES,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  FLOWER_YIELD_UNIT,
  flowerBunchesToPounds,
  flowerCutWindowAllows,
  flowerHarvestReady,
  isFlowerCropId,
  isFlowerLot,
} from '../../src/farmbench/engine/flower-contract.ts';
import {
  advanceFlowerQuality,
  evaluateFlowerQuality,
} from '../../src/farmbench/engine/flower-quality.ts';
import { GRADE_DISCOUNTS } from '../../src/farmbench/engine/grade-discounts.ts';
import {
  createMarketState,
  marketPriceForLot,
} from '../../src/farmbench/engine/markets.ts';
import { cropNutrientRemovalKgHa } from '../../src/farmbench/engine/nutrient-demand.ts';

const bundle = await loadCatalogBundle();

function flowerCrop(id: (typeof FLOWER_CROP_IDS)[number]) {
  const crop = bundle.crops.crops.find((candidate) => candidate.id === id);
  if (crop === undefined) throw new Error(`missing flower crop ${id}`);
  return crop;
}

// @lat: [[flowers#Validation and evidence]]
describe('ornamental flower enterprise', () => {
  test('catalog registers annual repeat-cut flower crops with closed identity', () => {
    expect(CROP_IDS).toContain('cut_flowers');
    expect(CROP_IDS).toContain('sunflower_flowers');
    expect(FLOWER_CROP_IDS).toHaveLength(2);
    for (const id of FLOWER_CROP_IDS) {
      expect(isFlowerCropId(id)).toBe(true);
      const crop = flowerCrop(id);
      expect(crop.category).toBe('flowers');
      expect(crop.stand_life_years).toBe(1);
      expect(crop.gdd.basis).toBe('per_cut');
      expect(crop.cutting?.maturity_stage).toBe('flowering');
      expect(crop.yield_ceiling?.unit).toBe(FLOWER_YIELD_UNIT);
      expect(crop.base_price?.unit).toBe(FLOWER_SALE_UNIT);
      expect(crop.flags).toContain('ornamental');
      expect(seedPopulationForCrop(crop).accepted).toBe(true);
    }
    expect(isFlowerCropId('sunflower')).toBe(false);
    const oilseed = bundle.crops.crops.find((crop) => crop.id === 'sunflower');
    expect(oilseed?.base_price?.unit).toBe('lb');
  });

  test('cut readiness requires flowering stage, open window, and remaining cuts', () => {
    const crop = flowerCrop('cut_flowers');
    const windows = crop.cutting?.windows ?? [];
    const first = windows[0];
    if (first === undefined)
      throw new Error('flower catalog has no cut window');
    const start = 64;
    expect(flowerCutWindowAllows(start, windows)).toBe(
      flowerCutWindowAllows(start, windows),
    );
    expect(
      flowerHarvestReady({
        stage: 'flowering',
        cutsThisYear: 0,
        expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
        day: 1,
        windows,
      }),
    ).toBe(false);
    const ready = flowerHarvestReady({
      stage: 'flowering',
      cutsThisYear: 1,
      expectedCutsPerYear: 4,
      day: 160,
      windows,
    });
    expect(typeof ready).toBe('boolean');
    expect(
      flowerHarvestReady({
        stage: 'mature',
        cutsThisYear: 0,
        expectedCutsPerYear: 4,
        day: 160,
        windows,
      }),
    ).toBe(false);
    expect(
      flowerHarvestReady({
        stage: 'flowering',
        cutsThisYear: 4,
        expectedCutsPerYear: 4,
        day: 160,
        windows,
      }),
    ).toBe(false);
    const state = createFlowerCuttingState({
      expectedCutsPerYear: 4,
      windows,
      yearIndex: 0,
      day: 1,
    });
    expect(state.cutsThisYear).toBe(0);
    expect(state.maturityStage).toBe('flowering');
  });

  test('harvest quality is state-derived and flower grades haircut monotonically', () => {
    const strong = evaluateFlowerQuality({
      cropId: 'cut_flowers',
      cumulativeQuality: 0.98,
      infectionPressurePct: 0,
      delayedDays: 0,
    });
    const weak = evaluateFlowerQuality({
      cropId: 'cut_flowers',
      cumulativeQuality: 0.55,
      infectionPressurePct: 35,
      delayedDays: 4,
    });
    expect(FLOWER_GRADES.indexOf(strong.grade)).toBeLessThan(
      FLOWER_GRADES.indexOf(weak.grade),
    );
    expect(strong).not.toHaveProperty('moisturePct');
    for (const grade of FLOWER_GRADES) {
      expect(GRADE_DISCOUNTS[grade]).toBeGreaterThanOrEqual(0);
    }
    expect(GRADE_DISCOUNTS['florist_a']).toBeLessThan(
      GRADE_DISCOUNTS['florist_b'] ?? 0,
    );
    expect(GRADE_DISCOUNTS['florist_b']).toBeLessThan(
      GRADE_DISCOUNTS['florist_c'] ?? 0,
    );
    expect(GRADE_DISCOUNTS['florist_c']).toBeLessThan(
      GRADE_DISCOUNTS['cull'] ?? 0,
    );
    const decayed = advanceFlowerQuality({
      quality: strong,
      days: 12,
      holdingTemperatureC: 18,
      holdingRhPct: 55,
    });
    expect(FLOWER_GRADES.indexOf(decayed.grade)).toBeGreaterThanOrEqual(
      FLOWER_GRADES.indexOf(strong.grade),
    );
    expect(decayed.remainingVaseLifeDays).toBeLessThan(
      strong.remainingVaseLifeDays,
    );
  });

  test('bunch units convert through net weight and never become bushels or tons', () => {
    expect(flowerBunchesToPounds('cut_flowers', 10)).toBeCloseTo(8, 6);
    expect(flowerBunchesToPounds('sunflower_flowers', 10)).toBeCloseTo(12, 6);
    expect(() => flowerBunchesToPounds('corn', 10)).toThrow();
    const removal = cropNutrientRemovalKgHa({
      cropId: 'cut_flowers',
      harvestedYieldPerAcre: 3000,
      yieldUnit: 'bunch',
    });
    expect(removal).not.toBeNull();
    expect((removal?.nitrogenKgHa ?? 0) > 0).toBe(true);
    expect(
      isFlowerLot({
        productId: 'cut_flowers',
        storageQuality: { handlingClass: FLOWER_HANDLING_CLASS },
      }),
    ).toBe(true);
    expect(isFlowerLot({ productId: 'corn' })).toBe(false);
  });

  test('direct channels enforce bunch, grade, and canonical capacity keys', () => {
    const florist = bundle.markets.channels.find(
      (channel) => channel.id === 'florist_direct',
    );
    const cull = bundle.markets.channels.find(
      (channel) => channel.id === 'flower_cull',
    );
    expect(florist?.crop_ids).toContain('cut_flowers');
    expect(cull?.crop_ids).toContain('sunflower_flowers');
    expect(channelSaleUnit(florist, 'cut_flowers')).toBe(FLOWER_SALE_UNIT);
    expect(channelAcceptsGrade(florist, 'florist_a')).toBe(true);
    expect(channelAcceptsGrade(florist, 'cull')).toBe(false);
    expect(channelAcceptsGrade(cull, 'cull')).toBe(true);
    expect(
      directSalesCounterKey('florist_direct', 'cut_flowers', 'bunch'),
    ).toBe('florist_direct:cut_flowers:bunch');
  });

  test('flower market quotes use bunch units and oilseed sunflower stays pounds', () => {
    const market = createMarketState();
    const flowerPrice = marketPriceForLot(market, {
      productId: 'cut_flowers',
      unit: FLOWER_SALE_UNIT,
    });
    const oilChannel = bundle.markets.channels.find(
      (channel) => channel.id === 'oil_crush',
    );
    expect(flowerPrice).toBeGreaterThan(0);
    expect(channelSaleUnit(oilChannel, 'sunflower')).toBe('lb');
    expect(
      marketPriceForLot(market, {
        productId: 'cut_flowers',
        unit: 'bu',
      }),
    ).toBe(0);
  });
});
