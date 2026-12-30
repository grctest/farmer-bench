/**
 * Seed-1 probe: overload queueing and the reported-vs-bound operator seam.
 *
 * Part A drives the public tool surface: configure a till implement, create
 * three till orders, activate the first, and read `get_action_capacity` again.
 * Part B drives `runScheduler` with more queued orders than operator slots to
 * confirm the scheduler queues instead of over-binding.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { capacityResourcesForState, capacityTruthView } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { runScheduler } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;
const catalog = session.run.catalog;

const configured = await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});

const createdIds: string[] = [];
for (let index = 0; index < 3; index += 1) {
  const created = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    acres: 10,
  });
  createdIds.push(String((created.data as Record<string, unknown>)['id']));
}

const activationResults: Record<string, unknown>[] = [];
for (const id of createdIds) {
  const activated = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });
  activationResults.push({
    id,
    ok: activated.ok,
    code: activated.code,
    status: (activated.data as Record<string, unknown>)['status'],
    queuedReason: (activated.data as Record<string, unknown>)['queuedReason'],
  });
}

const afterBind = await invokeTool(session, 'get_action_capacity', {});
const reportedAfterBind = afterBind.data as Record<string, unknown>;
const truthAfterBind = capacityTruthView(session.run.state, catalog.equipment);

const partA = {
  configured: configured.ok,
  activationResults,
  orders: session.run.state.workOrders.map((order) => ({
    id: order.id,
    status: order.status,
    machineId: order.machineId,
    operatorId: order.operatorId,
  })),
  get_action_capacity_after_bind: {
    schedulableCrew: reportedAfterBind['schedulableCrew'],
    boundMachines: reportedAfterBind['boundMachines'],
    schedulableMachines: reportedAfterBind['schedulableMachines'],
    trucks: reportedAfterBind['trucks'],
    active: reportedAfterBind['active'],
    queued: reportedAfterBind['queued'],
  },
  truthView_after_bind: truthAfterBind,
};

// Part B: engine-level overload with a clean single-crew fixture.
const base = await createRun({ seed: '1' });
const cleanState = base.state;
const plainResources = capacityResourcesForState(cleanState);
const plan = planOperation(
  { acres: 10, widthM: 30, lengthM: 150 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);
const queuedOrders = [0, 1, 2, 3].map((index) => ({
  ...createWorkOrder({
    id: `WO-OVERLOAD-${index}`,
    operation: 'till',
    fieldId: cleanState.fields[0]?.id ?? 'F-001',
    acres: 5,
    plan,
    createdTick: 0,
  }),
  status: 'queued' as const,
}));
const overloaded = runScheduler(
  { ...cleanState, workOrders: queuedOrders },
  5,
  cleanState.clock,
  plainResources,
);

const partB = {
  resources: { crew: plainResources.crew, machines: plainResources.machines },
  ordersSubmitted: queuedOrders.length,
  activeAfterDispatch: overloaded.state.workOrders.filter((order) => order.status === 'active').length,
  queuedAfterDispatch: overloaded.state.workOrders.filter((order) => order.status === 'queued').length,
  activeIds: overloaded.state.workOrders
    .filter((order) => order.status === 'active')
    .map((order) => order.id),
  capacityShortfallNotices: overloaded.state.notices
    .filter((notice) => notice.code === 'CAPACITY_SHORTFALL')
    .map((notice) => notice.message),
};

console.log(JSON.stringify({ partA, partB }, null, 1));
