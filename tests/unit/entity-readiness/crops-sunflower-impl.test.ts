/** Acceptance regressions for the sunflower entity-readiness findings (F-01..F-12). */
import { describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { waterStressKyDiagnostics } from '../../../src/farmbench/engine/agronomy.ts';
import { pollinationOffers } from '../../../src/farmbench/engine/apiary-contracts.ts';
import {
  pollinationFactor,
  rentedHivesForField,
} from '../../../src/farmbench/engine/bees.ts';
import { assertLotSaleable } from '../../../src/farmbench/engine/elevator.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import {
  cropNutrientYieldScale,
  cropUptakeBaseline,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { smallGrainNitrogenRecommendation } from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  specialtyIdentityGates,
  specialtyProgrammeAcceptsCrop,
  specialtyProgrammeCropIds,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingCropForCrop,
  plantingDateFitnessFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function sunflowerStand(state: FarmState, stage = 'vegetative' as const) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return createCropStand({
    cropId: 'sunflower',
    baseTempC: 6.7,
    upperTempC: 38,
    gddTarget: 1200,
    plantingDay: 121,
    plantingYear: state.clock.yearIndex,
    populationFactor: 1,
    seedQuality: 0.95,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 2200,
    yieldUnit: 'lb/ac',
    ...(stage === 'vegetative' ? { gddAccrued: 200 } : {}),
  });
}

describe('F-01 sunflower oil/FFA specialty gate', () => {
  const base = {
    approvedSkuId: 'seed-sunflower',
    isolationDistanceM: 100,
    isolationRequiredM: 90,
    cleanoutHoursLogged: 4,
    cleanoutHoursRequired: 3,
    offTypePct: 0.01,
    refugeAcres: 25,
    refugeTotalAcres: 100,
    stewardshipAuditPassed: true,
  };

  test('positive: oil 42% and FFA 1.5% passes the oilSpec gate', () => {
    const gates = specialtyIdentityGates('sunflower_oil', {
      ...base,
      oilPct: 42,
      ffaPct: 1.5,
    });
    expect(gates.oilSpec).toBe(true);
    expect(gates.allMet).toBe(true);
  });

  test('negative: low oil, high FFA or missing lab result fail closed', () => {
    expect(
      specialtyIdentityGates('sunflower_oil', {
        ...base,
        oilPct: 38,
        ffaPct: 1.5,
      }).oilSpec,
    ).toBe(false);
    expect(
      specialtyIdentityGates('sunflower_oil', {
        ...base,
        oilPct: 42,
        ffaPct: 3,
      }).oilSpec,
    ).toBe(false);
    expect(specialtyIdentityGates('sunflower_oil', base).oilSpec).toBe(false);
  });
});

describe('F-02 severe moisture gate covers lb sunflower lots', () => {
  test('positive: 20% sunflower lb lot is rejected by the shared gate', () => {
    const gate = assertLotSaleable(
      { productId: 'sunflower', unit: 'lb', moisturePct: 20 },
      catalog.grainHandling,
    );
    expect(gate).not.toBeNull();
    expect(gate?.enablingTool).toBe('manage_storage');
    expect(gate?.action).toBe('dry_batch');
  });

  test('negative: an 8% lb lot and a dry corn bu lot pass', () => {
    expect(
      assertLotSaleable(
        { productId: 'sunflower', unit: 'lb', moisturePct: 8 },
        catalog.grainHandling,
      ),
    ).toBeNull();
    expect(
      assertLotSaleable(
        { productId: 'corn', unit: 'bu', moisturePct: 18 },
        catalog.grainHandling,
      ),
    ).toBeNull();
  });
});

describe('F-03 rent-in pollination service', () => {
  test('positive: a sunflower-only farm gets a rent-in offer and books external hives', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      apiary: [],
      fields: [
        {
          ...field,
          acres: 100,
          cropStand: sunflowerStand(base),
        },
      ],
    };
    const rules = catalog.apiary.colony;
    const offers = pollinationOffers({
      state,
      rules: {
        ...rules,
        nectar_season_start_day: 1,
        nectar_season_end_day: 365,
      },
      seed: 'sf-rentin',
    });
    const rentIn = offers.find((offer) => offer.direction === 'rent-in');
    expect(rentIn).toBeDefined();
    expect(rentIn?.fieldId).toBe(field.id);
    expect(rentIn?.requiredHives).toBe(50);

    const accepted = tool('manage_bees').invoke(
      state,
      {
        action: 'accept_contract',
        offerId: rentIn?.offerId,
        hiveCount: 50,
        fieldId: field.id,
      },
      { catalog, seed: 'sf-rentin' },
    );
    expect(accepted.code).toBe('OK');
    const contract = (accepted.state.apiaryContracts ?? []).find(
      (entry) => entry.id === rentIn?.offerId,
    );
    expect(contract?.direction).toBe('rent-in');
    expect(contract?.rentedInHives).toBe(50);
    expect(
      rentedHivesForField(
        accepted.state,
        field.id,
        accepted.state.clock.yearIndex,
        rentIn?.startDay ?? 1,
      ),
    ).toBe(50);
    expect(
      pollinationFactor({
        cropId: 'sunflower',
        effectiveHives: 50,
        acres: 100,
        forageWeather: 1,
      }),
    ).toBeGreaterThan(
      pollinationFactor({
        cropId: 'sunflower',
        effectiveHives: 0,
        acres: 100,
        forageWeather: 1,
      }),
    );
  });

  test('negative: with no hives the pollination factor stays at the low bound', () => {
    expect(
      pollinationFactor({
        cropId: 'sunflower',
        effectiveHives: 0,
        acres: 100,
        forageWeather: 1,
      }),
    ).toBeLessThan(1);
  });
});

describe('F-04 elevator settlement uses bushel rates for lb sunflower', () => {
  test('positive: 30,000 lb at 15% moisture bills 1,000 bu x 5 x 6c = 30,000c drying', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'L-SF-ELEV',
      productId: 'sunflower',
      quantity: 30_000,
      unit: 'lb',
      valueCents: 750_000,
      moisturePct: 15,
      grade: 'US No. 1',
      storageStructureId: 'elevator',
    } as FarmState['inventory'][number];
    const state: FarmState = { ...base, inventory: [lot] };
    const result = tool('settle_elevator').invoke(
      state,
      { lotId: lot.id },
      { catalog, seed: 'sf-elev' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['dryingFeeCents']).toBe(30_000);
    expect(data['paidQuantity']).toBeLessThan(lot.quantity);
  });

  test('negative: haul_load no longer refuses a lb grain-weight lot as wrong unit', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'L-SF-HAUL',
      productId: 'sunflower',
      quantity: 30_000,
      unit: 'lb',
      valueCents: 750_000,
      moisturePct: 8,
    } as FarmState['inventory'][number];
    const state: FarmState = { ...base, inventory: [lot] };
    const result = tool('haul_load').invoke(
      state,
      { fieldId: base.fields[0]?.id, lotId: lot.id },
      { catalog },
    );
    expect(result.code).not.toBe('VALIDATION_ERROR');
  });
});

describe('F-05 sunflower harvest window is enforced', () => {
  test('positive: a November date outside Oct 1-Nov 10 is refused', () => {
    const base = buildStartingState(catalog);
    const crop = findCropDefinition(catalog.crops, 'sunflower');
    if (crop === undefined) throw new Error('missing sunflower crop');
    // Crop year day Nov 20 is outside the Oct 1-Nov 10 window.
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 320 },
    };
    const block = harvestWindowBlock(state, 'F-001', crop);
    expect(block?.code).toBe('OUTSIDE_HARVEST_WINDOW');
  });

  test('negative: an in-window date is allowed', () => {
    const base = buildStartingState(catalog);
    const crop = findCropDefinition(catalog.crops, 'sunflower');
    if (crop === undefined) throw new Error('missing sunflower crop');
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 250 },
    };
    expect(harvestWindowBlock(state, 'F-001', crop)).toBeNull();
  });
});

describe('F-06 sunflower uptake baseline matches the 2,200 lb/ac ceiling', () => {
  test('positive: ceiling-potential stand scales to 1.0', () => {
    expect(cropUptakeBaseline('sunflower')?.targetYield).toBe(2200);
    expect(
      cropNutrientYieldScale({
        cropId: 'sunflower',
        yieldPotentialPerAcre: 2200,
        yieldUnit: 'lb',
      }),
    ).toBeCloseTo(1, 6);
  });
});

describe('F-07 hive requirement is published before flowering', () => {
  test('positive: a vegetative sunflower field publishes the requirement', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: [{ ...field, acres: 100, cropStand: sunflowerStand(base) }],
    };
    const result = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id] },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const rows = (result.data as Record<string, unknown>)[
      'fields'
    ] as readonly Record<string, unknown>[];
    const planning = rows[0]?.['pollinationPlanning'] as
      | Record<string, unknown>
      | undefined;
    expect(planning).toBeDefined();
    expect(planning?.['requiredHivesPerAcre']).toBe(0.5);
    expect(planning?.['requiredHives']).toBe(50);
    expect(planning?.['enablingTool']).toBe('manage_bees');
  });

  test('negative: a corn field has no pollination planning block', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: {
            ...sunflowerStand(base),
            cropId: 'corn',
          },
        },
      ],
    };
    const result = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id] },
      { catalog },
    );
    const rows = (result.data as Record<string, unknown>)[
      'fields'
    ] as readonly Record<string, unknown>[];
    expect(rows[0]?.['pollinationPlanning']).toBeUndefined();
    expect(rows[0]?.['pollination']).toBeUndefined();
  });
});

describe('F-08 sunflower N recommendation band and split', () => {
  test('positive: 50 lb/ac reference with a split is published', () => {
    const recommendation = smallGrainNitrogenRecommendation({
      cropId: 'sunflower',
      nitrogenReferenceLbAc: 50,
    });
    expect(recommendation?.referenceRateLbNPerAcre).toBe(50);
    expect(recommendation?.split.length).toBeGreaterThanOrEqual(2);
    const result = tool('get_nitrogen_guidance').invoke(
      buildStartingState(catalog),
      { crop: 'sunflower' },
      { catalog },
    );
    expect(result.code).toBe('OK');
  });

  test('negative: a crop with no reference gets null guidance', () => {
    expect(
      smallGrainNitrogenRecommendation({
        cropId: 'sunflower',
        nitrogenReferenceLbAc: null,
      }),
    ).toBeNull();
  });
});

describe('F-09 sunflower_oil has an explicit crop scope', () => {
  test('positive: only sunflower is accepted', () => {
    expect(specialtyProgrammeAcceptsCrop('sunflower_oil', 'sunflower')).toBe(
      true,
    );
    expect(specialtyProgrammeAcceptsCrop('sunflower_oil', 'corn')).toBe(false);
    expect(specialtyProgrammeCropIds('sunflower_oil')).toEqual(['sunflower']);
  });
});

describe('F-10 dead exports are gone or live', () => {
  test('positive: weatherYearFor is not exported; advanceStandDayWithClimate is live', async () => {
    const weather = await import('../../../src/farmbench/engine/weather.ts');
    expect('weatherYearFor' in weather).toBe(false);
    const phenology = await import(
      '../../../src/farmbench/engine/phenology.ts'
    );
    expect(typeof phenology.advanceStandDayWithClimate).toBe('function');
  });
});

describe('F-11 sunflower uses the calibrated planting window', () => {
  test('positive: day 141 is optimal and June 15 is penalised', () => {
    expect(calibratedPlantingCropForCrop('sunflower')).toBe('sunflower');
    expect(plantingDateFitnessFactor('sunflower', 141)).toBe(1);
    expect(plantingDateFitnessFactor('sunflower', 166)).toBeLessThan(1);
  });
});

describe('F-12 sunflower seed-fill water stress Ky is mapped', () => {
  test('positive: grain_fill resolves the seed-fill Ky without fallback', () => {
    const diagnostics = waterStressKyDiagnostics({
      cropId: 'sunflower',
      stage: 'grain_fill',
    });
    expect(diagnostics.kyStageFallback).toBe(false);
    expect(diagnostics.ky).toBeGreaterThan(0.85);
  });

  test('negative: an unmapped stage returns the overall fallback', () => {
    const diagnostics = waterStressKyDiagnostics({
      cropId: 'sunflower',
      stage: 'emergence',
    });
    expect(diagnostics.kyStageFallback).toBe(true);
    expect(diagnostics.ky).toBe(0.85);
  });
});
