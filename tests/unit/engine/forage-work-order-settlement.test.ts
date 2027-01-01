/** Regressions for forage work-order settlement through the scheduler. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#forage-work-order-settlement]]
const catalog = await loadCatalogBundle();

function forageSettlementOrder(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order = {
    ...createWorkOrder({
      id: 'WO-FORAGE-SETTLE',
      operation: 'mow_forage',
      fieldId: field.id,
      acres: field.acres,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
      effectData: {
        kind: 'forage_field' as const,
        operation: 'mow_forage' as const,
        cropId: 'alfalfa',
        storageId: 'barn',
      },
    }),
    status: 'complete' as const,
  };
  return order;
}

describe('forage work-order settlement', () => {
  test('crop completion is a no-op for a forage_field work order', async () => {
    const state = buildStartingState(catalog);
    const order = forageSettlementOrder(state);
    const complete = () =>
      applyCropWorkOrderCompletion(
        state,
        order,
        catalog.crops,
        state.clock,
        catalog.grainHandling,
        'forage-settlement',
      );
    expect(complete).not.toThrow();
    expect(complete()).toEqual(state);
  });

  test('a completed mow order stays complete with no settlement failure', async () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-FORAGE-DISPATCH',
      operation: 'mow_forage',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: 0,
      effectData: {
        kind: 'forage_field',
        operation: 'mow_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      },
    });
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, machine.machineId, 'W-owner'),
      0,
    );
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });

    let current: FarmState = { ...state, workOrders: [active] };
    for (let tickIndex = 0; tickIndex < 24; tickIndex += 1) {
      current = runTick(
        current,
        [scheduler],
        { seed: 'forage-settlement' },
        undefined,
        { allowPartialSystems: true },
      );
      if (current.workOrders[0]?.status === 'complete') break;
    }
    expect(current.workOrders[0]?.status).toBe('complete');
    expect(
      current.notices.some(
        (notice) => notice.code === 'CROP_SETTLEMENT_FAILED',
      ),
    ).toBe(false);
  });
});
