/** Regressions for the agent-readiness v6 drydown-moisture-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  DRYER_LITRES_PER_GALLON,
  dryerBatchFuelGallons,
  estimateDrying,
  grainStorageRiskReadout,
  planDryerBatch,
} from '../../../src/farmbench/engine/drying.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForStateRead } from '../../../src/farmbench/engine/weather.ts';
import { observabilityToolEntries } from '../../../src/farmbench/tools/registry/observability.ts';
import {
  PROVISIONAL_DRYER_FUEL_LITRES_PER_BU,
  storageToolEntries,
} from '../../../src/farmbench/tools/registry/storage.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-drydown-moisture';

function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function matureCornState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  const crop = catalog.crops.crops.find((candidate) => candidate.id === 'corn');
  if (field === undefined || crop === undefined || crop.base_price === null) {
    throw new Error('missing harvest fixtures');
  }
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: crop.gdd.base_c ?? 8,
      gddTarget: crop.gdd.to_maturity_c_days ?? 1400,
      plantingDay: 110,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 900,
      yieldUnit: crop.base_price.unit,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: crop.base_price.amount_cents,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    cumulativeQuality: 0.9,
    biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 810,
  };
  return {
    ...base,
    fields: base.fields.map((candidate) => {
      if (candidate.id !== field.id) return candidate;
      const { zones: _zones, zoneSoils: _zoneSoils, ...unzoned } = candidate;
      return { ...unzoned, cropStand: stand };
    }),
  };
}

describe('DD-01 on-farm drying fee scales with moisture points', () => {
  test('charges per bushel per point and is zero at or below target', () => {
    const sevenPoints = estimateDrying(1_000, 22, 15, 6);
    expect(sevenPoints.moisturePointsRemoved).toBe(7);
    expect(sevenPoints.dryingCostCents).toBe(42_000);
    const onePoint = estimateDrying(1_000, 16, 15, 6);
    expect(onePoint.dryingCostCents).toBe(6_000);
    expect(sevenPoints.dryingCostCents).toBe(onePoint.dryingCostCents * 7);
    expect(estimateDrying(1_000, 15, 15, 6).dryingCostCents).toBe(0);
    expect(estimateDrying(1_000, 14, 15, 6).dryingCostCents).toBe(0);
  });
});

describe('DD-02 aeration requires the lot to occupy an in-service bin', () => {
  test('an unstored lot is refused and points at store_grain', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-STAGED',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          moisturePct: 20,
          grade: 'US No. 2',
        },
      ],
    };
    const result = manageStorage(state, {
      action: 'aerate',
      lotId: 'L-STAGED',
      airflowHours: 4,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('store_grain');
    expect(
      result.state.inventory.find((lot) => lot.id === 'L-STAGED')?.moisturePct,
    ).toBe(20);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('a lot stored in an in-service bin still aerates', () => {
    const base = buildStartingState(catalog);
    const structure = base.structures.find(
      (candidate) =>
        candidate.capacityUnit === 'bu' && candidate.condition > 50,
    );
    if (structure === undefined) throw new Error('missing bushel structure');
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-BIN',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          moisturePct: 20,
          grade: 'US No. 2',
          storageStructureId: structure.id,
        },
      ],
    };
    const result = manageStorage(state, {
      action: 'aerate',
      lotId: 'L-BIN',
      airflowHours: 1,
      force: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['equilibriumMoisturePct']).toBeGreaterThan(0);
  });
});

describe('DD-03 storage readout equilibrium matches phase aeration air', () => {
  test('storage status equilibrium equals the aeration equilibrium at the same phase', () => {
    const base = buildStartingState(catalog);
    const structure = base.structures.find(
      (candidate) =>
        candidate.capacityUnit === 'bu' && candidate.condition > 50,
    );
    if (structure === undefined) throw new Error('missing bushel structure');
    // The aeration engine reads the run seed from the state, so the read must
    // use the same seed to compare like for like.
    const engineSeed = base.runConfig?.weatherSeed ?? 'farmbench';
    // Find a day with a wide diurnal swing so daily mean != phase air.
    let day = 1;
    let wideSwing = false;
    for (; day <= 365; day += 1) {
      const weather = weatherForStateRead({
        seed: engineSeed,
        climate: base.climate,
        yearIndex: base.clock.yearIndex,
        day,
      });
      if (weather !== undefined && weather.tMaxC - weather.tMinC > 3) {
        wideSwing = true;
        break;
      }
    }
    expect(wideSwing).toBe(true);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day, phase: 'night' },
      inventory: [
        ...base.inventory,
        {
          id: 'L-PHASE',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          moisturePct: 20,
          grade: 'US No. 2',
          storageStructureId: structure.id,
        },
      ],
    };
    const read = observabilityToolEntries
      .find((candidate) => candidate.tool.name === 'get_storage_status')
      ?.tool.invoke(state, {}, { catalog, seed: engineSeed });
    if (read === undefined) throw new Error('missing get_storage_status tool');
    expect(read.code).toBe('OK');
    const aerate = storageToolEntries
      .find((candidate) => candidate.tool.name === 'manage_storage')
      ?.tool.invoke(
        state,
        {
          action: 'aerate',
          lotId: 'L-PHASE',
          airflowHours: 1,
          force: true,
        },
        { catalog, seed: engineSeed },
      );
    if (aerate === undefined) throw new Error('missing manage_storage tool');
    expect(aerate.code).toBe('OK');
    expect(dataOf(read)['equilibriumMoisturePct']).toBe(
      dataOf(aerate)['equilibriumMoisturePct'],
    );
    expect(dataOf(read)['airTemperatureC']).toBe(
      dataOf(aerate)['airTemperatureC'],
    );
  });
});

describe('DD-04 storage status uses the crop safe-moisture ceiling', () => {
  test('a 14% soybean lot reports wet_holding while 12% is dry_safe', () => {
    const wetSoy = grainStorageRiskReadout({
      id: 'L-SOY-WET',
      productId: 'soybean',
      quantity: 1_000,
      unit: 'bu',
      moisturePct: 14,
      wetHoldingHours: 0,
    });
    expect(wetSoy.status).toBe('wet_holding');
    const drySoy = grainStorageRiskReadout({
      id: 'L-SOY-DRY',
      productId: 'soybean',
      quantity: 1_000,
      unit: 'bu',
      moisturePct: 12,
      wetHoldingHours: 0,
    });
    expect(drySoy.status).toBe('dry_safe');
    const corn = grainStorageRiskReadout({
      id: 'L-CORN',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      moisturePct: 14,
      wetHoldingHours: 0,
    });
    expect(corn.status).toBe('dry_safe');
  });
});

describe('DD-05 harvest echoes an ignored forecastMinC', () => {
  test('forecastMinC is reported in ignoredArgs with a seeded source', () => {
    const state = matureCornState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createHarvestWorkOrder(
      state,
      { fieldId: field.id, forecastMinC: 20, frostOverride: true },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const data = dataOf(result);
    expect(data['ignoredArgs']).toEqual(['forecastMinC']);
    expect(data['forecastSource']).toBe('seeded');
  });
});

describe('DD-06 dryer fuel is a single litre unit', () => {
  test('provisional rate and batch plan agree with the gallon authority', () => {
    expect(PROVISIONAL_DRYER_FUEL_LITRES_PER_BU).toBeCloseTo(
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON,
      12,
    );
    const plan = planDryerBatch(
      1_000,
      22,
      15,
      {
        capacityBuPerHour: 500,
        fuelLitresPerBu: PROVISIONAL_DRYER_FUEL_LITRES_PER_BU,
      },
      10,
    );
    expect(plan.fuelLitres).toBeCloseTo(
      dryerBatchFuelGallons(1_000, 7) * DRYER_LITRES_PER_GALLON,
      10,
    );
  });
});
