/** Entity-readiness implementation regressions for winter wheat (WW-01..WW-05). */
import { beforeAll, describe, expect, test } from 'bun:test';
import {
  cropHarvestRunDayWindow,
  findCropDefinition,
} from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  ADVISORY_LOSS_FACTOR_LABELS,
  lodgingLossFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import * as weather from '../../../src/farmbench/engine/weather.ts';
import { waterStressFactor } from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function wheatStand(vernalizationHours = 600) {
  return createCropStand({
    cropId: 'winter_wheat',
    baseTempC: 0,
    upperTempC: 25,
    gddTarget: 1650,
    plantingDay: 250,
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

// @lat: [[crops#Crop development]]
describe('WW-01 year-offset harvest horizon', () => {
  test('cropHarvestRunDayWindow lifts both bounds onto absolute run days', () => {
    const fixture = requireCatalog();
    const wheat = findCropDefinition(fixture.crops, 'winter_wheat');
    if (wheat === undefined || wheat.harvest.kind !== 'date_range') {
      throw new Error('winter wheat date_range harvest missing');
    }
    const window = cropHarvestRunDayWindow(
      wheat.harvest.window,
      wheat.harvest.year_offset ?? 0,
    );
    expect(window.startDay).toBe(492);
    expect(window.endDay).toBe(507);
    expect(window.startDay).toBeGreaterThan(365);
    expect(window.endDay).toBeGreaterThan(365);
  });

  test('planting into a 730-day horizon is not refused by the horizon gate', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field not registered');
    const short = tool.invoke(
      base,
      {
        fieldId: field.id,
        cropId: 'winter_wheat',
        seed_units: 1300,
        trafficOverride: true,
      },
      { catalog: fixture, horizonEndAbsoluteDay: 365 },
    );
    expect(short.code).toBe('OUTSIDE_HARVEST_WINDOW');
    const long = tool.invoke(
      base,
      {
        fieldId: field.id,
        cropId: 'winter_wheat',
        seed_units: 1300,
        trafficOverride: true,
      },
      { catalog: fixture, horizonEndAbsoluteDay: 730 },
    );
    expect(long.code).not.toBe('OUTSIDE_HARVEST_WINDOW');
  });
});

describe('WW-02 winter-wheat seed is priced by weight, not the 1c seed floor', () => {
  test('the seed SKU is 96 lb/ac at $0.30/lb ($28.80/ac)', () => {
    const fixture = requireCatalog();
    const sku = fixture.products.products.find(
      (product) => product.id === 'seed-winter_wheat',
    );
    if (sku === undefined) throw new Error('seed-winter_wheat SKU missing');
    expect(sku.base_price?.unit).toBe('lb');
    expect(sku.base_price?.amount_cents).toBe(30);
    const crop = findCropDefinition(fixture.crops, 'winter_wheat');
    const rate = crop?.planting.seed_rates[0];
    if (rate === undefined) throw new Error('winter wheat seed rate missing');
    expect(rate.quantity).toBe(96);
    expect(rate.unit).toBe('lb/ac');
    const seedCostCentsPerAcre = sku.base_price.amount_cents * rate.quantity;
    expect(seedCostCentsPerAcre).toBeLessThanOrEqual(120 * 100);
  });
});

describe('WW-03 published harvest window carries the year offset', () => {
  test('get_crop_guide publishes a run-day window past day 365', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide not registered');
    const result = tool.invoke(
      buildStartingState(fixture),
      { crop: 'winter_wheat' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      harvestWindow?: { startDay: number; endDay: number };
      harvestWindowRunDays?: { startDay: number; endDay: number };
      yearOffset: number;
      requiresMultiYear: boolean;
      cropGuide?: {
        harvestWindowRunDays?: { startDay: number; endDay: number };
        harvestYearOffset?: number;
      };
    };
    expect(data.yearOffset).toBe(1);
    expect(data.requiresMultiYear).toBe(true);
    expect(data.harvestWindow?.endDay ?? 0).toBeGreaterThan(365);
    expect(data.harvestWindowRunDays?.startDay ?? 0).toBeGreaterThan(365);
    expect(data.cropGuide?.harvestWindowRunDays?.endDay ?? 0).toBeGreaterThan(
      365,
    );
    expect(data.cropGuide?.harvestYearOffset).toBe(1);
  });

  test('get_field_status publishes the offset-adjusted per-stand window', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status not registered');
    const state = {
      ...base,
      fields: base.fields.map((item) =>
        item.id === field.id ? { ...item, cropStand: wheatStand() } : item,
      ),
    };
    const result = tool.invoke(
      state,
      { fieldId: field.id },
      { catalog: fixture, seed: 'ww-impl-2026' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      fields: readonly Record<string, unknown>[];
    };
    const row = data.fields.find((item) => item['fieldId'] === field.id);
    const window = row?.['harvestWindowRunDays'] as
      | { startDay: number; endDay: number }
      | undefined;
    expect(window?.startDay ?? 0).toBe(492);
    expect(window?.endDay ?? 0).toBe(507);
  });

  test('the field observation carries runDays and a horizon notice', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const state = {
      ...base,
      fields: [{ ...field, cropStand: wheatStand() }, ...base.fields.slice(1)],
    };
    const row = buildObservation(state, {
      navCents: 0,
      catalog: fixture,
    }).fields[0];
    expect(row?.harvestWindow?.runDays?.startDay).toBe(492);
    expect(row?.harvestWindow?.runDays?.endDay).toBe(507);
    expect(row?.harvestWindow?.yearOffset).toBe(1);
    expect(row?.harvestHorizonNotice?.code).toBe('HARVEST_OUTSIDE_HORIZON');
  });

  test('a crop with year_offset 0 keeps its calendar window and no notice', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const oats = findCropDefinition(fixture.crops, 'oats');
    if (oats === undefined || oats.harvest.kind !== 'date_range') {
      throw new Error('oats harvest missing');
    }
    const state = {
      ...base,
      fields: base.fields.map((item) =>
        item.id === field.id
          ? {
              ...item,
              cropStand: {
                ...wheatStand(),
                cropId: 'oats',
                vernalizationIncluded: false,
                plantingYear: 0,
              },
            }
          : item,
      ),
    };
    const row = buildObservation(state, {
      navCents: 0,
      catalog: fixture,
    }).fields[0];
    expect(row?.harvestWindow?.runDays?.endDay ?? 0).toBeLessThanOrEqual(365);
    expect(row?.harvestHorizonNotice).toBeUndefined();
    expect(row?.harvestWindow?.yearOffset).toBe(0);
  });
});

describe('WW-04 legacy stress helpers stay advisory', () => {
  test('the advisory labels keep pointing at the live settlement paths', () => {
    expect(ADVISORY_LOSS_FACTOR_LABELS['waterStressFactor']?.livePath).toBe(
      'WATER_STRESS_KY',
    );
    expect(ADVISORY_LOSS_FACTOR_LABELS['lodgingLossFactor']?.livePath).toBe(
      'lodgingStressFactor',
    );
    expect(waterStressFactor(0.5)).toBeLessThan(1);
    expect(lodgingLossFactor(50)).toBeLessThan(1);
  });
});

describe('WW-05 dead weatherYearFor export is gone', () => {
  test('the weather module no longer exports weatherYearFor', () => {
    expect('weatherYearFor' in weather).toBe(false);
  });
});
