/** Acceptance regressions for the corn entity-readiness findings (F-CORN-01..04). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyCropNutrientUptake,
  nitrogenFruitSetFactor,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  foragePriceFactor,
  harvestToInventory,
} from '../../../src/farmbench/engine/harvest.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  createCropStand,
  STAGE_GDD_FRACTIONS,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  crustingEmergenceLossFraction,
  crustingStandFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[crop-operations#Crop operations#Nutrient uptake and settlement]]
describe('F-CORN-01 corn VT nitrogen-to-quality coupling', () => {
  test('low soil N at VT lowers the fruit-set factor but adequate N stays neutral', () => {
    const lean = nitrogenFruitSetFactor('corn', 50, 100, 'flowering');
    const fed = nitrogenFruitSetFactor('corn', 100, 100, 'flowering');
    expect(lean).toBeCloseTo(0.5, 6);
    expect(lean).toBeLessThan(1);
    expect(fed).toBe(1);
    expect(
      nitrogenFruitSetFactor('corn_early', 50, 100, 'flowering'),
    ).toBeLessThan(1);
  });

  test('corn is neutral before VT and pumpkin/dry-bean and other crops are unchanged', () => {
    expect(nitrogenFruitSetFactor('corn', 50, 100)).toBe(1);
    expect(nitrogenFruitSetFactor('corn', 50, 100, 'vegetative')).toBe(1);
    expect(nitrogenFruitSetFactor('corn', 50, 100, 'grain_fill')).toBe(1);
    expect(nitrogenFruitSetFactor('soybean', 50, 100, 'flowering')).toBe(1);
    expect(nitrogenFruitSetFactor('pumpkin', 100, 100)).toBe(1);
    expect(nitrogenFruitSetFactor('pumpkin', 200, 100)).toBeCloseTo(0.7375, 6);
    expect(nitrogenFruitSetFactor('dry_bean', 200, 100)).toBeLessThan(1);
    expect(nitrogenFruitSetFactor('corn', 0, 0, 'flowering')).toBe(1);
  });

  test('the VT penalty reaches persisted nutrient quality, not only the helper', () => {
    const base = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1425,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    const soil = {
      ...createSoil('loam'),
      nitrogenKgHa: 20,
      nitrateNitrogenKgHa: 20,
      ammoniumNitrogenKgHa: 0,
      phosphorusKgHa: 500,
      potassiumKgHa: 800,
    };
    const vegetative = applyCropNutrientUptake(
      soil,
      { ...base, stage: 'vegetative', gddAccrued: 1000 },
      50,
    );
    const tasselling = applyCropNutrientUptake(
      soil,
      { ...base, stage: 'flowering', gddAccrued: 1000 },
      50,
    );
    expect(tasselling.nutrientQuality).toBeLessThan(vegetative.nutrientQuality);
  });
});

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
describe('F-CORN-02 forage price factor reaches the lot and settlement', () => {
  test('an early clean forage cut carries the published premium on the lot', () => {
    const lot = harvestToInventory({
      id: 'L-forage-early',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 460,
      forageUse: true,
      forageDaysDelayed: 0,
      forageRainedOn: false,
    });
    expect(foragePriceFactor({ daysDelayed: 0, rainedOn: false })).toBe(1.08);
    expect(lot.foragePriceFactor).toBe(1.08);
    expect(lot.valueCents).toBe(49_700);
    const settled = settledLotPriceCents({
      quantity: lot.quantity,
      valueCentsPerUnit: Math.round(lot.valueCents / lot.quantity),
      marketPriceCentsPerUnit: 600,
      grade: lot.grade ?? 'US No. 1',
    });
    expect(settled.settledValueCentsPerUnit).toBe(497);
    expect(settled.priceCentsPerUnit).toBe(497);
  });

  test('a mature grain lot is unchanged and a late/rained-on cut takes the haircut', () => {
    const grain = harvestToInventory({
      id: 'L-grain',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 460,
    });
    expect(grain.valueCents).toBe(46_000);
    expect(grain.foragePriceFactor).toBeUndefined();

    const late = harvestToInventory({
      id: 'L-forage-late',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 460,
      forageUse: true,
      forageDaysDelayed: 20,
      forageRainedOn: false,
    });
    const rained = harvestToInventory({
      id: 'L-forage-rain',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 460,
      forageUse: true,
      forageDaysDelayed: 0,
      forageRainedOn: true,
    });
    expect(late.valueCents).toBeLessThan(grain.valueCents);
    expect(rained.valueCents).toBeLessThan(grain.valueCents);
    expect(rained.valueCents).toBeLessThan(late.valueCents + 100_000);
    expect(rained.foragePriceFactor).toBeCloseTo(0.918, 6);
  });
});

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
describe('F-CORN-03 legacy crusting helper delegates to the live curve', () => {
  test('the deprecated stand factor is the survival view of the live loss', () => {
    expect(crustingEmergenceLossFraction(75, 'loam')).toBeCloseTo(0.35, 6);
    expect(1 - crustingStandFactor(75, 7)).toBeCloseTo(
      crustingEmergenceLossFraction(75, 'loam'),
      6,
    );
    expect(crustingStandFactor(10, 7)).toBe(1);
    expect(crustingStandFactor(75, 20)).toBe(1);
  });

  test('the live curve is unchanged for unaffected soil and below threshold', () => {
    expect(crustingEmergenceLossFraction(75, 'sand')).toBe(0);
    expect(crustingEmergenceLossFraction(25, 'clay_loam')).toBe(0);
    expect(crustingEmergenceLossFraction(75, 'clay_loam')).toBeCloseTo(0.35, 6);
  });
});

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
describe('F-CORN-04 structured catalog window in get_crop_guide', () => {
  test('corn returns exact catalog windows, maturity GDD and staged targets', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide is not registered');
    const state = buildStartingState(fixture);
    const result = tool.invoke(state, { crop: 'corn' }, { catalog: fixture });
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    const data = result.data as {
      crop: string;
      window: {
        planting: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        };
        optimal: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        } | null;
        harvest: {
          start: { month: number; day: number } | null;
          end: { month: number; day: number } | null;
        };
        toMaturityGDays: number;
      } | null;
      stages: readonly { stage: string; gddTarget: number }[];
      bulletin: { stages: readonly string[] };
    };
    const definition = findCropDefinition(fixture.crops, 'corn');
    if (definition === undefined)
      throw new Error('corn is missing from catalog');
    expect(data.window?.planting).toEqual({
      start: definition.planting.window.start,
      end: definition.planting.window.end,
    });
    expect(data.window?.planting.start).toEqual({ month: 4, day: 15 });
    expect(data.window?.planting.end).toEqual({ month: 6, day: 5 });
    expect(data.window?.optimal).toEqual({
      start: { month: 4, day: 25 },
      end: { month: 5, day: 20 },
    });
    expect(data.window?.harvest).toEqual({
      start: { month: 9, day: 20 },
      end: { month: 11, day: 10 },
    });
    expect(data.window?.toMaturityGDays).toBe(1425);
    expect(
      data.stages.find((entry) => entry.stage === 'flowering')?.gddTarget,
    ).toBe(Math.round(STAGE_GDD_FRACTIONS.flowering * 1425));
    expect(data.bulletin.stages).toContain('flowering');
  });

  test('unknown crops and missing catalogs stay OK with a null window', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide is not registered');
    const state = buildStartingState(fixture);
    const unknown = tool.invoke(
      state,
      { crop: 'not_a_real_crop' },
      { catalog: fixture },
    );
    expect(unknown.code).toBe('OK');
    expect(unknown.state).toBe(state);
    expect((unknown.data as { window: unknown }).window).toBeNull();
    expect((unknown.data as { stages: readonly unknown[] }).stages).toEqual([]);
    expect((unknown.data as { bulletin: unknown }).bulletin).toBeDefined();
    const noCatalog = tool.invoke(state, { crop: 'corn' });
    expect(noCatalog.code).toBe('OK');
    expect((noCatalog.data as { window: unknown }).window).toBeNull();
  });

  test('the shared stage fractions keep stageForGdd boundaries stable', () => {
    expect(stageForGdd(0, 1425)).toBe('planted');
    expect(stageForGdd(STAGE_GDD_FRACTIONS.vegetative * 1425 - 1, 1425)).toBe(
      'emergence',
    );
    expect(stageForGdd(STAGE_GDD_FRACTIONS.flowering * 1425, 1425)).toBe(
      'flowering',
    );
    expect(stageForGdd(1425, 1425)).toBe('mature');
  });
});
