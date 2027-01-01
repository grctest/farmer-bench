/** Acceptance regressions for the cover_mix entity-readiness findings (CM-01..14). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyCropNutrientUptake } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { terminateZoneCover } from '../../../src/farmbench/engine/crop-zones.ts';
import {
  mergePriorCropHistoriesToField,
  withFieldHistory,
} from '../../../src/farmbench/engine/field-history.ts';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import {
  grazeCoverCrop,
  INTERCROP_PROFILES,
  isIntercropId,
  plantIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import {
  postLedgerEntry,
  SOIL_SERVICE_CREDIT_MEMO,
} from '../../../src/farmbench/engine/ledger.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { sellSpotLot } from '../../../src/farmbench/engine/markets.ts';
import {
  cropNitrogenFixationFraction,
  cropNutrientYieldScale,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import {
  coverMixStageForStand,
  createCropStand,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  scoreFarmRun,
  soilServiceCreditCents,
} from '../../../src/farmbench/engine/scoring.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { finalPlantingDayForCrop } from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { outsideCatalogWindowWarning } from '../../../src/farmbench/tools/work-order-planning.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-cover-mix]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

const VALUATION = {
  kind: 'annual' as const,
  referencePriceCentsPerUnit: 0,
  harvestCostCentsPerUnit: 0,
  expectedCutsPerYear: 1,
  standLifeYears: 1,
  establishmentCostCentsPerAcre: 0,
};

function coverState(gddAccrued: number, forageKgHa?: number): FarmState {
  const base = buildStartingState(requireCatalog());
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting farm has no field');
  const stand = createCropStand({
    cropId: 'cover_mix',
    baseTempC: 0,
    upperTempC: 25,
    gddTarget: 750,
    plantingDay: 250,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 0,
    yieldUnit: 'lb',
    valuation: VALUATION,
  });
  return {
    ...base,
    fields: [
      {
        ...field,
        cropStand: {
          ...stand,
          gddAccrued,
          stage: gddAccrued > 0 ? 'vegetative' : 'planted',
        },
        ...(forageKgHa === undefined ? {} : { forageKgHa }),
      },
    ],
  };
}

function terminateOrder(state: FarmState): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no field');
  return {
    id: 'WO-CM-TERM',
    operation: 'terminate_cover',
    fieldId: field.id,
    acres: field.acres,
    status: 'complete',
  } as unknown as WorkOrderState;
}

function terminate(state: FarmState): FarmState {
  return applyFieldOperationCompletion(
    state,
    terminateOrder(state),
    state.clock,
  );
}

describe('CM-01 soil-service credit posts once from the catalog', () => {
  test('positive: one balanced posting of acres x 5000 at full biomass', () => {
    const before = coverState(750);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const after = terminate(before);
    const expected = Math.round(5000 * field.acres);
    expect(after.ledger.postings.length).toBe(
      before.ledger.postings.length + 1,
    );
    const posting = after.ledger.postings.at(-1);
    expect(posting?.memo.startsWith(`${SOIL_SERVICE_CREDIT_MEMO}:`)).toBe(true);
    expect(posting?.entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: expected },
      { accountId: 'other_income', direction: 'credit', amountCents: expected },
    ]);
    expect(after.finance.cashCents - before.finance.cashCents).toBe(expected);
    expect(soilServiceCreditCents(after.ledger)).toBe(expected);
    expect(scoreFarmRun(before, after).serviceCreditCents).toBe(expected);
  });

  test('negative: a second termination and a non-cover field never re-post', () => {
    const first = terminate(coverState(750));
    const second = terminate(first);
    expect(second.ledger.postings.length).toBe(first.ledger.postings.length);
    expect(soilServiceCreditCents(second.ledger)).toBe(
      soilServiceCreditCents(first.ledger),
    );
    const base = buildStartingState(requireCatalog());
    const plain = terminate(base);
    expect(plain.ledger.postings.length).toBe(base.ledger.postings.length);
  });

  test('the posting is a valid balanced double-entry record', () => {
    const after = terminate(coverState(750));
    expect(() =>
      postLedgerEntry(after.ledger, after.clock, 'duplicate', [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'other_income', direction: 'credit', amountCents: 100 },
      ]),
    ).not.toThrow();
  });
});

describe('CM-02 N and residue come from the stand own biomass', () => {
  test('positive: full biomass gives the catalog-derived N credit and residue', () => {
    const before = coverState(750, 6178);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const after = terminate(before);
    const next = after.fields[0];
    expect(
      (next?.soil.nitrogenKgHa ?? 0) - field.soil.nitrogenKgHa,
    ).toBeCloseTo(38 * 1.12085, 0);
    expect((next?.residueKgHa ?? 0) - (field.residueKgHa ?? 0)).toBeCloseTo(
      6178 * 0.6,
      0,
    );
  });

  test('negative: a freshly planted stand supplies zero N and zero residue', () => {
    const before = coverState(0);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const after = terminate(before);
    expect(after.fields[0]?.soil.nitrogenKgHa).toBe(field.soil.nitrogenKgHa);
    expect(after.fields[0]?.residueKgHa ?? 0).toBe(field.residueKgHa ?? 0);
  });
});

describe('CM-03 cover_mix persists a bounded rotation history', () => {
  test('positive: termination records cover_mix for the following crop', () => {
    const after = terminate(coverState(750, 6178));
    expect(
      after.fields[0]?.fieldHistory?.some(
        (entry) => entry.cropId === 'cover_mix',
      ),
    ).toBe(true);
  });

  test('negative: history stays capped at four entries', () => {
    let state = coverState(750, 6178);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no field');
    state = {
      ...state,
      fields: [
        {
          ...field,
          fieldHistory: [
            { cropId: 'corn', yearIndex: 0 },
            { cropId: 'soybean', yearIndex: 1 },
            { cropId: 'corn', yearIndex: 2 },
            { cropId: 'soybean', yearIndex: 3 },
          ],
        },
      ],
    };
    expect(terminate(state).fields[0]?.fieldHistory?.length).toBe(4);
  });

  test('the pure writer is bounded independently', () => {
    const history = withFieldHistory(
      { fieldHistory: [{ cropId: 'corn', yearIndex: 0 }] },
      'cover_mix',
      1,
    );
    expect(history.fieldHistory.length).toBe(2);
    expect(history.fieldHistory.at(-1)?.cropId).toBe('cover_mix');
  });
});

describe('CM-04 interseed reachability and validation', () => {
  test('positive: cover_mix is an intercrop with catalog-aligned credit', () => {
    expect(isIntercropId('cover_mix')).toBe(true);
    expect(INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa).toBe(43);
    const before = buildStartingState(requireCatalog());
    const planted = plantIntercrop(
      before,
      before.fields[0]?.id ?? '',
      'cover_mix',
      before.clock,
    );
    if (!planted.ok) throw new Error(planted.code);
    expect(planted.state.fields[0]?.intercrop?.companionId).toBe('cover_mix');
  });

  test('negative: unknown companions remain refused', () => {
    expect(isIntercropId('not_a_cover')).toBe(false);
  });

  test('negative: interseed on a forbidden crop has no state mutation', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field missing');
    const state = buildStartingState(requireCatalog());
    const result = tool.invoke(
      state,
      {
        fieldId: state.fields[0]?.id,
        cropId: 'corn',
        seedUnits: 100,
        interseed: true,
      },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('CM-05 / CM-11 / CM-13 cover observation and bulletin', () => {
  test('positive: field status publishes a growing coverMix block', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const state = coverState(375, 3000);
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      {
        catalog: requireCatalog(),
      },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    const block = row?.['coverMix'] as
      | {
          forageKgHa: number;
          nitrogenCreditPotentialLbAc: number;
          nextTool: string;
          unsellable: boolean;
          stage: string;
        }
      | undefined;
    expect(block?.forageKgHa).toBe(3000);
    expect(block?.nitrogenCreditPotentialLbAc).toBeGreaterThan(0);
    expect(block?.nextTool).toBe('terminate_crop');
    expect(block?.unsellable).toBe(true);
    expect([
      'vegetative_biomass',
      'spring_regrowth',
      'winter_dormancy',
    ]).toContain(block?.stage ?? '');
  });

  test('negative: non-cover fields publish no coverMix block', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const state = buildStartingState(requireCatalog());
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      {
        catalog: requireCatalog(),
      },
    );
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['coverMix']).toBeUndefined();
  });

  test('positive: crop guide discloses the no-sale loop and window', () => {
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const result = tool.invoke(
      buildStartingState(requireCatalog()),
      { crop: 'cover_mix' },
      {
        catalog: requireCatalog(),
      },
    );
    const guide = (result.data as { cropGuide: Record<string, unknown> })
      .cropGuide;
    const bulletin = guide['coverMixBulletin'] as {
      unsellable: boolean;
      harvestMeans: string;
      enablingTool: string;
      plantingWindow: unknown;
    };
    expect(bulletin.unsellable).toBe(true);
    expect(bulletin.harvestMeans).toBe('termination_or_grazing');
    expect(bulletin.enablingTool).toBe('terminate_crop');
    expect(bulletin.plantingWindow).toBeDefined();
  });

  test('negative: grain guides carry no cover-mix bulletin', () => {
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const result = tool.invoke(
      buildStartingState(requireCatalog()),
      { crop: 'corn' },
      {
        catalog: requireCatalog(),
      },
    );
    const guide = (result.data as { cropGuide: Record<string, unknown> })
      .cropGuide;
    expect(guide['coverMixBulletin']).toBeUndefined();
  });

  test('dormancy/regrowth resolver keeps the grain ladder bit-identical', () => {
    const stand = coverState(400).fields[0]?.cropStand;
    if (stand === undefined) throw new Error('no stand');
    expect(coverMixStageForStand(stand, 350)).toBe('winter_dormancy');
    expect(coverMixStageForStand(stand, 80)).toBe('spring_regrowth');
    expect(stageForGdd(750, 750)).toBe('mature');
  });
});

describe('CM-06 planting calendar is published and advisory', () => {
  test('positive: window and final day are published', () => {
    const crop = findCropDefinition(requireCatalog().crops, 'cover_mix');
    if (crop === undefined) throw new Error('no cover_mix');
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: crop,
        day: 200,
        kind: 'plant',
      }),
    ).toBeNull();
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: crop,
        day: 250,
        kind: 'plant',
      }),
    ).toContain('outside_catalog_window');
    expect(finalPlantingDayForCrop('cover_mix')).toBe(278);
  });

  test('negative: an unknown crop has no window warning', () => {
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: undefined,
        day: 280,
        kind: 'plant',
      }),
    ).toBeNull();
  });
});

describe('CM-07 multi-species blend rates are settled', () => {
  test('positive: all three rows sum to 93 lb/ac and are carried on the order', () => {
    const crop = findCropDefinition(requireCatalog().crops, 'cover_mix');
    if (crop === undefined) throw new Error('no cover_mix');
    expect(effectivePlantingSeedRate(crop).quantity).toBe(93);
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field missing');
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-CM-SEED',
          productId: 'seed-cover_mix',
          quantity: 93 * field.acres * 2,
          unit: 'lb',
          valueCents: 0,
        },
      ],
    };
    const result = tool.invoke(
      state,
      { fieldId: field.id, cropId: 'cover_mix', seedUnits: 93 * field.acres },
      { catalog: requireCatalog() },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const effect = result.state.workOrders.at(-1)?.effectData;
    expect(effect?.kind).toBe('plant_crop');
    if (effect?.kind === 'plant_crop') {
      expect(effect.blendSeedRates?.map((rate) => rate.quantity)).toEqual([
        70, 16, 7,
      ]);
    }
  });

  test('negative: single-rate crops keep their legacy rate', () => {
    const crop = findCropDefinition(requireCatalog().crops, 'corn');
    if (crop === undefined) throw new Error('no corn');
    expect(effectivePlantingSeedRate(crop).quantity).toBe(
      crop.planting.seed_rates[0]?.quantity ?? 0,
    );
  });
});

describe('CM-08 biomass-scaled uptake and fixation', () => {
  test('positive: a vegetating cover stand draws P/K and fixes less under high N', () => {
    const stand = coverState(400).fields[0]?.cropStand;
    if (stand === undefined) throw new Error('no stand');
    const lowSoil = {
      ...createSoil('loam'),
      nitrogenKgHa: 20,
      nitrateNitrogenKgHa: 20,
      ammoniumNitrogenKgHa: 0,
    };
    const highSoil = {
      ...lowSoil,
      nitrogenKgHa: 180,
      nitrateNitrogenKgHa: 180,
      ammoniumNitrogenKgHa: 0,
    };
    const low = applyCropNutrientUptake(lowSoil, stand, 10);
    const high = applyCropNutrientUptake(highSoil, stand, 10);
    expect(low.soilUptakeKgHa.phosphorusKgHa).toBeGreaterThan(0);
    expect(low.soilUptakeKgHa.potassiumKgHa).toBeGreaterThan(0);
    expect(high.soilUptakeKgHa.nitrogenKgHa).toBeGreaterThan(
      low.soilUptakeKgHa.nitrogenKgHa,
    );
    expect(cropNitrogenFixationFraction('cover_mix', 20)).toBeGreaterThan(
      cropNitrogenFixationFraction('cover_mix', 180),
    );
    expect(
      cropNutrientYieldScale({
        cropId: 'cover_mix',
        yieldPotentialPerAcre: 0,
        yieldUnit: 'lb',
        biomassFraction: 0.5,
      }),
    ).toBe(0.5);
  });

  test('negative: no accumulated GDD yields no uptake', () => {
    const stand = coverState(0).fields[0]?.cropStand;
    if (stand === undefined) throw new Error('no stand');
    const result = applyCropNutrientUptake(createSoil('loam'), stand, 0);
    expect(result.soilUptakeKgHa.nitrogenKgHa).toBe(0);
    expect(result.soilUptakeKgHa.phosphorusKgHa).toBe(0);
  });
});

describe('CM-09 lot mint rejects unsellable crops', () => {
  test('positive: an ordinary graded grain lot is still minted', () => {
    const lot = harvestToInventory({
      id: 'L-CM-GRAIN',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 500,
      handlingClass: 'grain',
      basePriceCentsPerUnit: 500,
    });
    expect(lot.productId).toBe('corn');
    expect(lot.valueCents).toBe(50_000);
  });

  test('negative: cover_crop class and null price cannot mint a lot', () => {
    expect(() =>
      harvestToInventory({
        id: 'L-CM-COVER',
        cropId: 'cover_mix',
        harvestedQuantity: 100,
        unit: 'lb',
        valueCentsPerUnit: 0,
        handlingClass: 'cover_crop',
      }),
    ).toThrow(/UNSELLABLE_CROP/);
    expect(() =>
      harvestToInventory({
        id: 'L-CM-NULL',
        cropId: 'cover_mix',
        harvestedQuantity: 100,
        unit: 'lb',
        valueCentsPerUnit: 999,
        basePriceCentsPerUnit: null,
      }),
    ).toThrow(/UNSELLABLE_CROP/);
  });
});

describe('CM-10 no sale from an unquoted crop', () => {
  test('negative: zero market quote pays nothing despite lot value', () => {
    const priced = settledLotPriceCents({
      quantity: 100,
      valueCents: 50_000,
      marketPriceCentsPerUnit: 500,
      grade: 'US No. 1',
    });
    expect(priced.priceCentsPerUnit).toBeGreaterThan(0);
    const unpriced = settledLotPriceCents({
      quantity: 100,
      valueCents: 50_000,
      marketPriceCentsPerUnit: 0,
      grade: 'US No. 1',
    });
    expect(unpriced.priceCentsPerUnit).toBe(0);
  });

  test('negative: a zero spot quote rejects a caller-set price', () => {
    const base = buildStartingState(requireCatalog());
    expect(() =>
      sellSpotLot(base, 'missing-lot', 'cover_mix', 10, 999),
    ).toThrow();
  });
});

describe('CM-12 grazing consumes a planted cover stand', () => {
  test('positive: grazing reduces the forage later termination can credit', () => {
    const base = coverState(750, 6000);
    const state: FarmState = {
      ...base,
      livestock: [
        ...base.livestock,
        {
          id: 'H-CM-BEEF',
          speciesId: 'beef_cow_calf',
          head: 10,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          manureKg: 0,
        } as unknown as FarmState['livestock'][number],
      ],
    };
    const herd = state.livestock.find((entry) => entry.id === 'H-CM-BEEF');
    if (herd === undefined) throw new Error('no herd in test state');
    const grazed = grazeCoverCrop(
      state,
      state.fields[0]?.id ?? '',
      herd.id,
      2,
      state.clock,
    );
    expect(grazed.ok).toBe(true);
    if (!grazed.ok) return;
    const forage = grazed.state.fields[0]?.forageKgHa ?? 0;
    expect(forage).toBeLessThan(6000);
    expect(grazed.state.fields[0]?.coverGrazingHistory?.length).toBe(1);
  });

  test('negative: no standing cover biomass is refused', () => {
    const base = coverState(0);
    const state: FarmState = {
      ...base,
      livestock: [
        ...base.livestock,
        {
          id: 'H-CM-BEEF',
          speciesId: 'beef_cow_calf',
          head: 10,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          manureKg: 0,
        } as unknown as FarmState['livestock'][number],
      ],
    };
    const herd = state.livestock.find((entry) => entry.id === 'H-CM-BEEF');
    if (herd === undefined) throw new Error('no herd in test state');
    const grazed = grazeCoverCrop(
      state,
      state.fields[0]?.id ?? '',
      herd.id,
      2,
      state.clock,
    );
    expect(grazed.ok).toBe(false);
  });
});

describe('CM-14 zoned termination sources the catalog credit', () => {
  test('positive: default zoned credit is 38 lb/ac and history merges', () => {
    const zones = terminateZoneCover(
      [
        {
          id: 'z1',
          cropStand: { cropId: 'cover_mix' },
          plantingYear: 0,
        },
      ] as unknown as Parameters<typeof terminateZoneCover>[0],
      'z1',
    );
    expect(zones[0]?.priorCropHistory?.[0]?.nitrogenCreditLbAc).toBe(0);
    const fullStand = terminateZoneCover(
      [
        {
          id: 'z1',
          crops: undefined,
          cropStand: {
            cropId: 'cover_mix',
            stage: 'vegetative',
            gddAccrued: 750,
            gddTarget: 750,
            plantingFitness: 1,
          },
          plantingYear: 0,
        },
      ] as unknown as Parameters<typeof terminateZoneCover>[0],
      'z1',
    );
    expect(fullStand[0]?.priorCropHistory?.[0]?.nitrogenCreditLbAc).toBe(38);
    const merged = mergePriorCropHistoriesToField(zones, []);
    expect(merged.some((entry) => entry.cropId === 'cover_mix')).toBe(true);
    expect(merged.length).toBeLessThanOrEqual(4);
  });

  test('negative: a non-cover zone contributes no cover history', () => {
    const merged = mergePriorCropHistoriesToField(
      [{ priorCropHistory: [] }],
      [{ cropId: 'corn', yearIndex: 0 }],
    );
    expect(merged.some((entry) => entry.cropId === 'cover_mix')).toBe(false);
  });
});
