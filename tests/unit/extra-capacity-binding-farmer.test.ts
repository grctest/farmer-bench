/** Regressions for the capacity-binding-farmer findings (F1-F6). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  consumeSeedInventoryForPlantOrder,
  reverseSeedSettlementForWorkOrder,
} from '../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../src/farmbench/tools/registry-work-order-activation.ts';
import { bindRunnableCropWorkOrder } from '../../src/farmbench/tools/registry-work-order-zones.ts';

const catalog = await loadCatalogBundle();
const SEED = 'extra-capacity-binding-farmer';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function plantOrder(
  state: FarmState,
  id: string,
  status: WorkOrderState['status'] = 'proposed',
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const order = createWorkOrder({
    id,
    operation: 'plant',
    fieldId: field.id,
    acres: Math.min(10, field.acres),
    plan: planOperation(
      {
        acres: Math.min(10, field.acres),
        widthM: field.widthM,
        lengthM: field.lengthM,
      },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
    effectData: {
      kind: 'plant_crop',
      cropId: 'barley',
      seedUnits: 3600,
      seedUnit: 'lb',
      populationFactor: 1,
      seedSettlementRequired: true,
      seedInventoryRequired: true,
      seedExpenseCents: 360_000,
    },
  });
  return {
    ...order,
    status,
    progressPct: 0,
    machineId: status === 'active' ? 'row_crop_tractor_150' : null,
    operatorId: status === 'active' ? 'W-owner' : null,
  };
}

function stateWithSeedLot(quantity = 3600): FarmState {
  const state = baseState();
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-SEED-BARLEY',
        productId: 'seed-barley',
        quantity,
        unit: 'lb',
        valueCents: quantity * 100,
      },
    ],
  };
}

function settleOrder(state: FarmState, order: WorkOrderState): FarmState {
  const consumed = consumeSeedInventoryForPlantOrder(state, {
    workOrderId: order.id,
    cropId: 'barley',
    seedUnits: 3600,
    seedUnit: 'lb',
  });
  if (consumed.code !== 'OK')
    throw new Error(`consume failed: ${consumed.code}`);
  return {
    ...consumed.state,
    workOrders: consumed.state.workOrders.map((candidate) =>
      candidate.id === order.id
        ? {
            ...candidate,
            effectData: {
              ...(candidate.effectData as Record<string, unknown>),
              seedSettled: true,
            } as WorkOrderState['effectData'],
          }
        : candidate,
    ),
  };
}

describe('capacity-binding-farmer regressions', () => {
  test('F1: cancel at zero progress restores seed lot and reverses ledger', () => {
    const order = plantOrder(stateWithSeedLot(), 'WO-CANCEL', 'active');
    let state: FarmState = {
      ...stateWithSeedLot(),
      workOrders: [order],
    };
    state = settleOrder(state, order);
    expect(
      state.inventory.filter((lot) => lot.productId === 'seed-barley'),
    ).toEqual([]);

    const cancel = findTool('cancel_work_order');
    if (cancel === undefined) throw new Error('missing cancel_work_order');
    const result = cancel.invoke(
      state,
      { workOrderId: 'WO-CANCEL', reason: 'test-cancel' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['seedReversed']).toBe(true);
    const restored = result.state.inventory
      .filter((lot) => lot.productId === 'seed-barley')
      .reduce((total, lot) => total + lot.quantity, 0);
    expect(restored).toBe(3600);
    expect(
      result.state.ledger.postings.some(
        (posting) =>
          posting.memo === 'Seed settlement reversed (work order WO-CANCEL)',
      ),
    ).toBe(true);
    expect(
      result.state.extendedSystems?.inputMarketSeedConsumption?.workOrderIds.includes(
        'WO-CANCEL',
      ),
    ).toBe(false);
    const cancelled = result.state.workOrders.find((o) => o.id === 'WO-CANCEL');
    expect(cancelled?.status).toBe('cancelled');
    expect(
      (cancelled?.effectData as Record<string, unknown> | undefined)?.[
        'seedSettled'
      ],
    ).toBe(false);
  });

  test('F1: cancel after partial progress does not refund the seed', () => {
    const base = stateWithSeedLot();
    const order: WorkOrderState = {
      ...plantOrder(base, 'WO-PARTIAL', 'active'),
      progressPct: 35,
    };
    let state: FarmState = { ...base, workOrders: [order] };
    state = settleOrder(state, order);
    const cancel = findTool('cancel_work_order');
    if (cancel === undefined) throw new Error('missing cancel_work_order');
    const result = cancel.invoke(
      state,
      { workOrderId: 'WO-PARTIAL', reason: 'test-partial' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['seedReversed']).toBe(
      false,
    );
    const remaining = result.state.inventory
      .filter((lot) => lot.productId === 'seed-barley')
      .reduce((total, lot) => total + lot.quantity, 0);
    expect(remaining).toBe(0);
  });

  test('F1: reverseSeedSettlementForWorkOrder is idempotent', () => {
    const base = stateWithSeedLot();
    const order = plantOrder(base, 'WO-IDEMP', 'active');
    let state: FarmState = { ...base, workOrders: [order] };
    state = settleOrder(state, order);
    const first = reverseSeedSettlementForWorkOrder(state, 'WO-IDEMP');
    expect(first.reversed).toBe(true);
    const second = reverseSeedSettlementForWorkOrder(first.state, 'WO-IDEMP');
    expect(second.reversed).toBe(false);
    const restored = second.state.inventory
      .filter((lot) => lot.productId === 'seed-barley')
      .reduce((total, lot) => total + lot.quantity, 0);
    expect(restored).toBe(3600);
  });

  test('F2: a fleet with no planter refuses with configure_machine, not a capacity queue', () => {
    const state = baseState();
    const withoutPlanter: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.filter(
          (machine) =>
            machine.equipmentId !== 'planter_8row' &&
            machine.machineId !== 'planter_8row',
        ),
      },
    };
    const order = plantOrder(withoutPlanter, 'WO-NOPLANTER');
    const result = bindRunnableCropWorkOrder(
      withoutPlanter,
      { catalog, seed: SEED },
      order,
    );
    expect(result.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect((result.data as Record<string, unknown>)['enablingTool']).toBe(
      'configure_machine',
    );
  });

  test('F2: activate_work_order promotes a queued planter pair instead of reporting alreadyScheduled', () => {
    const seeded = stateWithSeedLot();
    const order = queueWorkOrder(
      plantOrder(seeded, 'WO-QUEUED'),
      'phase_capacity',
    );
    const queuedState: FarmState = { ...seeded, workOrders: [order] };
    const result = activateOperationWorkOrder(
      queuedState,
      {
        id: 'WO-QUEUED',
        machineId: 'row_crop_tractor_150',
        operatorId: 'W-owner',
        attachmentId: 'planter_8row',
      },
      capacityResourcesForState(
        queuedState,
        DEFAULT_CAPACITY_RESOURCES,
        catalog.equipment,
      ),
      { equipment: catalog.equipment },
      SEED,
    );
    expect(result.code).toBe('OK');
    const activated = result.state.workOrders.find((o) => o.id === 'WO-QUEUED');
    expect(activated?.status).toBe('active');
    expect(activated?.machineId).toBe('row_crop_tractor_150');
  });

  test('F4: partial fill reports fillPct, shortfall and a recovery hint', () => {
    const tool = findTool('order_input');
    if (tool === undefined) throw new Error('missing order_input');
    const base = baseState();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        inputMarket: {
          stock: 3000,
          reputation: 50,
          stockByCategory: { seed: 3000 },
        },
      },
    };
    const result = tool.invoke(
      state,
      { product: 'seed-barley', quantity: 3600 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('PARTIAL_FILL');
    const data = result.data as Record<string, unknown>;
    expect(data['requestedQuantity']).toBe(3600);
    expect(data['shortfallQuantity']).toBe(600);
    expect(typeof data['fillPct']).toBe('number');
    expect(data['enablingTool']).toBe('order_input');
    expect(typeof data['recoveryHint']).toBe('string');
  });

  test('F5/F6: observation exposes governingConstraint and a power-unit breakdown', () => {
    const state = stateWithSeedLot();
    const order = plantOrder(state, 'WO-OBS', 'active');
    const withOrder: FarmState = { ...state, workOrders: [order] };
    const observation = buildObservation(withOrder, { catalog });
    const capacity = observation.capacity as Record<string, unknown>;
    expect(capacity['powerUnitSlots']).toBeDefined();
    const observed = observation.workOrders.find((o) => o.id === 'WO-OBS');
    expect(observed?.governingConstraint).toBeDefined();
    expect(observed?.governingConstraint?.kind).toBeDefined();
  });
});
