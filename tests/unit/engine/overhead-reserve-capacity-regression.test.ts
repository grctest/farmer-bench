/** Regression coverage for the overhead-reserve-capacity-farmer extra-readiness report. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  availableSlotsFor,
  capacityResourcesForState,
  capacityTruthView,
  crewSlotsAfterReserves,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[scheduler#Work scheduling#Capacity]]

const catalog = await loadCatalogBundle();

function sessionForSeed1() {
  const base = createRun({ seed: '1', catalog });
  return base.then((run) =>
    createSession({ ...run, state: structuredClone(run.state) }),
  );
}

function dataOf(result: Awaited<ReturnType<typeof invokeTool>>) {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('F1: get_action_capacity nets bound operators', () => {
  test('schedulableCrew drops to zero after the owner binds an active order', async () => {
    const session = await sessionForSeed1();
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    });
    expect(configured.code).toBe('OK');
    const created = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
      acres: 10,
    });
    expect(created.code).toBe('OK');
    const id = String(dataOf(created)['id']);
    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId: id,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    const truth = capacityTruthView(session.run.state, catalog.equipment);
    expect(capacity['crew']).toBe(1);
    expect(capacity['boundOperators']).toBe(1);
    expect(capacity['schedulableCrew']).toBe(0);
    expect(capacity['schedulableBindableCrew']).toBe(0);
    expect(capacity['dispatchSlots']).toBe(truth.dispatchSlots);
    expect(truth.dispatchSlots).toBe(0);
  });

  test('a weather-paused order does not hold an operator slot', async () => {
    const run = await createRun({ seed: '1', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: 10, widthM: 30, lengthM: 150 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const paused = {
      ...createWorkOrder({
        id: 'WO-PAUSED-WEATHER',
        operation: 'till',
        fieldId: field.id,
        acres: 10,
        plan,
        createdTick: 0,
      }),
      status: 'paused_weather' as const,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    };
    const state = { ...run.state, workOrders: [paused] };
    const tool = findTool('get_action_capacity');
    if (tool === undefined) throw new TypeError('missing get_action_capacity');
    const data = tool.invoke(state, {}).data as Record<string, unknown>;
    expect(data['boundOperators']).toBe(0);
    expect(data['schedulableCrew']).toBe(1);
  });
});

describe('F2: get_action_capacity nets bound truck slots', () => {
  test('truckSlotsBound and truckSlotsFree match observation and dispatch', async () => {
    const run = await createRun({ seed: '1', catalog });
    const truck = run.state.machinery.machines.find(
      (machine) =>
        machine.equipmentId?.startsWith('grain_truck') === true &&
        machine.condition > 0 &&
        machine.outOfService !== true,
    );
    if (truck === undefined) throw new TypeError('seed 1 has no grain truck');
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: 10, widthM: 30, lengthM: 150 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const haul = {
      ...createWorkOrder({
        id: 'WO-HAUL-REG',
        operation: 'haul',
        fieldId: field.id,
        acres: 400,
        plan,
        createdTick: 0,
      }),
      status: 'active' as const,
      machineId: truck.machineId,
      operatorId: 'W-owner',
    };
    const state = { ...run.state, workOrders: [haul] };
    const tool = findTool('get_action_capacity');
    if (tool === undefined) throw new TypeError('missing get_action_capacity');
    const data = tool.invoke(state, {}).data as Record<string, unknown>;
    expect(data['trucks']).toBe(1);
    expect(data['truckSlots']).toBe(1);
    expect(data['truckSlotsBound']).toBe(1);
    expect(data['truckSlotsFree']).toBe(0);
    const observed = buildObservation(state, { catalog, seed: '1' }) as Record<
      string,
      unknown
    >;
    const observedCapacity = observed['capacity'] as Record<string, unknown>;
    expect(data['truckSlotsBound']).toBe(observedCapacity['truckSlotsBound']);
    expect(data['truckSlotsFree']).toBe(observedCapacity['truckSlotsFree']);
  });
});

describe('F3: schedulableCrewSlots agrees with the live dispatch slot math', () => {
  test('three-crew seed matches crewSlotsAfterReserves and availableSlotsFor', async () => {
    const run = await createRun({ seed: '1', catalog });
    const worker = {
      id: 'W-A',
      role: 'operator' as const,
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      certifications: [] as string[],
    };
    const state = {
      ...run.state,
      labour: {
        workers: [worker, { ...worker, id: 'W-B' }],
        wagesPayableCents: 0,
      },
    };
    const resources = capacityResourcesForState(state);
    const capacity = phaseCapacity(state.clock, resources);
    const reserve = resolveOverheadReserveHours(state, resources);
    const afterReserves = crewSlotsAfterReserves(
      state,
      capacity,
      resources.crew,
      reserve,
    );
    expect(resources.crew).toBe(3);
    expect(schedulableCrewSlots(resources.crew, reserve)).toBe(
      afterReserves.slots,
    );
    expect(availableSlotsFor(resources, 0, 0, afterReserves.slots)).toBe(
      schedulableCrewSlots(resources.crew, reserve),
    );
  });
});

describe('F4: dispatchSlots is surfaced by get_action_capacity', () => {
  test('fresh session tool dispatchSlots equals capacityTruthView', async () => {
    const session = await sessionForSeed1();
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    const truth = capacityTruthView(
      session.run.state,
      session.run.catalog.equipment,
    );
    expect(capacity['dispatchSlots']).toBe(truth.dispatchSlots);
    expect(capacity['dispatchSlots']).toBe(1);
  });
});

describe('F5: get_action_capacity distinguishes raw and post-reserve crew hours', () => {
  test('phaseCrewHours is raw, availableCrewHours is less after the reserve', async () => {
    const session = await sessionForSeed1();
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    expect(capacity['phaseCrewHours']).toBe(capacity['crewHours']);
    expect(Number(capacity['availableCrewHours'])).toBeLessThan(
      Number(capacity['phaseCrewHours']),
    );
    const tool = findTool('get_action_capacity');
    expect(tool?.description).toContain('availableCrewHours');
  });
});
