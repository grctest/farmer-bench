/** Acceptance regressions for the winter-wheat entity-readiness findings (WW-01..WW-12). */
import { beforeAll, describe, expect, test } from 'bun:test';
import {
  cropHarvestRunDayWindow,
  findCropDefinition,
  loadCropCatalog,
  parseCropCatalog,
} from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  clampVarietyGddTarget,
  fungicideSprayedAtHead,
  VARIETY_GDD_TARGET_BAND_FRACTION,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  harvestToInventory,
  SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT,
  SPROUT_NO3_GRADE_PCT,
  SPROUT_SAMPLE_GRADE_PCT,
  sproutDamagePctForHarvest,
} from '../../../src/farmbench/engine/harvest.ts';
import {
  GRADE_DISCOUNTS,
  settledLotPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  advanceCropStandTick,
  createCropStand,
  vernalizationProgress,
  vernalizationSatisfied,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  contractSettlementMode,
  PLANTING_SLOPES,
  plantingDateYieldFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { VARIETIES } from '../../../src/farmbench/engine/varieties.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function wheatStand(vernalizationHours: number) {
  return createCropStand({
    cropId: 'winter_wheat',
    baseTempC: 0,
    upperTempC: 25,
    gddTarget: 1650,
    plantingDay: 185,
    plantingYear: 0,
    vernalizationIncluded: true,
    vernalizationHours,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 80,
    yieldUnit: 'bu',
  });
}

function dailyQuality() {
  return {
    waterQuality: 1,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
    sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] as const,
  };
}

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
describe('WW-12 seed population acceptance is enforced at catalog load', () => {
  test('the shipped catalog loads with an accepted winter-wheat population', async () => {
    const loaded = await loadCropCatalog();
    expect(
      loaded.crops.find((crop) => crop.id === 'winter_wheat'),
    ).toBeDefined();
  });

  test('an out-of-band winter-wheat seed rate fails load with a named error', () => {
    const fixture = requireCatalog();
    const crops = fixture.crops.crops.map((crop) =>
      crop.id === 'winter_wheat'
        ? {
            ...crop,
            planting: {
              ...crop.planting,
              seed_rates: crop.planting.seed_rates.map((rate) => ({
                ...rate,
                quantity: 1,
              })),
            },
          }
        : crop,
    );
    expect(() => parseCropCatalog({ schema_version: 1, crops })).toThrow(
      /winter_wheat seed population/,
    );
  });
});

describe('WW-08 applied winter-wheat planting optimum matches the catalog', () => {
  test('the legacy slope optimum is the catalog optimal-window midpoint', () => {
    expect(PLANTING_SLOPES.winter_wheat.optimalDay).toBe(253);
    expect(plantingDateYieldFactor('winter_wheat', 253)).toBe(1);
    expect(plantingDateYieldFactor('winter_wheat', 280)).toBeLessThan(1);
  });

  test('the calibrated curve adds an autumn optimum and late haircut', () => {
    expect(calibratedPlantingCropForCrop('winter_wheat')).toBe('winter_wheat');
    expect(calibratedPlantingYieldFactor('winter_wheat', 253)).toBe(1);
    expect(calibratedPlantingYieldFactor('winter_wheat', 268)).toBeLessThan(1);
    expect(calibratedPlantingYieldFactor('winter_wheat', 290)).toBeLessThan(
      calibratedPlantingYieldFactor('winter_wheat', 268),
    );
  });
});

describe('WW-06 wheat spot-fallback settlement is reachable', () => {
  test('signed wheat settles as contract; unsigned settles at the 0.8 fallback', () => {
    expect(contractSettlementMode('winter_wheat', true)).toBe('contract');
    expect(contractSettlementMode('winter_wheat', false)).toBe('spot_fallback');
    expect(CONTRACT_FALLBACK_FACTOR).toBeCloseTo(0.8, 6);
  });
});

describe('WW-11 caller-supplied GDD target is clamped to the catalog authority', () => {
  test('registered variety GDD matches the catalog target', () => {
    const variety = VARIETIES.find((v) => v.cropId === 'winter_wheat');
    expect(variety?.gddToMaturity).toBe(1650);
  });

  test('an in-band target passes and an out-of-band target is clamped', () => {
    expect(clampVarietyGddTarget(1650, 1650)).toBe(1650);
    expect(clampVarietyGddTarget(undefined, 1650)).toBe(1650);
    const high = 1650 * (1 + VARIETY_GDD_TARGET_BAND_FRACTION);
    expect(clampVarietyGddTarget(5000, 1650)).toBeCloseTo(high, 6);
    expect(clampVarietyGddTarget(1, 1650)).toBeCloseTo(
      1650 * (1 - VARIETY_GDD_TARGET_BAND_FRACTION),
      6,
    );
  });
});

describe('WW-02/WW-07 vernalization is cumulative and observable', () => {
  test('chill accumulates monotonically and is not undone by a warm night', () => {
    const coldStand = wheatStand(0);
    const cold = advanceCropStandTick(coldStand, {
      day: 186,
      yearIndex: 0,
      phase: 'night',
      gdd: 0,
      quality: dailyQuality(),
      vernalizationHoursDelta: 24,
    });
    expect(cold.vernalizationHours).toBe(24);
    const warm = advanceCropStandTick(cold, {
      day: 187,
      yearIndex: 0,
      phase: 'night',
      gdd: 0,
      quality: dailyQuality(),
      vernalizationHoursDelta: 3.6,
    });
    expect(warm.vernalizationHours).toBeCloseTo(27.6, 6);
    expect(warm.vernalizationHours ?? 0).toBeGreaterThan(
      cold.vernalizationHours ?? 0,
    );
    const day = advanceCropStandTick(warm, {
      day: 188,
      yearIndex: 0,
      phase: 'morning',
      gdd: 2,
      quality: dailyQuality(),
    });
    expect(day.vernalizationHours).toBe(warm.vernalizationHours);
  });

  test('the satisfied gate flips only at the full 600-hour requirement', () => {
    expect(vernalizationProgress(600, 600)).toBe(1);
    expect(vernalizationSatisfied(600, 600)).toBe(true);
    expect(vernalizationSatisfied(599, 600)).toBe(false);
    expect(vernalizationSatisfied(undefined, 600)).toBe(false);
  });

  test('field status publishes progress for a chilled stand and gates a warm one', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status not registered');
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field in starting state');
    const readout = (
      stand: ReturnType<typeof wheatStand>,
    ): Record<string, unknown> => {
      const state = {
        ...base,
        fields: base.fields.map((item) =>
          item.id === field.id ? { ...item, cropStand: stand } : item,
        ),
      };
      const result = tool.invoke(
        state,
        { fieldId: field.id },
        { catalog: fixture, seed: 'ww-audit-2026' },
      );
      expect(result.code).toBe('OK');
      const data = result.data as {
        fields: readonly Record<string, unknown>[];
      };
      const row = data.fields.find((item) => item['fieldId'] === field.id);
      if (row === undefined) throw new Error('field row missing');
      return row;
    };
    const satisfied = readout(wheatStand(600));
    expect(satisfied['vernalizationProgress']).toBe(1);
    expect(satisfied['vernalizationSatisfied']).toBe(true);
    const stalled = readout(wheatStand(24));
    expect(stalled['vernalizationSatisfied']).toBe(false);
    expect(stalled['vernalizationEnablingTool']).toBeDefined();
  });
});

describe('WW-03 Fusarium fungicide must be timed at the head stage', () => {
  const headingOrdinal = 0 * 365 + 185 + 137;

  test('a head-stage fungicide inside the heading window is recognized', () => {
    expect(
      fungicideSprayedAtHead({
        headingOrdinal,
        sprays: [
          {
            productId: 'fungicide-generic',
            growthStageAtApplication: 'Feekes 10.5.1',
            completedOrdinal: headingOrdinal,
          },
        ],
      }),
    ).toBe(true);
  });

  test('tillering, untagged and insecticidal sprays are not head protection', () => {
    expect(
      fungicideSprayedAtHead({
        headingOrdinal,
        sprays: [
          {
            productId: 'fungicide-generic',
            growthStageAtApplication: 'tillering',
            completedOrdinal: headingOrdinal,
          },
        ],
      }),
    ).toBe(false);
    expect(
      fungicideSprayedAtHead({
        headingOrdinal,
        sprays: [
          {
            productId: 'fungicide-generic',
            completedOrdinal: headingOrdinal,
          },
        ],
      }),
    ).toBe(false);
    expect(
      fungicideSprayedAtHead({
        sprays: [
          {
            productId: 'insecticide-pyrethroid',
            growthStageAtApplication: 'flowering',
            completedOrdinal: headingOrdinal,
          },
        ],
      }),
    ).toBe(false);
  });
});

describe('WW-04 wet-harvest sprout damage reaches grade and cash', () => {
  test('a dry timely harvest has no sprout damage', () => {
    expect(sproutDamagePctForHarvest({ moisturePct: 12.5 })).toBe(0);
    expect(SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT).toBe(23);
  });

  test('a delayed wet harvest persists damage above the sample threshold', () => {
    const damage = sproutDamagePctForHarvest({
      moisturePct: 25,
      daysDelayed: 3,
      rainMm: 20,
    });
    expect(damage).toBeGreaterThan(0);
    expect(damage).toBeGreaterThanOrEqual(SPROUT_SAMPLE_GRADE_PCT);
    const lot = harvestToInventory({
      id: 'L-ww-wet',
      cropId: 'winter_wheat',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 400,
      moisturePct: 25,
      grade: 'sprout_damaged',
      sproutDamagePct: damage,
    });
    expect(lot.sproutDamagePct).toBe(damage);
    expect(GRADE_DISCOUNTS['sprout_damaged'] ?? 0).toBeGreaterThan(
      GRADE_DISCOUNTS['US No. 3'] ?? 0,
    );
    const sprouted = settledLotPriceCents({
      quantity: 100,
      grade: 'sprout_damaged',
      marketPriceCentsPerUnit: 600,
      valueCents: lot.valueCents,
    });
    const clean = settledLotPriceCents({
      quantity: 100,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 600,
      valueCents: 60_000,
    });
    expect(sprouted.priceCentsPerUnit).toBeLessThan(clean.priceCentsPerUnit);
    expect(
      sproutDamagePctForHarvest({ moisturePct: 26 }),
    ).toBeGreaterThanOrEqual(SPROUT_NO3_GRADE_PCT);
  });
});

describe('WW-05 straw byproduct sells once through sell_bulk_lot', () => {
  test('a straw lot prices at catalog truth and a second sale is rejected', () => {
    const tool = findTool('sell_bulk_lot');
    if (tool === undefined) throw new Error('sell_bulk_lot not registered');
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const state = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-H-1-STRAW',
          productId: 'straw-bedding',
          quantity: 100,
          unit: 'kg',
          valueCents: 1200,
        },
      ],
    };
    const first = tool.invoke(
      state,
      { inventoryLotId: 'L-H-1-STRAW', qty: 100 },
      { catalog: fixture },
    );
    expect(first.code).toBe('OK');
    expect(
      (first.data as { revenueCents: number }).revenueCents,
    ).toBeGreaterThan(0);
    const second = tool.invoke(
      first.state,
      { inventoryLotId: 'L-H-1-STRAW', qty: 100 },
      { catalog: fixture },
    );
    expect(second.code).toBe('VALIDATION_ERROR');
    expect(second.state).toBe(first.state);
  });
});

describe('WW-01/WW-10 cross-year harvest and guide windows are published', () => {
  test('the guide publishes the next-year Jul 5-20 window and wheat notes', () => {
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide not registered');
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { crop: 'winter_wheat' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      harvestWindowRunDays: { startDay: number; endDay: number } | null;
      yearOffset: number;
      requiresMultiYear: boolean;
      vernalizationIncluded: boolean;
      yieldCeiling: { quantity: number; unit: string } | null;
      wheatNote?: string;
    };
    const definition = findCropDefinition(fixture.crops, 'winter_wheat');
    if (definition === undefined) throw new Error('winter wheat missing');
    expect(data.harvestWindowRunDays).toEqual(
      cropHarvestRunDayWindow(
        definition.harvest.kind === 'date_range'
          ? definition.harvest.window
          : { start: { month: 1, day: 1 }, end: { month: 1, day: 1 } },
        definition.harvest.kind === 'date_range'
          ? (definition.harvest.year_offset ?? 0)
          : 0,
      ),
    );
    expect(data.harvestWindowRunDays?.startDay ?? 0).toBeGreaterThan(365);
    expect(data.yearOffset).toBe(1);
    expect(data.requiresMultiYear).toBe(true);
    expect(data.vernalizationIncluded).toBe(true);
    expect(data.yieldCeiling?.quantity).toBe(80);
    expect(data.wheatNote).toContain('Feekes');
  });

  test('an unknown crop is flagged and never shown wheat data', () => {
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide not registered');
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { crop: 'not_a_real_crop' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      unknownId?: boolean;
      harvestWindowRunDays?: unknown;
    };
    expect(data.unknownId).toBe(true);
    expect(data.harvestWindowRunDays).toBeUndefined();
  });

  test('field status names the horizon enabling tool for a cross-year stand', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status not registered');
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field in starting state');
    const state = {
      ...base,
      fields: base.fields.map((item) =>
        item.id === field.id ? { ...item, cropStand: wheatStand(600) } : item,
      ),
    };
    const result = tool.invoke(
      state,
      { fieldId: field.id },
      { catalog: fixture, seed: 'ww-audit-2026' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      fields: readonly Record<string, unknown>[];
    };
    const row = data.fields.find((item) => item['fieldId'] === field.id);
    expect(row).toBeDefined();
    expect(row?.['requiresMultiYear']).toBe(true);
    const notice = row?.['harvestHorizonNotice'] as
      | { code: string; enablingTool: string }
      | undefined;
    expect(notice?.code).toBe('HARVEST_OUTSIDE_HORIZON');
    expect(notice?.enablingTool).toContain('730');
  });
});

describe('WW-09 the economics band is advisory and never settles cash', () => {
  test('profit levers publish a clearly non-settlement band for wheat', () => {
    const tool = findTool('get_profit_levers');
    if (tool === undefined) throw new Error('get_profit_levers not registered');
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { focus: 'winter_wheat' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      advisoryBand?: { cropId: string; settlementAuthority: boolean };
    };
    expect(data.advisoryBand?.cropId).toBe('winter_wheat');
    expect(data.advisoryBand?.settlementAuthority).toBe(false);
  });
});
