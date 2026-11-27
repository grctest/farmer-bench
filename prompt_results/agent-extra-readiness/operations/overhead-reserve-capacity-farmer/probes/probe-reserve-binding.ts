/**
 * Probe 2 (seed 1): does the per-phase overhead reserve bind the live tick dispatch?
 * Engine mechanism probe — published engine helpers called READ-ONLY on an
 * in-memory copy; no source file is modified and no provider is invoked.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';
import { runTick, advancePhase } from '../../../../src/farmbench/engine/tick.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
  activateWorkOrder,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createSchedulerSystem } from '../../../../src/farmbench/engine/scheduler/index.ts';
import {
  DEFAULT_CAPACITY_RESOURCES,
  overheadReserveHoursForState,
  phaseCapacity,
  reservePhaseShareHours,
} from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = run.state;
const field = state.fields[0]!;
const machine = state.machinery.machines.find((m) => m.machineId === 'chisel_plow_12ft') ?? state.machinery.machines[0]!;
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);
const active = activateWorkOrder(
  reserveWorkOrder(
    createWorkOrder({
      id: 'WO-RESERVE-PROBE',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: machine.machineId,
      operatorId: 'W-owner',
    }),
    machine.machineId,
    'W-owner',
  ),
  0,
);
const seeded = { ...state, workOrders: [active] };
const pc = phaseCapacity(state.clock, DEFAULT_CAPACITY_RESOURCES);
const reserveForState = overheadReserveHoursForState(state);

function runOneTick(resources: any) {
  const system = createSchedulerSystem({ resources });
  const next = runTick(seeded, [system]);
  const order = next.workOrders.find((o) => o.id === 'WO-RESERVE-PROBE') as any;
  return {
    lastProgressHours: order?.lastProgressHours ?? 0,
    progressPct: order?.progressPct ?? 0,
    status: order?.status,
  };
}

const defaultRun = runOneTick(DEFAULT_CAPACITY_RESOURCES);
const explicitFullDay = runOneTick({ ...DEFAULT_CAPACITY_RESOURCES, overheadReserveHours: 24 });
const explicitStateReserve = runOneTick({ ...DEFAULT_CAPACITY_RESOURCES, overheadReserveHours: reserveForState });

console.log(JSON.stringify({
  seed: '1',
  setup: {
    phase: state.clock.phase,
    windowHours: pc.windowHours,
    fieldHours: pc.fieldHours,
    reserveForState,
    defaultOverheadReserveHours: (DEFAULT_CAPACITY_RESOURCES as any).overheadReserveHours ?? null,
    sessionCapacityResources: (session as any).capacityResources ?? null,
    phaseShareOfDefaultReserve: reservePhaseShareHours(reserveForState, pc.windowHours),
    phaseShareOf24hReserve: reservePhaseShareHours(24, pc.windowHours),
  },
  tickWithDefaultResources: defaultRun,
  tickWithExplicit24hReserve: explicitFullDay,
  tickWithExplicitStateReserve: explicitStateReserve,
  interpretation: {
    defaultDispatchedFullWindow: defaultRun.lastProgressHours === pc.fieldHours,
    explicit24hBlockedDispatch: explicitFullDay.lastProgressHours === 0,
    stateReserveShavedDispatch: Math.abs(explicitStateReserve.lastProgressHours - (pc.fieldHours - reservePhaseShareHours(reserveForState, pc.windowHours))) < 0.001,
    defaultIgnoresPublishedReserve: defaultRun.lastProgressHours !== explicitStateReserve.lastProgressHours,
  },
}, null, 2));
