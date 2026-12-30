/** Regression: postharvest DON mycotoxin sample-grade gate at every outlet. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyHarvestCompletion } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  publishedTestWeightBandForCrop,
  settlementGradeCapForLot,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  effectiveGradeForLot,
  grainStorageRiskReadout,
} from '../../../src/farmbench/engine/drying.ts';
import {
  lotBinTemperatureC,
  PROVISIONAL_GRAIN_TEMPERATURE_C,
} from '../../../src/farmbench/engine/food-safety.ts';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });

function grainLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'LOT-DON',
    productId: 'winter_wheat',
    quantity: 100,
    unit: 'bu',
    valueCents: 0,
    moisturePct: 16,
    grade: 'US No. 1',
    storageStructureId: 'elevator',
    storageQuality: {
      cropId: 'winter_wheat',
      handlingClass: 'grain',
      moisturePct: 16,
      storedYearIndex: 0,
      storedDay: 250,
      storageLossPct: 0,
    },
    grainTemperatureC: 30,
    wetHoldingHours: 60,
    wetHoldingLimitHours: 72,
    ...overrides,
  } as FarmState['inventory'][number];
}

describe('postharvest DON sample-grade gate', () => {
  test('F-01: winter_wheat resolves its published test-weight band and spot caps sample', () => {
    expect(publishedTestWeightBandForCrop('winter_wheat')).toEqual({
      min: 60,
      max: 60,
    });
    const cap = settlementGradeCapForLot(
      {
        productId: 'winter_wheat',
        grade: 'US No. 1',
        moisturePct: 16,
        wetHoldingHours: 60,
        grainTemperatureC: 30,
      },
      53.3,
      50,
    );
    expect(cap.grade).toBe('sample');
    expect(cap.suspect).toBe(true);
  });

  test('F-06: the sample cap never upgrades a worse persisted grade', () => {
    const smoke = grainLot({ grade: 'smoke_damaged' });
    expect(effectiveGradeForLot(smoke)).toBe('smoke_damaged');
    const clean = grainLot({ grade: 'US No. 1' });
    expect(effectiveGradeForLot(clean)).toBe('sample');
  });

  test('F-03: barley DON rejection is a registered domain refusal with zero cash', async () => {
    expect(isKnownToolCode('CROP_QUALITY_REFUSED')).toBe(true);
    expect(isDomainRejectionCode('CROP_QUALITY_REFUSED')).toBe(true);
    const barley = grainLot({
      productId: 'barley',
      moisturePct: 12,
      grainTemperatureC: 15,
      donRiskPct: 60,
      grade: 'malting',
    });
    delete (barley as unknown as Record<string, unknown>)['wetHoldingHours'];
    delete (barley as unknown as Record<string, unknown>)[
      'wetHoldingLimitHours'
    ];
    const state: FarmState = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: 300,
        yearIndex: 0,
        phase: 'evening',
        ticks: (300 - 1) * 4 + 2,
      },
      inventory: [barley],
    };
    const session = createSession({ ...run, state });
    const cashBefore = session.run.state.finance.cashCents;
    const spot = await invokeTool(session, 'sell_spot', {
      crop: 'barley',
      lotId: 'LOT-DON',
      quantity: 100,
    });
    expect(spot.code).toBe('CROP_QUALITY_REFUSED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    const elevator = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-DON',
    });
    expect(elevator.code).toBe('CROP_QUALITY_REFUSED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });

  test('F-05: whole-field winter wheat stamps the field DON floor', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0]!;
    const crop = catalog.crops.crops.find((c) => c.id === 'winter_wheat')!;
    const stand = {
      ...createCropStand({
        cropId: 'winter_wheat',
        baseTempC: crop.gdd.base_c,
        gddTarget: crop.gdd.to_maturity_c_days,
        plantingDay: 100,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 50,
        yieldUnit: crop.yield_ceiling?.unit.split('/')[0] ?? 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 500,
          harvestCostCentsPerUnit: 0,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature',
      gddAccrued: crop.gdd.to_maturity_c_days,
      biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 50,
      infectionPressure: 0.75,
      leafWetnessHours: 30,
      predictedFloweringDay: 180,
    };
    const state: FarmState = {
      ...base,
      workOrders: [],
      machinery: { ...base.machinery, machines: [] },
      fields: [
        {
          ...field,
          stoneLoad: 0,
          compaction: 0,
          rootingDepthCm: 60,
          fieldHistory: [],
          cropStand: stand,
        },
      ],
    } as FarmState;
    const order = {
      id: 'WO-H-DON',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'winter_wheat' },
    } as never;
    const next = applyHarvestCompletion(
      state,
      order,
      { kind: 'harvest_crop', cropId: 'winter_wheat' } as never,
      state.fields[0]!,
      0,
      crop,
      { yearIndex: 0, day: 280, phase: 'afternoon', ticks: 0 } as never,
      catalog.grainHandling,
      'probe-seed1',
    );
    const lot = next.inventory.at(-1);
    expect(lot?.donRiskPct).toBe(75);
    expect(typeof lot?.grainTemperatureC).toBe('number');
  });

  test('F-08/F-09: readouts expose the shared temperature and DON floor', () => {
    const unmeasured = grainLot({
      grainTemperatureC: undefined,
      donRiskPct: 60,
    });
    const state: FarmState = {
      ...run.state,
      inventory: [unmeasured],
    } as FarmState;
    const row = buildSalesObservationSlices(state, false)?.saleableLots?.[0];
    expect(row?.mycotoxinRiskIndex).toBe(60);
    expect(row?.grainTemperatureC).toBeNull();
    const readout = grainStorageRiskReadout(unmeasured);
    expect(readout.donRiskPct).toBe(60);
    expect(PROVISIONAL_GRAIN_TEMPERATURE_C).toBe(lotBinTemperatureC({}));
    expect(lotBinTemperatureC({})).toBe(20);
  });

  test('F-08: harvestToInventory carries the stamped grain temperature', () => {
    const lot = harvestToInventory({
      id: 'LOT-TEMP',
      cropId: 'winter_wheat',
      harvestedQuantity: 100,
      unit: 'bu',
      moisturePct: 15,
      grainTemperatureC: 22.5,
      grade: 'US No. 1',
      valueCentsPerUnit: 600,
    });
    expect(lot.grainTemperatureC).toBe(22.5);
  });
});
