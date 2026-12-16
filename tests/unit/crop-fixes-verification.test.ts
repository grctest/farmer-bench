/** Focused verification that the Critical/High crop-entity fixes are live in current source. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  advanceCrustLossAccumulator,
  applyFieldOperationCompletion,
  CRUST_MAX_NIGHT_LOSS_PCT,
  crustIncidentView,
  crustLossAccumulatorFor,
} from '../../src/farmbench/engine/crop-operations.ts';
import {
  advanceStoredCropQuality,
  grainTestWeightBand,
  harvestQualityOverlay,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
} from '../../src/farmbench/engine/crop-quality.ts';
import { grainNightShrinkLoss } from '../../src/farmbench/engine/drying.ts';
import { SOIL_SERVICE_CREDIT_MEMO } from '../../src/farmbench/engine/ledger.ts';
import { createMarketSystem } from '../../src/farmbench/engine/market-system.ts';
import { cropUptakeBaseline } from '../../src/farmbench/engine/nutrient-demand.ts';
import {
  type CropStand,
  createCropStand,
  FLOWERING_GDD_FRACTION,
  predictedFloweringDayFor,
} from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { soilServiceCreditCents } from '../../src/farmbench/engine/scoring.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { CALIBRATED_PLANTING_WINDOWS } from '../../src/farmbench/engine/timing-curves.ts';
import { WATER_STRESS_KY } from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#crop-fixes-verification]]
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

function terminate(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no field');
  const order = {
    id: 'WO-CROP-FIXES-TERM',
    operation: 'terminate_cover',
    fieldId: field.id,
    acres: field.acres,
    status: 'complete',
  } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
  return applyFieldOperationCompletion(state, order, state.clock);
}

function marketNight(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: { ...state.clock, phase: 'night' },
    seed: 'crop-fixes-verification',
  }) as FarmState;
}

function pumpkinOverlay() {
  const base = buildStartingState(requireCatalog());
  const field = base.fields[0];
  if (field === undefined) throw new Error('no starting field');
  const stand = createCropStand({
    cropId: 'pumpkin',
    baseTempC: 10,
    gddTarget: 1100,
    plantingDay: 135,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 25_000,
    yieldUnit: 'lb',
  }) as CropStand;
  return harvestQualityOverlay({
    cropId: 'pumpkin',
    stand,
    field: { ...field, cropStand: stand },
    daysDelayed: 0,
    yearIndex: 0,
    day: 280,
  });
}

describe('CM-01 soil-service credit is posted once from the catalog', () => {
  test('termination posts one balanced acres x 5000 entry and feeds scoring once', () => {
    const before = coverState(400);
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
    expect(after.fields[0]?.serviceCreditPostedYearIndex).toBe(
      after.clock.yearIndex,
    );
    const repeated = terminate(after);
    expect(repeated.ledger.postings.length).toBe(after.ledger.postings.length);
  });
});

describe('CM-02 public termination credits catalog biomass N', () => {
  test('a grown cover supplies the 38 lb/ac credit; a fresh stand supplies none', () => {
    const grown = coverState(750, 6178);
    const beforeN = grown.fields[0]?.soil.nitrogenKgHa ?? 0;
    const after = terminate(grown);
    expect((after.fields[0]?.soil.nitrogenKgHa ?? 0) - beforeN).toBeCloseTo(
      38 * 1.12085,
      0,
    );
    const fresh = coverState(0);
    const freshN = fresh.fields[0]?.soil.nitrogenKgHa ?? 0;
    expect(terminate(fresh).fields[0]?.soil.nitrogenKgHa).toBe(freshN);
  });
});

describe('F-02 potato lots have one Night shrink writer', () => {
  test('the market Night pass leaves a stored root lot untouched but shrinks grain', () => {
    const cellar = {
      id: 'CELLAR-CF',
      name: 'Root cellar',
      capacity: 100_000,
      capacityUnit: 'cwt',
      condition: 1,
      resaleValueCents: 0,
    };
    const bin = {
      ...cellar,
      id: 'BIN-CF',
      capacityUnit: 'bu',
    };
    const root = {
      id: 'L-POTATO-CF',
      productId: 'potato',
      quantity: 10_000,
      unit: 'cwt',
      valueCents: 12_000_000,
      grade: 'US No. 1',
      storageStructureId: cellar.id,
      storageQuality: {
        cropId: 'potato',
        handlingClass: 'root',
        storability: 0.93,
        storedYearIndex: 0,
        storedDay: 1,
      },
    } as unknown as InventoryLotState;
    const grain = {
      id: 'L-CORN-CF',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 600_000,
      moisturePct: 20,
      storageStructureId: bin.id,
      grade: 'US No. 2',
    } as unknown as InventoryLotState;
    const state = {
      ...buildStartingState(requireCatalog()),
      structures: [cellar, bin],
      inventory: [root, grain],
    };
    const next = marketNight(state);
    expect(next.inventory.find((lot) => lot.id === root.id)?.quantity).toBe(
      root.quantity,
    );
    expect(next.inventory.find((lot) => lot.id === root.id)?.valueCents).toBe(
      root.valueCents,
    );
    expect(
      next.inventory.find((lot) => lot.id === grain.id)?.quantity,
    ).toBeLessThan(grain.quantity);
  });
});

describe('PF-PUMPKIN-01 / SF-01 produce and oilseed lots carry real holding loss', () => {
  test('a pumpkin harvest stamps a produce holding clock and conditions', () => {
    const overlay = pumpkinOverlay();
    expect(overlay.quality?.handlingClass).toBe('produce');
    expect(overlay.quality?.storedYearIndex).toBe(0);
    expect(overlay.quality?.storedDay).toBe(280);
    expect(overlay.quality?.holdingTempC).toBe(11.5);
    expect(overlay.quality?.holdingRhPct).toBe(72.5);
  });

  test('warm holding rots more than the cool band and sub-10C chilling is priced', () => {
    const profile = produceHoldingProfileForCrop('pumpkin');
    if (profile === undefined) throw new Error('missing produce profile');
    const cool = produceHoldingLoss({
      profile,
      holdingHours: 14 * 24,
      temperatureC: 12,
      relativeHumidityPct: 72,
    });
    const warm = produceHoldingLoss({
      profile,
      holdingHours: 14 * 24,
      temperatureC: 20,
      relativeHumidityPct: 80,
    });
    const chilled = produceHoldingLoss({
      profile,
      holdingHours: 2 * 24,
      temperatureC: 8,
      relativeHumidityPct: 72,
    });
    expect(cool.lossPct).toBeGreaterThan(0);
    expect(warm.lossPct).toBeGreaterThan(cool.lossPct);
    expect(chilled.chilled).toBe(true);
    expect(chilled.grade).toBe('chilled');

    const lot = {
      id: 'L-PUMPKIN-CF',
      productId: 'pumpkin',
      quantity: 10_000,
      unit: 'lb',
      valueCents: 40_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'pumpkin',
        handlingClass: 'produce',
        storability: 1,
        storedYearIndex: 0,
        storedDay: 266,
        holdingTempC: 20,
        holdingRhPct: 80,
      },
    } as unknown as InventoryLotState;
    const aged = advanceStoredCropQuality([lot], {
      yearIndex: 0,
      day: 280,
      phase: 'night',
    } as Parameters<typeof advanceStoredCropQuality>[1]);
    const stored = aged.find((entry) => entry.id === lot.id);
    expect(stored?.valueCents ?? lot.valueCents).toBeLessThan(lot.valueCents);
  });

  test('pounds oilseed lots use the canonical bushel-equivalent shrink curve', () => {
    const oilseed = {
      id: 'L-SUNFLOWER-CF',
      productId: 'sunflower',
      quantity: 30_000,
      unit: 'lb',
      valueCents: 750_000,
      moisturePct: 18,
    } as unknown as InventoryLotState;
    const shrunk = grainNightShrinkLoss({
      lot: oilseed,
      prepMultiplier: 1.25,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(shrunk.loss).toBeGreaterThan(0);
    expect(shrunk.loss).toBeLessThan(oilseed.quantity);
  });
});

describe('Remaining Critical/High fixes stay live', () => {
  test('flowering forecast uses the stage midpoint, not maturity GDD', () => {
    expect(predictedFloweringDayFor({ plantingDay: 90, gddTarget: 1100 })).toBe(
      90 + Math.round((1100 * FLOWERING_GDD_FRACTION) / 12),
    );
    expect(FLOWERING_GDD_FRACTION).toBeLessThan(1);
  });

  test('sorghum keeps an explicit flatter drought curve than corn', () => {
    expect(WATER_STRESS_KY.sorghum.overall).toBeLessThan(
      WATER_STRESS_KY.corn.overall,
    );
  });

  test('oilseed test weight uses the 28-32 lb/bu band, not the grain fallback', () => {
    const band = grainTestWeightBand('sunflower', 0.5);
    expect(band.minTestWeightLbPerBu).toBe(28);
    expect(band.testWeightLbPerBu).toBeGreaterThanOrEqual(28);
    expect(band.testWeightLbPerBu).toBeLessThanOrEqual(32);
  });

  test('alfalfa fixes all of its advertised N', () => {
    expect(
      cropUptakeBaseline('alfalfa')?.biologicalNitrogenFixationFraction,
    ).toBe(1);
  });

  test('soybean calibrated optimum matches the published catalog window', () => {
    expect(CALIBRATED_PLANTING_WINDOWS.soybean.optimalStartDay).toBe(140);
    expect(CALIBRATED_PLANTING_WINDOWS.soybean.optimalEndDay).toBe(156);
  });

  test('crust accumulator publishes a capped, idempotent nightly posting', () => {
    const accumulator = crustLossAccumulatorFor({
      cropId: 'corn',
      crustLossPct: 0,
      crustRain48hMm: 30,
    } as unknown as CropStand);
    const input = {
      day: 125,
      yearIndex: 0,
      tick: 9,
      rainMm: 40,
      breaksCrust: false,
    };
    const posted = advanceCrustLossAccumulator(accumulator, input);
    expect(posted.lossPct).toBeLessThanOrEqual(CRUST_MAX_NIGHT_LOSS_PCT);
    expect(crustIncidentView(posted).lossPosted).toBe(true);
    expect(crustIncidentView(posted).lastLossDay).toBe(125);
    expect(advanceCrustLossAccumulator(posted, input)).toEqual(posted);
  });
});
