/** Implementation regressions for the stone-picker entity-readiness findings (F-01..F-06). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  potatoFieldCureForecast,
  harvestQualityOverlay,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { areaRateAcHFor, planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  APPRAISAL_MAX_AGE_PCT,
  appraisalAgePct,
  appraisalResaleCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-stone-picker]]
const catalog = await loadCatalogBundle();
const toolContext = { catalog };
const SEED = 'sp-impl';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withPicker(state: FarmState): {
  readonly state: FarmState;
  readonly pickerId: string;
} {
  const result = findTool('buy_machine')!.invoke(
    state,
    { equipmentId: 'stone_picker' },
    toolContext,
  );
  if (result.code !== 'OK') throw new Error('could not buy picker');
  return {
    state: result.state,
    pickerId: String(dataOf(result)['machineId']),
  };
}

describe('F-01 activation recomputes the published picker rate', () => {
  test('positive: generic create-then-activate lands on 3 ac/h', () => {
    const { state, pickerId } = withPicker(baseState());
    const created = createOperationWorkOrder(
      state,
      'stone_pick',
      { fieldId: 'F-001' },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    const activated = findTool('activate_work_order')!.invoke(
      created.state,
      {
        id: String(dataOf(created)['id']),
        machineId: 'utility_tractor_75',
        operatorId: 'W-owner',
        attachmentId: pickerId,
      },
      toolContext,
    );
    expect(activated.code).toBe('OK');
    expect(Number(dataOf(activated)['areaRateAcH'])).toBe(3);
    expect(Number(dataOf(activated)['recomputedRateAcH'])).toBe(3);
  });

  test('negative: an order already at 3 ac/h is not re-scaled', () => {
    const { state, pickerId } = withPicker(baseState());
    const created = createOperationWorkOrder(
      state,
      'stone_pick',
      { fieldId: 'F-001', attachmentId: pickerId },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    expect(Number(dataOf(created)['areaRateAcH'])).toBe(3);
    const activated = findTool('activate_work_order')!.invoke(
      created.state,
      {
        id: String(dataOf(created)['id']),
        machineId: 'utility_tractor_75',
        operatorId: 'W-owner',
        attachmentId: pickerId,
      },
      toolContext,
    );
    expect(activated.code).toBe('OK');
    expect(Number(dataOf(activated)['areaRateAcH'])).toBe(3);
    expect(dataOf(activated)['recomputedRateAcH']).toBeUndefined();
  });

  test('negative: a bare tractor is refused instead of running at 7.1 ac/h', () => {
    const { state } = withPicker(baseState());
    const created = createOperationWorkOrder(
      state,
      'stone_pick',
      { fieldId: 'F-001' },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    const activated = findTool('activate_work_order')!.invoke(
      created.state,
      {
        id: String(dataOf(created)['id']),
        machineId: 'utility_tractor_75',
        operatorId: 'W-owner',
      },
      toolContext,
    );
    expect(activated.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
});

describe('F-02 a worn picker slows the stone-pick pass', () => {
  function dispatchedProgress(
    tractorCondition: number,
    pickerCondition: number,
  ): number {
    const base = baseState();
    const field = base.fields[0]!;
    const tractor = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const { state: withPickerBase, pickerId } = withPicker(base);
    const picker = withPickerBase.machinery.machines.find(
      (machine) => machine.machineId === pickerId,
    )!;
    const state: FarmState = {
      ...withPickerBase,
      machinery: {
        ...withPickerBase.machinery,
        machines: withPickerBase.machinery.machines.map((machine) => {
          if (machine.machineId === tractor.machineId) {
            return {
              ...machine,
              condition: tractorCondition,
              attachmentId: 'stone_picker',
            };
          }
          if (machine.machineId === pickerId) {
            return { ...machine, condition: pickerCondition };
          }
          return machine;
        }),
      },
    };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 2.4, speedKmh: 6.3, baseEfficiency: 0.8 },
    );
    const proposed = createWorkOrder({
      id: 'WO-SP-WORN',
      operation: 'stone_pick',
      fieldId: field.id,
      acres: 20,
      plan: { ...plan, areaRateAcH: 3 },
      createdTick: 0,
    });
    const order = {
      ...activateWorkOrder(
        reserveWorkOrder(proposed, tractor.machineId, 'W-owner'),
        state.clock.ticks,
      ),
      configuredAttachmentId: 'stone_picker',
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 0,
    };
    const result = runScheduler(
      { ...state, workOrders: [order] },
      8,
      state.clock,
      undefined,
      undefined,
      SEED,
      catalog.equipment,
    );
    return (
      result.state.workOrders.find((candidate) => candidate.id === order.id)
        ?.progressPct ?? 0
    );
  }

  test('positive: a condition-55 picker cuts the same tractor pass short', () => {
    const healthy = dispatchedProgress(100, 100);
    const worn = dispatchedProgress(100, 55);
    expect(healthy).toBeGreaterThan(0);
    expect(worn).toBeLessThan(healthy);
  });

  test('negative: the picker factor is folded in once, never double-counted', () => {
    const wornTractor = dispatchedProgress(55, 100);
    const wornPicker = dispatchedProgress(100, 55);
    expect(wornTractor).toBeCloseTo(wornPicker, 6);
  });
});

describe('F-03 potato stone forecast matches the settled grade (STONE-01)', () => {
  const POTATO_STAND = {
    cumulativeQuality: 0.95,
    plantingYear: 0,
    stage: 'mature',
    gddAccrued: 1350,
    gddTarget: 1350,
    qualityHistory: [],
  } as const;

  function potatoField(stoneLoad: number) {
    const field = baseState().fields[0]!;
    return {
      ...field,
      soil: { ...field.soil, temperatureC: 14, nitrogenKgHa: 200 },
      cropQuality: undefined,
      stoneLoad,
    } as FarmState['fields'][number];
  }

  test('positive: a stone-3 field forecasts the settled US No. 2', () => {
    const overlay = harvestQualityOverlay({
      cropId: 'potato',
      stand: POTATO_STAND,
      field: potatoField(3),
      daysDelayed: 0,
      yearIndex: 0,
      day: 200,
    });
    const forecast = potatoFieldCureForecast({
      soilTempC: 14,
      daysDelayed: 0,
      blightPressure: 0.05,
      cumulativeQuality: 0.95,
      stoneLoad: 3,
    });
    expect(overlay.grade).toBe('US No. 2');
    expect(forecast.predictedGrade).toBe(overlay.grade);
  });

  test('negative: a stone-free field forecasts US No. 1 on both paths', () => {
    const overlay = harvestQualityOverlay({
      cropId: 'potato',
      stand: POTATO_STAND,
      field: potatoField(0),
      daysDelayed: 0,
      yearIndex: 0,
      day: 200,
    });
    const forecast = potatoFieldCureForecast({
      soilTempC: 14,
      daysDelayed: 0,
      blightPressure: 0.05,
      cumulativeQuality: 0.95,
      stoneLoad: 0,
    });
    expect(overlay.grade).toBe('US No. 1');
    expect(forecast.predictedGrade).toBe('US No. 1');
  });
});

describe('F-04 dead auction depreciation constants are gone', () => {
  test('positive: a ten-year-old machine reaches the 0.4 age floor', () => {
    expect(appraisalAgePct(10)).toBe(APPRAISAL_MAX_AGE_PCT);
    expect(APPRAISAL_MAX_AGE_PCT).toBe(0.4);
    const resale = appraisalResaleCents({
      appraisalCents: 1_000_000,
      engineHours: 0,
      ageYears: 10,
      haircutPct: 0.25,
    });
    expect(resale).toBe(450_000);
  });

  test('negative: the dead constant names never reappear in machinery source', async () => {
    const text = await Bun.file(
      new URL('../../../src/farmbench/engine/machinery.ts', import.meta.url),
    ).text();
    expect(text).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(text).not.toContain('AUCTION_MIN_AGE_FACTOR');
    expect(text).not.toContain('AUCTION_HOURS_SCALE');
  });
});

describe('F-05 leased-machine refusals point at a machinery tool', () => {
  test('positive: sell and auction hints resolve to get_machinery_status', () => {
    const leased = findTool('lease_machine')!.invoke(
      baseState(),
      { equipmentId: 'stone_picker', machineId: 'M-LEASE' },
      toolContext,
    );
    expect(leased.code).toBe('OK');
    const leasedId = String(dataOf(leased)['machineId']);
    const sold = findTool('sell_machine')!.invoke(
      leased.state,
      { machineId: leasedId },
      toolContext,
    );
    expect(sold.code).toBe('LEASED_MACHINE');
    expect(dataOf(sold)['enablingTool']).toBe('get_machinery_status');
    const listed = findTool('list_machine_auction')!.invoke(
      leased.state,
      { machineId: leasedId, reservePriceCents: 1000 },
      toolContext,
    );
    expect(listed.code).toBe('LEASED_MACHINE');
    expect(dataOf(listed)['enablingTool']).toBe('get_machinery_status');
  });

  test('negative: the hint is never the land-only terminate_lease', () => {
    const leased = findTool('lease_machine')!.invoke(
      baseState(),
      { equipmentId: 'stone_picker', machineId: 'M-LEASE-2' },
      toolContext,
    );
    const leasedId = String(dataOf(leased)['machineId']);
    const sold = findTool('sell_machine')!.invoke(
      leased.state,
      { machineId: leasedId },
      toolContext,
    );
    expect(dataOf(sold)['enablingTool']).not.toBe('terminate_lease');
  });
});

describe('F-06 stone picker publishes its working speed', () => {
  test('positive: width x speed derives the published 3 ac/h', () => {
    const row = catalog.equipment.machines.find(
      (entry) => entry.id === 'stone_picker',
    );
    expect(row?.working_speed_kph).toBe(6.3);
    const derived = areaRateAcHFor(
      Number(row?.working_width_m),
      Number(row?.working_speed_kph),
    );
    expect(derived).toBeCloseTo(3, 1);
    expect(Number(row?.acres_per_hour)).toBeCloseTo(derived, 1);
  });

  test('negative: caller geometry is still ignored when the catalog row wins', () => {
    const { state, pickerId } = withPicker(baseState());
    const overridden = createOperationWorkOrder(
      state,
      'stone_pick',
      { fieldId: 'F-001', attachmentId: pickerId, implementWidthM: 1000 },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(overridden.code).toBe('OK');
    expect(Number(dataOf(overridden)['areaRateAcH'])).toBe(3);
    expect(dataOf(overridden)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM']),
    );
  });
});
