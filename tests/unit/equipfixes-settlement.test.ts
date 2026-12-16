/** Cross-cutting equipment fixes: calibration consequences and once-only settlement. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { planterSeedErrorPct } from '../../src/farmbench/engine/calibration.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { applyHaulWorkOrder } from '../../src/farmbench/engine/crop-haul.ts';
import { dayOrdinal } from '../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#equipfixes-settlement]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function plantedStand(calibrated: boolean) {
  const state = baseState();
  const field = state.fields[0];
  const planter = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'planter_8row',
  );
  if (field === undefined || planter === undefined) {
    throw new Error('missing field or planter');
  }
  const day = 120;
  const stamped = {
    ...planter,
    calibrationDays: {
      ...(planter.calibrationDays ?? {}),
      ...(calibrated
        ? { planter: dayOrdinal(state.clock.yearIndex, day) }
        : {}),
    },
  };
  const staged: FarmState = {
    ...state,
    clock: { ...state.clock, day },
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === planter.machineId ? stamped : machine,
      ),
    },
  };
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const order: WorkOrderState = {
    ...createWorkOrder({
      id: 'WO-EQ-PLANT',
      operation: 'plant',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 0,
      createdTick: state.clock.ticks,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
    }),
    machineId: planter.machineId,
    operatorId: 'W-owner',
    status: 'active',
    startedTick: state.clock.ticks,
  };
  const completed = applyCropWorkOrderCompletion(staged, order, catalog.crops, {
    ...staged.clock,
    phase: 'afternoon',
  });
  return completed.fields[0]?.cropStand;
}

describe('equipfixes: overdue calibration changes the stand, not just a notice', () => {
  test('an overdue planter lowers population and quality against a calibrated one', () => {
    const overdue = plantedStand(false);
    const calibrated = plantedStand(true);
    expect(overdue).toBeDefined();
    expect(calibrated).toBeDefined();
    expect(overdue?.populationFactor).toBeCloseTo(
      1 - planterSeedErrorPct(true),
      6,
    );
    expect(calibrated?.populationFactor).toBeCloseTo(1, 6);
    expect(overdue?.seedQuality ?? 1).toBeLessThan(
      calibrated?.seedQuality ?? 0,
    );
  });
});

describe('equipfixes: haul settlement is once per order', () => {
  const grainLot = {
    id: 'L-EQ-SRC',
    productId: 'corn',
    quantity: 2_000,
    unit: 'bu',
    valueCents: 800_000,
    moisturePct: 14,
  };
  const haulOrder = {
    id: 'WO-EQ-HAUL',
    operation: 'haul' as const,
    fieldId: 'F-001',
    acres: 1,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'complete' as const,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    effectData: {
      kind: 'haul_grain' as const,
      lotId: 'L-EQ-SRC',
      bushels: 1_000,
      dest: 'elevator',
    },
  } as WorkOrderState;

  test('a second completion is a no-op with no duplicate lot, fee or ticket', () => {
    const state: FarmState = { ...baseState(), inventory: [grainLot] };
    const once = applyHaulWorkOrder(
      state,
      haulOrder,
      haulOrder.effectData as never,
      state.clock,
    );
    const twice = applyHaulWorkOrder(
      once,
      haulOrder,
      haulOrder.effectData as never,
      state.clock,
    );
    expect(twice).toBe(once);
    expect(
      twice.inventory.filter((lot) => lot.id === 'L-WO-EQ-HAUL-ELEV'),
    ).toHaveLength(1);
    expect(twice.elevator?.tickets).toBe(1);
    expect(
      twice.ledger.postings.filter((posting) =>
        posting.memo.includes('WO-EQ-HAUL'),
      ),
    ).toHaveLength(1);
  });
});

describe('equipfixes: generic bale orders need a forage plan', () => {
  test('a bare bale work order is refused before fuel or wear can post', () => {
    const state = baseState();
    const created = createOperationWorkOrder(state, 'bale_forage', {
      fieldId: state.fields[0]?.id,
    });
    expect(created.code).not.toBe('OK');
    expect(created.state).toBe(state);
  });
});
