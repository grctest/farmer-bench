/**
 * Capacity arbitration: one binding owner per resource, release on every
 * terminal transition, night work gated by lights + overtime and charged once,
 * and replay-safe dispatch.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  availableSlotsFor,
  capacityResourcesForState,
  capacityTruthView,
  nightLightsForState,
  ownerHoursAfterBinding,
  phaseCapacity,
  truckDoubleBookingRefusal,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  boundTruckSlots,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  failWorkOrder,
  isResourceHoldingStatus,
  orderHoldsMachine,
  orderHoldsOperator,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-capacity-arbitration]]
const catalog = await loadCatalogBundle();

function planFor(state: FarmState) {
  const field = state.fields[0];
  const acres = field?.acres ?? 10;
  return planOperation(
    { acres, widthM: 200, lengthM: acres * 160 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
}

function proposedTill(id: string, state: FarmState): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: state.fields[0]?.acres ?? 10,
    plan: planFor(state),
    createdTick: 0,
  });
}

function queuedTill(id: string, state: FarmState): WorkOrderState {
  return { ...proposedTill(id, state), status: 'queued' };
}

function boundTill(
  id: string,
  state: FarmState,
  machineId: string,
  operatorId: string,
): WorkOrderState {
  return activateWorkOrder(
    reserveWorkOrder(proposedTill(id, state), machineId, operatorId),
    0,
  );
}

function nightClock(state: FarmState) {
  return { ...state.clock, phase: 'night' as const };
}

function withLighting(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      security: {
        controls: [
          {
            id: 'SEC-yard-lighting',
            siteId: 'yard',
            controlId: 'lighting',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct: 100,
          },
        ],
        alarms: [],
      },
    },
  };
}

function withWellbeing(state: FarmState, workedHoursToday: number): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        fatigue: 0,
        sleepDebt: 0,
        stress: 0,
        consecutiveWorkDays: 0,
        workedHoursToday,
      },
    },
  };
}

function withMachines(state: FarmState, count: number): FarmState {
  return {
    ...state,
    machinery: { machines: state.machinery.machines.slice(0, count) },
  };
}

function withWorkers(state: FarmState, count: number): FarmState {
  const workers = Array.from({ length: count }, (_unused, index) => ({
    id: `W-${index + 1}`,
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: [] as string[],
  }));
  return {
    ...state,
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: workers.map((worker) => ({
      workerId: worker.id,
      specialty: 'machine_operator',
    })),
  };
}

/** True when any machine or operator id is held by more than one live order. */
function hasDoubleBinding(orders: readonly WorkOrderState[]): boolean {
  const machines = boundMachineIds(orders);
  const operators = boundOperatorIds(orders);
  return (
    new Set(machines).size !== machines.length ||
    new Set(operators).size !== operators.length
  );
}

describe('capacity authority', () => {
  test('night lights come from installed state, never a caller flag', async () => {
    const run = await createRun({ seed: 'enh-cap-lights' });
    expect(nightLightsForState(run.state)).toBe(false);
    const lit = withLighting(run.state);
    expect(nightLightsForState(lit)).toBe(true);
    const worn = {
      ...lit,
      extendedSystems: {
        ...lit.extendedSystems,
        security: {
          controls:
            lit.extendedSystems?.security?.controls.map((control) => ({
              ...control,
              conditionPct: 0,
            })) ?? [],
          alarms: [],
        },
      },
    };
    expect(nightLightsForState(worn)).toBe(false);
  });

  test('night capacity is zero without lights and the full window once with lights', async () => {
    const run = await createRun({ seed: 'enh-cap-night' });
    const dark = phaseCapacity(
      nightClock(run.state),
      capacityResourcesForState(run.state),
    );
    expect(dark.fieldHours).toBe(0);
    expect(dark.overtimeHours).toBe(0);
    const lit = phaseCapacity(
      nightClock(run.state),
      capacityResourcesForState(withLighting(run.state)),
    );
    expect(lit.fieldHours).toBe(lit.windowHours);
    expect(lit.overtimeHours).toBe(lit.fieldHours);
  });

  test('the truth view publishes the dispatch bound, not only crew slots', async () => {
    const run = await createRun({ seed: 'enh-cap-truth' });
    const state = withMachines(withWorkers(run.state, 2), 1);
    const view = capacityTruthView(state);
    expect(view.slots).toBe(3);
    expect(view.dispatchSlots).toBe(1);
    expect(
      availableSlotsFor(capacityResourcesForState(state), 0, 0, view.slots),
    ).toBe(view.dispatchSlots);
  });

  test('owner hours project only orders that still hold an operator', async () => {
    const run = await createRun({ seed: 'enh-cap-owner-hours' });
    const machine = run.state.machinery.machines[0]?.machineId ?? 'M-1';
    const active = boundTill('WO-OWNER-ACTIVE', run.state, machine, 'W-owner');
    const weatherPaused = pauseWorkOrder(
      boundTill('WO-OWNER-PAUSED', run.state, machine, 'W-owner'),
      'weather',
      'rain',
      run.state.clock.day,
      run.state.clock.yearIndex,
    );
    expect(orderHoldsOperator(weatherPaused)).toBe(false);
    const state = withWellbeing(
      {
        ...run.state,
        workOrders: [active, weatherPaused],
      },
      8,
    );
    // One live binding plus the projected one; the weather pause released its
    // operator and must not be charged as owner hours (it would be 14 if it
    // still counted).
    expect(ownerHoursAfterBinding(state)).toBe(12);
  });
});

describe('binding arbitration', () => {
  test('dispatch never exceeds available machine or crew slots', async () => {
    const run = await createRun({ seed: 'enh-cap-slots' });
    const state = withMachines(run.state, 3);
    const orders = Array.from({ length: 6 }, (_unused, index) =>
      queuedTill(`WO-SLOT-${index}`, state),
    );
    const result = runScheduler(
      { ...state, workOrders: orders },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 0, overheadReserveHours: 0 },
    );
    const live = result.state.workOrders.filter(
      (order) => order.status === 'active' || order.status === 'reserved',
    );
    expect(live.length).toBeLessThanOrEqual(1);
    expect(hasDoubleBinding(result.state.workOrders)).toBe(false);
  });

  test('an active order sharing a held machine is queued, not double-bound', async () => {
    const run = await createRun({ seed: 'enh-cap-shared' });
    const machine = run.state.machinery.machines[0]?.machineId ?? 'M-1';
    const holder = pauseWorkOrder(
      boundTill('WO-HOLDER', run.state, machine, 'W-owner'),
      'operator',
      'manual hold',
      run.state.clock.day,
      run.state.clock.yearIndex,
    );
    const operatorReleased = { ...holder, operatorId: null };
    const contender = boundTill('WO-CONTENDER', run.state, machine, 'W-owner');
    const result = runScheduler(
      {
        ...run.state,
        workOrders: [operatorReleased, contender],
      },
      2,
      run.state.clock,
      { crew: 1, machines: 2, trucks: 0, overheadReserveHours: 0 },
    );
    expect(result.progressed).toHaveLength(0);
    expect(hasDoubleBinding(result.state.workOrders)).toBe(false);
  });

  test('replaying the same dispatch is deterministic and never double-binds', async () => {
    const run = await createRun({ seed: 'enh-cap-replay' });
    const state = withMachines(run.state, 3);
    const seeded = {
      ...state,
      workOrders: [
        queuedTill('WO-REPLAY-A', state),
        queuedTill('WO-REPLAY-B', state),
        queuedTill('WO-REPLAY-C', state),
      ],
    };
    const resources = {
      crew: 1,
      machines: 3,
      trucks: 0,
      overheadReserveHours: 0,
    };
    const first = runScheduler(seeded, 2, state.clock, resources);
    const replay = runScheduler(seeded, 2, state.clock, resources);
    expect(replay.state.workOrders).toEqual(first.state.workOrders);
    expect(hasDoubleBinding(first.state.workOrders)).toBe(false);
    const next = runScheduler(first.state, 2, state.clock, resources);
    expect(hasDoubleBinding(next.state.workOrders)).toBe(false);
    const activeMachineIds = next.state.workOrders
      .filter(orderHoldsMachine)
      .map((order) => order.machineId);
    expect(new Set(activeMachineIds).size).toBe(activeMachineIds.length);
  });

  test('truck work is capped by the serviceable truck fleet', async () => {
    const run = await createRun({ seed: 'enh-cap-trucks' });
    const state = run.state;
    const haulPlan = planFor(state);
    const haulOrders = ['WO-TRUCK-A', 'WO-TRUCK-B'].map((id) => ({
      ...createWorkOrder({
        id,
        operation: 'haul',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 10,
        plan: haulPlan,
        createdTick: 0,
      }),
      status: 'queued' as const,
    }));
    const result = runScheduler(
      { ...state, workOrders: haulOrders },
      2,
      state.clock,
      { crew: 1, machines: 10, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'farmbench',
      catalog.equipment,
    );
    const activeTruckOps = result.state.workOrders.filter(
      (order) => order.operation === 'haul' && orderHoldsMachine(order),
    );
    expect(activeTruckOps.length).toBeLessThanOrEqual(1);
    expect(boundTruckSlots(result.state.workOrders, state)).toBeLessThanOrEqual(
      1,
    );
  });

  test('an unload bind on a truck already hauling is refused', async () => {
    const run = await createRun({ seed: 'enh-cap-unload' });
    const state = run.state;
    const truck = state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    );
    if (truck === undefined) throw new Error('opening fleet has no truck');
    const haul = {
      ...createWorkOrder({
        id: 'WO-HAUL-BOUND',
        operation: 'haul',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 10,
        plan: planFor(state),
        createdTick: 0,
        machineId: truck.machineId,
      }),
      status: 'active' as const,
      operatorId: 'W-owner',
    };
    const unload = createWorkOrder({
      id: 'WO-UNLOAD',
      operation: 'unload_grain',
      fieldId: state.fields[0]?.id ?? 'F-001',
      acres: 1,
      plan: planFor(state),
      createdTick: 0,
    });
    const staged = { ...state, workOrders: [haul] };
    expect(
      truckDoubleBookingRefusal(staged.workOrders, unload.id, truck.machineId),
    ).not.toBeNull();
    const verdict = machineCapabilityVerdict(staged, unload, truck);
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('TRUCK_ALREADY_BOUND');
    // Control: the same unload bind is legal while the truck is idle, so the
    // refusal above comes from the haul binding, not another gate.
    expect(
      machineCapabilityVerdict({ ...state, workOrders: [] }, unload, truck).ok,
    ).toBe(true);
  });
});

describe('release on terminal transitions', () => {
  test('complete, cancel and fail release both bindings', async () => {
    const run = await createRun({ seed: 'enh-cap-release' });
    const machine = run.state.machinery.machines[0]?.machineId ?? 'M-1';
    const active = boundTill('WO-RELEASE', run.state, machine, 'W-owner');
    expect(orderHoldsMachine(active)).toBe(true);
    expect(orderHoldsOperator(active)).toBe(true);

    const completed = completeWorkOrder({ ...active, progressPct: 100 });
    expect(completed.status).toBe('complete');
    expect(completed.machineId).toBeNull();
    expect(completed.operatorId).toBeNull();
    expect(completed.lastMachineId).toBe(machine);
    expect(isResourceHoldingStatus(completed.status)).toBe(false);

    const cancelled = cancelWorkOrder(active, 'agent cancelled');
    expect(cancelled.machineId).toBeNull();
    expect(cancelled.operatorId).toBeNull();
    expect(isResourceHoldingStatus(cancelled.status)).toBe(false);

    const failed = failWorkOrder(active, 'settlement failed');
    expect(failed.machineId).toBeNull();
    expect(failed.operatorId).toBeNull();
    expect(isResourceHoldingStatus(failed.status)).toBe(false);
  });

  test('queueing a bound order releases both bindings', async () => {
    const run = await createRun({ seed: 'enh-cap-queue-release' });
    const machine = run.state.machinery.machines[0]?.machineId ?? 'M-1';
    const active = boundTill('WO-QUEUE', run.state, machine, 'W-owner');
    const queued = queueWorkOrder(active, 'phase_capacity');
    expect(queued.status).toBe('queued');
    expect(queued.machineId).toBeNull();
    expect(queued.operatorId).toBeNull();
    expect(isResourceHoldingStatus(queued.status)).toBe(false);
  });

  test('weather pause releases the operator and keeps the machine on hold', async () => {
    const run = await createRun({ seed: 'enh-cap-weather-release' });
    const machine = run.state.machinery.machines[0]?.machineId ?? 'M-1';
    const active = boundTill('WO-WEATHER', run.state, machine, 'W-owner');
    const paused = pauseWorkOrder(
      active,
      'weather',
      'storm',
      run.state.clock.day,
      run.state.clock.yearIndex,
    );
    expect(paused.status).toBe('paused_weather');
    expect(paused.machineId).toBe(machine);
    expect(paused.operatorId).toBeNull();
    expect(orderHoldsMachine(paused)).toBe(true);
    expect(orderHoldsOperator(paused)).toBe(false);
    expect(boundOperatorIds([paused])).toEqual([]);
  });
});

describe('night passes', () => {
  test('night dispatch needs lights and charges operator overtime once', async () => {
    const run = await createRun({ seed: 'enh-cap-night-charge' });
    const lit = withLighting(run.state);
    const machine = lit.machinery.machines[0]?.machineId ?? 'M-1';

    const darkState = {
      ...run.state,
      workOrders: [queuedTill('WO-DARK', run.state)],
    };
    const darkFieldHours = phaseCapacity(
      nightClock(darkState),
      capacityResourcesForState(darkState),
    ).fieldHours;
    const dark = runScheduler(
      darkState,
      darkFieldHours,
      nightClock(darkState),
      { crew: 1, machines: 10, trucks: 0, overheadReserveHours: 0 },
    );
    expect(
      dark.state.workOrders.filter((order) => order.status === 'active'),
    ).toHaveLength(0);

    const workerState = withWorkers(lit, 1);
    const workerId = workerState.labour?.workers[0]?.id ?? 'W-1';
    const active = boundTill('WO-NIGHT', workerState, machine, workerId);
    const nightFieldHours = phaseCapacity(
      nightClock(workerState),
      capacityResourcesForState(workerState),
    ).fieldHours;
    const result = runScheduler(
      { ...workerState, workOrders: [active] },
      nightFieldHours,
      nightClock(workerState),
      { crew: 2, machines: 10, trucks: 0, overheadReserveHours: 0 },
    );
    expect(result.progressed).toHaveLength(1);
    const progressedHours = result.progressed[0]?.hours ?? 0;
    expect(progressedHours).toBeGreaterThan(0);
    // The order completed, so its binding is released; the charge still goes
    // to the operator who worked it.
    expect(result.progressed[0]?.order.operatorId).toBeNull();
    expect(result.progressed[0]?.operatorId).toBe(workerId);
    const seam = result.state.workerSeams?.find(
      (entry) => entry.workerId === workerId,
    );
    expect(seam?.hoursWorkedToday).toBeCloseTo(progressedHours, 6);
  });

  test('the owner overtime band bounds a night bind and an active order', async () => {
    const run = await createRun({ seed: 'enh-cap-owner-overtime' });
    const lit = withLighting(run.state);
    const machine = lit.machinery.machines[0]?.machineId ?? 'M-1';
    const state = withWellbeing(lit, 17);
    const queued = runScheduler(
      { ...state, workOrders: [queuedTill('WO-OT-QUEUE', state)] },
      9,
      nightClock(state),
      { crew: 1, machines: 10, trucks: 0, overheadReserveHours: 0 },
    );
    expect(queued.state.workOrders[0]?.status).toBe('queued');

    const active = boundTill('WO-OT-ACTIVE', state, machine, 'W-owner');
    const progressed = runScheduler(
      { ...state, workOrders: [active] },
      9,
      nightClock(state),
      { crew: 1, machines: 10, trucks: 0, overheadReserveHours: 0 },
    );
    expect(progressed.progressed).toHaveLength(0);
    expect(progressed.state.workOrders[0]?.status).toBe('active');
  });
});
