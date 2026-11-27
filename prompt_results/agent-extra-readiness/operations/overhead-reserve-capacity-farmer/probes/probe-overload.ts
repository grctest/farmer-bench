/**
 * Probe 4 (seed 1): overload queueing, truck-slot bound, and booking-gate reserve.
 * Tool surface where practical; published engine helpers READ-ONLY otherwise.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  boundOperatorIds,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runScheduler } from '../../../../src/farmbench/engine/scheduler/index.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
  schedulableCrewSlots,
  resolveOverheadReserveHours,
} from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
await invokeTool(session, 'hire_worker', { role: 'field' });
await invokeTool(session, 'hire_worker', { role: 'field' });
const state = st();
const resources = capacityResourcesForState(state);
const pc = phaseCapacity(state.clock, resources);
const reserve = resolveOverheadReserveHours(state, resources);
const field = state.fields[0]!;
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);

// A. Overload: 5 queued till orders, crew=3 -> at most 3 should bind.
const makeTill = (id: string) =>
  queueWorkOrder(
    createWorkOrder({ id, operation: 'till', fieldId: field.id, acres: field.acres, plan, createdTick: 0 }),
    'phase_capacity',
  );
const overload = runScheduler(
  { ...state, workOrders: Array.from({ length: 5 }, (_, i) => makeTill(`WO-OVL-${i + 1}`)) },
  pc.fieldHours,
  state.clock,
  resources,
);
const ovlActive = overload.state.workOrders.filter((o) => o.status === 'active');
out.overload = {
  effectiveCrew: resources.crew,
  reportedSchedulableCrew: schedulableCrewSlots(resources.crew, reserve),
  queuedIn: 5,
  activeOut: ovlActive.length,
  boundOperators: boundOperatorIds(ovlActive as any).length,
  queuedOut: overload.state.workOrders.filter((o) => o.status === 'queued').length,
  queuesRatherThanOverBinds: overload.state.workOrders.filter((o) => o.status === 'queued').length === 2,
};

// B. Truck slots: 2 queued hauls, trucks=1 -> at most 1 binds; trucks never scale with fleet.
const makeHaul = (id: string) =>
  queueWorkOrder(
    createWorkOrder({ id, operation: 'haul', fieldId: field.id, acres: 10, plan, createdTick: 0 }),
    'test',
  );
const haulRun = runScheduler(
  { ...state, workOrders: [makeHaul('WO-HAUL-A'), makeHaul('WO-HAUL-B')] },
  pc.fieldHours,
  state.clock,
  resources,
);
const cap2 = await invokeTool(session, 'get_action_capacity', {});
out.trucks = {
  reportedTrucks: cap2.ok ? (cap2.data as any).trucks : null,
  resourcesTrucks: resources.trucks,
  defaultTrucks: 1,
  machinesInFleet: state.machinery.machines.length,
  haulActive: haulRun.state.workOrders.filter((o) => o.status === 'active').length,
  haulQueued: haulRun.state.workOrders.filter((o) => o.status === 'queued').length,
  truckCapEnforcesOne: haulRun.state.workOrders.filter((o) => o.status === 'active').length === 1,
  trucksDerivedFromFleet: resources.trucks !== 1,
};

// C. Booking gate through the tool surface: 3 proposed orders, 3 distinct operators.
const machineIds = state.machinery.machines
  .filter((m) => m.condition > 0 && !m.outOfService)
  .map((m) => m.machineId)
  .slice(0, 3);
const operators = ['W-owner', ...(state.labour?.workers ?? []).filter((w) => w.employed).map((w) => w.id)];
const startResults = [] as any[];
const activateResults = [] as any[];
for (let i = 0; i < 3; i += 1) {
  const s = await invokeTool(session, 'start_work_order', { operation: 'till', field_id: field.id, acres: 10 });
  startResults.push({ ok: s.ok, code: s.code, id: s.ok ? (s.data as any)?.id : undefined });
  const id = s.ok ? (s.data as any)?.id ?? (s.data as any)?.workOrderId : undefined;
  if (id) {
    const a = await invokeTool(session, 'activate_work_order', { id, machine_id: machineIds[i], operator: operators[i] });
    const wo = st().workOrders.find((o) => o.id === id) as any;
    activateResults.push({ ok: a.ok, code: a.code, status: wo?.status, queuedReason: wo?.pausedReason, operator: operators[i] });
  }
}
out.bookingGate = {
  reserve,
  schedulableCrew: schedulableCrewSlots(resources.crew, reserve),
  startResults,
  activateResults,
  activeCount: st().workOrders.filter((o) => o.status === 'active').length,
  queuedCount: st().workOrders.filter((o) => o.status === 'queued').length,
};

console.log(JSON.stringify(out, null, 2));
