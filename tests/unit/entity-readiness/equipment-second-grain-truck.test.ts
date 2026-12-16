/** Acceptance regressions for the second-grain-truck fixes (F-SGT-01..08). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyHaulWorkOrder,
  haulLoadGate,
} from '../../../src/farmbench/engine/crop-haul.ts';
import {
  type MachineryEquipmentView,
  workOrderFuelBurnL,
} from '../../../src/farmbench/engine/machinery-system.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  remainingReceivingBu,
  scheduleHaulBooking,
} from '../../../src/farmbench/tools/registry/logistics.ts';
import { regulatoryHaulDistanceKm } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-second-grain-truck]]
const catalog = await loadCatalogBundle();

/** Opening farm state for the fixture helpers below. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Catalog view typed to the machinery-system seam. */
const equipmentView: MachineryEquipmentView = {
  machines: catalog.equipment.machines,
};

/** A second grain truck derived from the opening truck, with its own id. */
function secondTruck(state: FarmState) {
  const first = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'grain_truck_25t',
  );
  if (first === undefined) throw new Error('missing opening truck');
  return {
    ...first,
    machineId: 'M-SECOND',
    equipmentId: 'grain_truck_second',
  };
}

/** A grain lot of the requested size for haul/settlement fixtures. */
function grainLot(id: string, quantity: number) {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 400,
    moisturePct: 14,
  };
}

/** Minimal completed haul order, matching the scheduler's settled shape. */
function completedHaulOrder(
  id: string,
  lotId: string,
  bushels: number,
  dest = 'elevator',
) {
  return {
    id,
    operation: 'haul',
    fieldId: 'F-001',
    acres: 1,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    effectData: { kind: 'haul_grain', lotId, bushels, dest },
  } as WorkOrderState;
}

describe('F-SGT-01 completed haul settles exactly once', () => {
  test('a repeated completion mints one received lot, one fee and one ticket', () => {
    const state = {
      ...baseState(),
      inventory: [grainLot('L-SGT-SRC', 2_000)],
    };
    const order = completedHaulOrder('WO-SGT-1', 'L-SGT-SRC', 1_000);
    const once = applyHaulWorkOrder(
      state,
      order,
      order.effectData as never,
      state.clock,
    );
    const twice = applyHaulWorkOrder(
      once,
      order,
      order.effectData as never,
      state.clock,
    );

    expect(twice).toBe(once);
    expect(
      twice.inventory.filter((lot) => lot.id === 'L-WO-SGT-1-ELEV'),
    ).toHaveLength(1);
    expect(
      twice.inventory.find((lot) => lot.id === 'L-WO-SGT-1-ELEV')?.quantity,
    ).toBe(1_000);
    expect(twice.elevator?.tickets).toBe(1);
    const handling = twice.ledger.postings.filter((posting) =>
      posting.memo?.includes('WO-SGT-1'),
    );
    expect(handling).toHaveLength(1);
  });

  test('two orders on one source lot create two distinct received lots', () => {
    const state = {
      ...baseState(),
      inventory: [grainLot('L-SGT-SHARED', 2_000)],
    };
    const first = completedHaulOrder('WO-SGT-A', 'L-SGT-SHARED', 1_000);
    const second = completedHaulOrder('WO-SGT-B', 'L-SGT-SHARED', 1_000);
    const once = applyHaulWorkOrder(
      state,
      first,
      first.effectData as never,
      state.clock,
    );
    const twice = applyHaulWorkOrder(
      once,
      second,
      second.effectData as never,
      state.clock,
    );

    expect(
      twice.inventory.filter((lot) => lot.id === 'L-WO-SGT-A-ELEV'),
    ).toHaveLength(1);
    expect(
      twice.inventory.filter((lot) => lot.id === 'L-WO-SGT-B-ELEV'),
    ).toHaveLength(1);
    expect(
      twice.inventory.find((lot) => lot.id === 'L-SGT-SHARED'),
    ).toBeUndefined();
    expect(twice.elevator?.tickets).toBe(2);
  });
});

describe('F-SGT-02 distance fuel replaces the hours fallback', () => {
  const haulEffect = {
    kind: 'haul_grain' as const,
    lotId: 'L-SGT-FUEL',
    bushels: 1_000,
    dest: 'elevator',
  };

  test('a 1,000 bu elevator haul burns from distance, not ten hours at 10 L/h', () => {
    const state = baseState();
    const truck = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    if (truck === undefined) throw new Error('missing truck');
    const burn = workOrderFuelBurnL({
      state,
      machineId: truck.machineId,
      operation: 'haul',
      hours: 10,
      clock: state.clock,
      equipment: equipmentView,
      effectData: haulEffect,
    });
    const hoursBurn = workOrderFuelBurnL({
      state,
      machineId: truck.machineId,
      operation: 'till',
      hours: 10,
      clock: state.clock,
      equipment: equipmentView,
    });
    expect(burn).toBeGreaterThan(0);
    expect(burn).toBeLessThan(20);
    expect(hoursBurn).toBeGreaterThanOrEqual(100);
    expect(burn).toBeLessThan(hoursBurn / 4);
  });

  test('distance burn ignores progress hours while field work scales with hours', () => {
    const state = baseState();
    const truck = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    if (truck === undefined) throw new Error('missing truck');
    const short = workOrderFuelBurnL({
      state,
      machineId: truck.machineId,
      operation: 'haul',
      hours: 1,
      clock: state.clock,
      equipment: equipmentView,
      effectData: haulEffect,
    });
    const long = workOrderFuelBurnL({
      state,
      machineId: truck.machineId,
      operation: 'haul',
      hours: 12,
      clock: state.clock,
      equipment: equipmentView,
      effectData: haulEffect,
    });
    expect(short).toBe(long);
  });
});

describe('F-SGT-03 receiving capacity readout', () => {
  test('remaining capacity falls by the booked bushels', () => {
    const state = baseState();
    const before = remainingReceivingBu(state, 'elevator');
    const booked = scheduleHaulBooking(
      state,
      { deliveryDay: state.clock.day },
      'L-SGT-BOOK',
      1_000,
      'elevator',
    );
    expect(booked.code).toBe('DELIVERY_SCHEDULED');
    expect(remainingReceivingBu(booked.state, 'elevator')).toBe(before - 1_000);
  });
});

describe('F-SGT-04 the bound truck and load limits gate a haul', () => {
  test('a truck-declared unit passes and a tractor is refused', () => {
    const state = baseState();
    const truck = secondTruck(state);
    expect(haulLoadGate(truck, 500, 100, catalog.equipment).ok).toBe(true);
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    expect(haulLoadGate(tractor, 100, 100, catalog.equipment).code).toBe(
      'NO_CAPABLE_EQUIPMENT',
    );
    const order = completedHaulOrder('WO-SGT-CAP', 'L-SGT-CAP', 500);
    const verdict = machineCapabilityVerdict(
      state,
      { ...order, status: 'queued', operation: 'haul' },
      tractor,
      { machines: catalog.equipment.machines },
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('NO_CAPABLE_EQUIPMENT');
  });

  test('payload, GVW and spring-frost axle limits reject a heavy load', () => {
    const state = baseState();
    const truck = secondTruck(state);
    const overloaded = haulLoadGate(truck, 1_000, 100, {
      ...catalog.equipment,
      machines: catalog.equipment.machines.map((machine) =>
        machine.id === 'grain_truck_second'
          ? { ...machine, payload_tons: 5 }
          : machine,
      ),
    });
    expect(overloaded.code).toBe('PAYLOAD_EXCEEDED');
    const spring = haulLoadGate(truck, 892, 45, catalog.equipment);
    expect(spring.code).toBe('SPRING_FROST_AXLE_LIMIT');
    expect((spring.data as { axleLimitLb?: number }).axleLimitLb).toBe(15_000);
  });
});

describe('F-SGT-05 the CDL gate uses state-derived distance', () => {
  test('caller distance cannot change the regulatory distance', () => {
    const order = completedHaulOrder(
      'WO-SGT-CDL',
      'L-SGT-CDL',
      500,
      'processor',
    );
    const state = baseState();
    expect(regulatoryHaulDistanceKm(order)).toBe(42);
    const result = scheduleHaulBooking(
      state,
      { deliveryDay: 100, distanceKm: 300 },
      'L-SGT-CDL',
      500,
      'processor',
    );
    expect(result.code).toBe('DELIVERY_SCHEDULED');
  });
});

describe('F-SGT-06 the 500 km clock raises a due-service deadline', () => {
  test('501 km since service is due while 499 km with fresh hours is not', () => {
    const initial = baseState();
    const truck = secondTruck(initial);
    const state: FarmState = {
      ...initial,
      machinery: {
        ...initial.machinery,
        machines: [...initial.machinery.machines, truck],
      },
    };
    const dueState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === truck.machineId
            ? {
                ...machine,
                odometerKm: 501,
                lastServiceEngineHours: machine.engineHours ?? 0,
              }
            : machine,
        ),
      },
    };
    const due = namedDeadlines(
      dueState,
      dueState.clock.yearIndex,
      dueState.clock.day,
    );
    expect(
      due.some((entry) => entry.id === `shop:due_service:${truck.machineId}`),
    ).toBe(true);
    const freshState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === truck.machineId
            ? {
                ...machine,
                odometerKm: 499,
                lastServiceEngineHours: machine.engineHours ?? 0,
              }
            : machine,
        ),
      },
    };
    const fresh = namedDeadlines(
      freshState,
      freshState.clock.yearIndex,
      freshState.clock.day,
    );
    expect(
      fresh.some((entry) => entry.id === `shop:due_service:${truck.machineId}`),
    ).toBe(false);
  });
});

describe('F-SGT-07 sell_spot scheduling binds the requested truck', () => {
  test('a truck id is bound to the haul order and echoed in the result', () => {
    const initial = baseState();
    const state: FarmState = {
      ...initial,
      machinery: {
        ...initial.machinery,
        machines: [...initial.machinery.machines, secondTruck(initial)],
      },
    };
    const result = scheduleHaulBooking(
      state,
      { deliveryDay: 100, truckId: 'M-SECOND' },
      'L-SGT-SELL',
      500,
      'elevator',
      { catalog, seed: 'sgt-test' },
    );
    expect(result.code).toBe('DELIVERY_SCHEDULED');
    expect((result.data as { machineId?: string }).machineId).toBe('M-SECOND');
    expect(
      result.state.workOrders.some(
        (order) => order.operation === 'haul' && order.machineId === 'M-SECOND',
      ),
    ).toBe(true);
  });

  test('an unknown or non-haul truck creates no order', () => {
    const state = baseState();
    const context = { catalog, seed: 'sgt-test' };
    const unknown = scheduleHaulBooking(
      state,
      { deliveryDay: 100, truckId: 'M-NOPE' },
      'L-SGT-UNKNOWN',
      100,
      'elevator',
      context,
    );
    expect(unknown.code).toBe('UNKNOWN_MACHINE');
    expect(unknown.state.workOrders).toHaveLength(state.workOrders.length);
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const incapable = scheduleHaulBooking(
      state,
      { deliveryDay: 100, truckId: tractor.machineId },
      'L-SGT-TRACTOR',
      100,
      'elevator',
      context,
    );
    expect(incapable.code).toBe('NO_CAPABLE_EQUIPMENT');
  });
});

describe('F-SGT-08 factory options are in the provider schema', () => {
  test('buy and lease accept the handler option keys', () => {
    for (const name of ['buy_machine', 'lease_machine']) {
      const keys = fallbackArgKeysFor(name);
      expect(keys).toContain('options');
      expect(keys).toContain('optionIds');
      expect(keys).toContain('option_ids');
    }
  });

  test('option keys are not injected into unrelated tools', () => {
    expect(fallbackArgKeysFor('harvest_field')).not.toContain('optionIds');
  });
});
