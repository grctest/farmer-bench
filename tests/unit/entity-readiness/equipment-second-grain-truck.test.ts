/** Acceptance regressions for the second-grain-truck fixes (F-SGT-01..08). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyHaulWorkOrder,
  haulBushelWeightLbForCrop,
  haulLoadGate,
  haulQueueIdleOnceKey,
} from '../../../src/farmbench/engine/crop-haul.ts';
import { freightCostCents } from '../../../src/farmbench/engine/freight.ts';
import {
  repairDowntimeDays,
  usedMarketFullConditionBasisCents,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  type MachineryEquipmentView,
  workOrderFuelBurnL,
} from '../../../src/farmbench/engine/machinery-system.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { haulComplianceVerdict } from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { haulDistanceKmForDest } from '../../../src/farmbench/engine/task-assignments.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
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
    const state = {
      ...baseState(),
      inventory: [grainLot('L-SGT-BOOK', 2_000)],
    };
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
    const state = {
      ...baseState(),
      inventory: [grainLot('L-SGT-CDL', 2_000)],
    };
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
      inventory: [grainLot('L-SGT-SELL', 2_000)],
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
    const state = {
      ...baseState(),
      inventory: [
        grainLot('L-SGT-UNKNOWN', 500),
        grainLot('L-SGT-TRACTOR', 500),
      ],
    };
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

describe('SGT-F-01 owned-truck haul settles elevator queue idle once', () => {
  test('a queued haul posts one idle debit and a replay does nothing', () => {
    const state = {
      ...baseState(),
      inventory: [grainLot('L-SGT-QUEUE', 500)],
    };
    const order = {
      ...completedHaulOrder('WO-SGT-QUEUE', 'L-SGT-QUEUE', 400),
      effectData: {
        kind: 'haul_grain' as const,
        lotId: 'L-SGT-QUEUE',
        bushels: 400,
        dest: 'elevator',
        queueWaitHours: 2,
        queueIdleCents: 9_000,
      },
    };
    const after = applyHaulWorkOrder(
      state,
      order,
      order.effectData,
      state.clock,
    );
    const idlePostings = after.ledger.postings.filter(
      (posting) => posting.onceKey === haulQueueIdleOnceKey('WO-SGT-QUEUE'),
    );
    expect(idlePostings).toHaveLength(1);
    const delivery = after.elevator?.receivingDeliveries?.find(
      (record) => record.workOrderId === 'WO-SGT-QUEUE',
    );
    expect(delivery?.queueIdleCents).toBe(9_000);
    expect(delivery?.queueWaitHours).toBe(2);
    const replay = applyHaulWorkOrder(
      after,
      order,
      order.effectData,
      state.clock,
    );
    expect(replay).toBe(after);
  });
});

describe('SGT-F-02 contractor hauling moves grain with both trucks out of service', () => {
  test('a named lot lands at the destination with no serviceable owned truck', () => {
    const initial = baseState();
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 200 },
      inventory: [...initial.inventory, grainLot('L-SGT-CONTRACT', 500)],
      machinery: {
        ...initial.machinery,
        machines: initial.machinery.machines.map((machine) =>
          (machine.equipmentId ?? '').startsWith('grain_truck')
            ? { ...machine, outOfService: true }
            : machine,
        ),
      },
    };
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      state,
      {
        service: 'hauling',
        fieldId: state.fields[0]?.id,
        acres: 5,
        lotId: 'L-SGT-CONTRACT',
        bushels: 400,
        dest: 'elevator',
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['effect']).toBe('haul_delivered');
    expect(data['recordedOnly']).toBe(false);
    expect(data['deliveredBushels']).toBe(400);
    const receiptId = data['receiptLotId'];
    expect(typeof receiptId).toBe('string');
    const receipt = result.state.inventory.find(
      (candidate) => candidate.id === receiptId,
    );
    expect(receipt?.quantity).toBe(400);
    expect(receipt?.storageStructureId).toBe('elevator');
    expect(
      result.state.inventory.find((lot) => lot.id === 'L-SGT-CONTRACT')
        ?.quantity,
    ).toBe(100);
  });
});

describe('SGT-F-03 road-haul fuel reads the buyer route, not field geometry', () => {
  test('widening the field plan does not change a haul burn', () => {
    const state = baseState();
    const truck = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    if (truck === undefined) throw new Error('missing truck');
    const toll = {
      ...completedHaulOrder('WO-SGT-ROUTE', 'L-SGT-ROUTE', 500, 'processor'),
      machineId: truck.machineId,
      status: 'active' as const,
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 1,
    };
    const narrow = { ...state, workOrders: [...state.workOrders, toll] };
    const wide = {
      ...state,
      workOrders: [
        ...state.workOrders,
        { ...toll, totalDistanceKm: 400, remainingDistanceKm: 400 },
      ],
    };
    const burn = (probe: FarmState) =>
      workOrderFuelBurnL({
        state: probe,
        machineId: truck.machineId,
        operation: 'haul',
        hours: 1,
        clock: state.clock,
        equipment: equipmentView,
        effectData: toll.effectData,
      });
    expect(burn(narrow)).toBe(burn(wide));
    expect(burn(narrow)).toBeGreaterThan(0);
    const routeDistance = haulDistanceKmForDest('processor');
    expect(freightCostCents(routeDistance, 1)).toBe(routeDistance * 185);
  });
});

describe('SGT-F-04 used acquisition books NAV at the paid-price basis', () => {
  test('a used second truck mints resale at 75% of its purchase price, not 978k', () => {
    const initial = baseState();
    const state: FarmState = {
      ...initial,
      finance: { ...initial.finance, cashCents: 5_000_000 },
    };
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: 'grain_truck_second', used: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'grain_truck_second',
    );
    if (machine === undefined) throw new Error('used truck not minted');
    expect(machine.purchaseCostCents).toBe(2_362_500);
    const ratio = machine.resaleValueCents / (machine.purchaseCostCents ?? 1);
    expect(ratio).toBeGreaterThanOrEqual(0.74);
    expect(ratio).toBeLessThanOrEqual(0.76);
    expect(machine.resaleValueCents).toBeGreaterThan(978_750);
    expect(
      usedMarketFullConditionBasisCents(2_362_500, 58, 2_000, 0),
    ).toBeGreaterThan(2_362_500);
  });
});

describe('SGT-F-05 truck unload_grain and transport_machine are reachable', () => {
  test('the second truck cargo bed unloads into a bushel bin', () => {
    const initial = baseState();
    const unit = secondTruck(initial);
    const state: FarmState = {
      ...initial,
      machinery: {
        ...initial.machinery,
        machines: [...initial.machinery.machines, unit],
      },
    };
    const bin = state.structures.find(
      (structure) => structure.capacityUnit === 'bu',
    );
    if (bin === undefined) throw new Error('missing bin');
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const empty = tool.invoke(
      state,
      { machineId: unit.machineId, structureId: bin.id },
      { catalog },
    );
    expect(empty.code).toBe('GRAIN_TANK_EMPTY');
    const cargo = {
      id: 'L-SGT-TRUCK-CARGO',
      productId: 'corn',
      quantity: 300,
      unit: 'bu',
      valueCents: 600_000,
      truckLoadMachineId: unit.machineId,
    };
    const loaded = { ...state, inventory: [...state.inventory, cargo] };
    const moved = tool.invoke(
      loaded,
      { machineId: unit.machineId, structureId: bin.id },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    const binned = moved.state.inventory.find((lot) => lot.id === cargo.id);
    expect(binned?.storageStructureId).toBe(bin.id);
    expect(binned?.truckLoadMachineId).toBeUndefined();
  });

  test('start_work_order admits the transport_machine operation', () => {
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('start_work_order missing');
    const schema = tool.inputSchema as {
      properties?: { operation?: { enum?: string[] } };
    };
    expect(schema.properties?.operation?.enum).toContain('transport_machine');
  });
});

describe('SGT-F-06 trailer configuration is persisted per truck', () => {
  test('the second truck hitch is independent and a flatbed tightens its payload', () => {
    const initial = baseState();
    const state: FarmState = {
      ...initial,
      machinery: {
        ...initial.machinery,
        machines: [...initial.machinery.machines, secondTruck(initial)],
      },
    };
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const configured = tool.invoke(
      state,
      { machineId: 'M-SECOND', trailer: 'flatbed' },
      { catalog },
    );
    expect(configured.code).toBe('OK');
    const second = configured.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-SECOND',
    );
    expect(second?.configure?.trailer).toMatchObject({
      trailerType: 'flatbed',
      axles: 2,
      ratedPayloadTons: 16,
    });
    const first = configured.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    expect(first?.configure?.trailer).toBeUndefined();
    const unknownTrailer = tool.invoke(
      state,
      { machineId: 'M-SECOND', trailer: 'banana' },
      { catalog },
    );
    expect(unknownTrailer.code).toBe('VALIDATION_ERROR');
    expect(unknownTrailer.state).toBe(state);
    const tight = haulLoadGate(second, 700, 180, catalog.equipment, 56);
    expect(tight.code).toBe('PAYLOAD_EXCEEDED');
  });
});

describe('SGT-F-07 freight is a disclosed transport-driver charge', () => {
  test('a haul bound to the second truck pays the full line and names the basis', () => {
    const initial = baseState();
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 200 },
      inventory: [...initial.inventory, grainLot('L-SGT-FREIGHT', 2_000)],
      machinery: {
        ...initial.machinery,
        machines: [...initial.machinery.machines, secondTruck(initial)],
      },
    };
    const schedule = findTool('schedule_delivery');
    const haul = findTool('haul_load');
    if (schedule === undefined || haul === undefined) {
      throw new Error('logistics tool missing');
    }
    const booked = schedule.invoke(
      state,
      {
        dest: 'elevator',
        deliveryDay: state.clock.day,
        bushels: 500,
      },
      { catalog },
    );
    expect(booked.code).toBe('OK');
    const result = haul.invoke(
      booked.state,
      {
        fieldId: state.fields[0]?.id,
        lotId: 'L-SGT-FREIGHT',
        bushels: 500,
        dest: 'elevator',
        machineId: 'M-SECOND',
        operatorId: 'W-owner',
      },
      { catalog, seed: 'sgt-freight' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['freightBasis']).toBe('transport_driver_charge');
    expect(data['machineOwned']).toBe(true);
    expect(data['freightCents']).toBe(
      freightCostCents(data['distanceKm'] as number, data['truckLoads'] as number),
    );
  });
});

describe('SGT-F-08 breakdown downtime widens below condition 20', () => {
  test('a wrecked truck books five days and a healthy one two', () => {
    const base = {
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer' as const,
    };
    expect(repairDowntimeDays({ ...base, breakdownCondition: 15 })).toBe(5);
    expect(repairDowntimeDays({ ...base, breakdownCondition: 60 })).toBe(2);
  });
});

describe('SGT-F-09 lat.md names the haul binding authorities', () => {
  test('machinery-labor cites haulLoadGate and haulComplianceVerdict', () => {
    const text = readFileSync('lat.md/machinery-labor.md', 'utf8');
    expect(text).toContain('haulComplianceVerdict');
    expect(text).toContain('haulLoadGate');
    expect(text).toContain('machineCapabilityVerdict');
  });
});

describe('SGT-F-10 the legacy auction age constants are gone', () => {
  test('machinery.ts has no second valuation path', () => {
    const text = readFileSync('src/farmbench/engine/machinery.ts', 'utf8');
    expect(text).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(text).not.toContain('AUCTION_MIN_AGE_FACTOR');
  });
});

describe('SGT-F-11 payload compliance weighs the crop test weight', () => {
  test('a 60 lb/bu soybean load is refused at 834 bu on the second truck', () => {
    const initial = baseState();
    const unit = secondTruck(initial);
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 180 },
      inventory: [
        {
          id: 'L-SGT-SOY',
          productId: 'soybean',
          quantity: 2_000,
          unit: 'bu',
          valueCents: 2_000_000,
          storageStructureId: 'grain_bin_hopper',
        } as FarmState['inventory'][number],
      ],
    };
    const soybeanWeight = haulBushelWeightLbForCrop('soybean');
    expect(soybeanWeight).toBe(60);
    expect(
      haulLoadGate(unit, 834, 180, catalog.equipment, soybeanWeight).code,
    ).toBe('PAYLOAD_EXCEEDED');
    expect(
      haulLoadGate(unit, 833, 180, catalog.equipment, soybeanWeight).ok,
    ).toBe(true);
    expect(haulLoadGate(unit, 892, 180, catalog.equipment, 56).ok).toBe(true);
    const heavy = {
      ...completedHaulOrder('WO-SGT-SOY-H', 'L-SGT-SOY', 850),
      machineId: unit.machineId,
      effectData: {
        kind: 'haul_grain' as const,
        lotId: 'L-SGT-SOY',
        bushels: 850,
        dest: 'elevator',
      },
    };
    const verdict = haulComplianceVerdict(
      state,
      heavy,
      unit,
      { machines: catalog.equipment.machines },
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('PAYLOAD_EXCEEDED');
  });
});
