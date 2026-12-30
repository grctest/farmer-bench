/** Seed-1 probe: qualification, fatigue and daylight gates at activation and dispatch. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { advancePhase, clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { createSchedulerSystem, operatorQualifiedForOperation } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { queueWorkOrder } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  DEFAULT_CAPACITY_RESOURCES,
  capacityResourcesForState,
  phaseCapacity,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

const MACHINES = [
  'utility_tractor_75',
  'row_crop_tractor_150',
  'planter_8row',
  'chisel_plow_12ft',
];

async function baseSession() {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  for (const machineId of MACHINES) {
    await invokeTool(session, 'draw_machine_from_layup', { machineId });
  }
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
  });
  await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 20 });
  return { run, session };
}

function schedulerWith(run: Awaited<ReturnType<typeof createRun>>, session: ReturnType<typeof createSession>) {
  return createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
}

function queuedOrderWith(state: ReturnType<typeof createSession>['run']['state'], id: string, operatorId: string | null) {
  const index = state.workOrders.findIndex((order) => order.id === id);
  const orders = [...state.workOrders];
  const order = orders[index]!;
  orders[index] = {
    ...queueWorkOrder(order, 'probe'),
    operatorId,
  };
  return { ...state, workOrders: orders };
}

const report: Record<string, unknown> = {};

// ---- A. Unqualified worker (specialty, no equipment_training cert) ----
{
  const { run, session } = await baseSession();
  await invokeTool(session, 'manage_workforce', {
    action: 'hire',
    role: 'operator',
    specialty: 'machine_operator',
    workerId: 'W-UNQUAL',
  });
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const before = session.run.state;
  const activation = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-UNQUAL',
    attachmentId: 'chisel_plow_12ft',
  });
  const afterActivation = session.run.state.workOrders.find((order) => order.id === id)!;
  const prepared = queuedOrderWith(session.run.state, id, 'W-UNQUAL');
  const scheduler = schedulerWith(run, session);
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const afterTick = tick.workOrders.find((order) => order.id === id)!;
  report.A_unqualified_worker = {
    operatorQualified: operatorQualifiedForOperation(before, 'W-UNQUAL', 'till', before.workOrders.find((o) => o.id === id)),
    activateCode: activation.code,
    activateDetails: activation.data,
    statusAfterActivationAttempt: afterActivation.status,
    statusAfterDispatchTick: afterTick.status,
    operatorAfterTick: afterTick.operatorId,
    progressAfterTick: afterTick.progressPct,
  };
}

// ---- B. Fatigued worker (fatigue 90) ----
{
  const { run, session } = await baseSession();
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'manage_workforce', {
    action: 'hire',
    role: 'operator',
    specialty: 'machine_operator',
    workerId: 'W-FAT',
  });
  await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-FAT',
    certification: 'equipment_training',
  });
  const workers = (session.run.state.labour?.workers ?? []).map((worker) =>
    worker.id === 'W-FAT' ? { ...worker, fatigue: 90 } : worker,
  );
  session.run = {
    ...session.run,
    state: { ...session.run.state, labour: { ...session.run.state.labour!, workers } },
  };
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const before = session.run.state;
  const activation = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-FAT',
    attachmentId: 'chisel_plow_12ft',
  });
  const afterActivation = session.run.state.workOrders.find((order) => order.id === id)!;
  const prepared = queuedOrderWith(session.run.state, id, 'W-FAT');
  const scheduler = schedulerWith(run, session);
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const afterTick = tick.workOrders.find((order) => order.id === id)!;
  report.B_fatigued_worker = {
    fatigue: 90,
    operatorQualified: operatorQualifiedForOperation(before, 'W-FAT', 'till', before.workOrders.find((o) => o.id === id)),
    activateCode: activation.code,
    activateDetails: activation.data,
    statusAfterActivationAttempt: afterActivation.status,
    statusAfterDispatchTick: afterTick.status,
    operatorAfterTick: afterTick.operatorId,
    progressAfterTick: afterTick.progressPct,
  };
}

// ---- C. Fatigued owner (fatigue 90) ----
{
  const { run, session } = await baseSession();
  const wellbeing = session.run.state.extendedSystems?.wellbeing;
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      extendedSystems: {
        ...session.run.state.extendedSystems,
        wellbeing: { ...wellbeing!, fatigue: 90 },
      },
    },
  };
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const before = session.run.state;
  const activation = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  });
  const afterActivation = session.run.state.workOrders.find((order) => order.id === id)!;
  const prepared = queuedOrderWith(session.run.state, id, 'W-owner');
  const scheduler = schedulerWith(run, session);
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const afterTick = tick.workOrders.find((order) => order.id === id)!;
  report.C_fatigued_owner = {
    fatigue: 90,
    operatorQualified: operatorQualifiedForOperation(before, 'W-owner', 'till', before.workOrders.find((o) => o.id === id)),
    activateCode: activation.code,
    activateDetails: activation.data,
    statusAfterActivationAttempt: afterActivation.status,
    statusAfterDispatchTick: afterTick.status,
    operatorAfterTick: afterTick.operatorId,
    progressAfterTick: afterTick.progressPct,
  };
}

// ---- D. Daylight gate at activation versus dispatch ----
{
  const { run, session } = await baseSession();
  const evening = clockAtTick((300 - 1) * 4 + 2); // day 300, evening: fieldHours = 0
  session.run = { ...session.run, state: { ...session.run.state, clock: evening } };
  const cap = phaseCapacity(evening, capacityResourcesForState(session.run.state, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment));
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const activation = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  });
  const afterActivation = session.run.state.workOrders.find((order) => order.id === id)!;
  const scheduler = schedulerWith(run, session);
  const tick1 = scheduler.run(session.run.state, { seed: '1', completedClock: evening });
  const afterEvening = tick1.workOrders.find((order) => order.id === id)!;
  const nightClock = advancePhase(evening);
  const tick2 = scheduler.run(tick1, { seed: '1', completedClock: nightClock });
  const afterNight = tick2.workOrders.find((order) => order.id === id)!;
  const morningClock = advancePhase(nightClock);
  const tick3 = scheduler.run(tick2, { seed: '1', completedClock: morningClock });
  const afterMorning = tick3.workOrders.find((order) => order.id === id)!;
  report.D_daylight_activation_gap = {
    clockDay300Evening: evening,
    phaseCapacity: {
      fieldHours: cap.fieldHours,
      daylightHours: cap.daylightHours,
    },
    activateCode: activation.code,
    statusAfterActivation: afterActivation.status,
    operatorAfterActivation: afterActivation.operatorId,
    eveningTick: {
      fieldHours: phaseCapacity(evening, capacityResourcesForState(session.run.state, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment)).fieldHours,
      status: afterEvening.status,
      progressPct: afterEvening.progressPct,
    },
    nightTick: {
      clock: nightClock,
      fieldHours: phaseCapacity(nightClock, capacityResourcesForState(tick1, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment)).fieldHours,
      status: afterNight.status,
      progressPct: afterNight.progressPct,
    },
    morningTick: {
      clock: morningClock,
      fieldHours: phaseCapacity(morningClock, capacityResourcesForState(tick2, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment)).fieldHours,
      status: afterMorning.status,
      progressPct: afterMorning.progressPct,
    },
  };
}

// ---- E. Queued order at night with no lighting ----
{
  const { run, session } = await baseSession();
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const night = clockAtTick((200 - 1) * 4 + 3);
  session.run = { ...session.run, state: { ...session.run.state, clock: night } };
  const prepared = queuedOrderWith(session.run.state, id, null);
  const scheduler = schedulerWith(run, session);
  const tick = scheduler.run(prepared, { seed: '1', completedClock: night });
  const after = tick.workOrders.find((order) => order.id === id)!;
  report.E_night_dispatch_no_lights = {
    clock: night,
    fieldHours: phaseCapacity(night, capacityResourcesForState(prepared, DEFAULT_CAPACITY_RESOURCES, run.catalog.equipment)).fieldHours,
    statusAfterTick: after.status,
    operatorAfterTick: after.operatorId,
    progressAfterTick: after.progressPct,
  };
}

console.log(JSON.stringify(report, null, 2));
