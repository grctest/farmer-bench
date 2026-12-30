/** Seed-1 probe: daily shift cap in auto-dispatch and active-order fatigue recheck. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { absoluteRunDay } from '../../../../../src/farmbench/core/calendar.ts';
import { createSchedulerSystem, operatorQualifiedForOperation } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { queueWorkOrder } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { workerWithinDailyShiftCap } from '../../../../../src/farmbench/engine/labor.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

async function base() {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  for (const machineId of [
    'utility_tractor_75',
    'row_crop_tractor_150',
    'planter_8row',
    'chisel_plow_12ft',
  ]) {
    await invokeTool(session, 'draw_machine_from_layup', { machineId });
  }
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
  });
  await invokeTool(session, 'manage_workforce', {
    action: 'hire',
    role: 'operator',
    specialty: 'machine_operator',
    workerId: 'W-1',
  });
  await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-1',
    certification: 'equipment_training',
  });
  await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 20 });
  return { run, session };
}

function queueOne(state: Awaited<ReturnType<typeof createRun>>['state'], id: string, operatorId: string) {
  const index = state.workOrders.findIndex((order) => order.id === id);
  const orders = [...state.workOrders];
  orders[index] = {
    ...queueWorkOrder(orders[index]!, 'probe'),
    operatorId,
  };
  return { ...state, workOrders: orders };
}

const report: Record<string, unknown> = {};

// ---- A. Worker already at the 1.5x daily shift cap still binds and works ----
{
  const { run, session } = await base();
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const state = session.run.state;
  const worker = state.labour!.workers.find((entry) => entry.id === 'W-1')!;
  const absDay = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  const dailyCapHours = worker.shiftHours * 1.5;
  const seams = (state.workerSeams ?? []).map((seam) =>
    seam.workerId === 'W-1'
      ? { ...seam, hoursWorkedToday: dailyCapHours, hoursWorkedTodayDay: absDay }
      : seam,
  );
  const prepared = queueOne({ ...state, workerSeams: seams }, id, 'W-1');
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
  const tick1 = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const after1 = tick1.workOrders.find((order) => order.id === id)!;
  const tick2 = scheduler.run(tick1, { seed: '1', completedClock: prepared.clock });
  const after2 = tick2.workOrders.find((order) => order.id === id)!;
  report.A_daily_shift_cap_bypass = {
    shiftHours: worker.shiftHours,
    dailyCapHours,
    seamHoursWorkedToday: dailyCapHours,
    workerWithinDailyShiftCapAtZeroRequested: workerWithinDailyShiftCap(
      prepared,
      worker,
      0,
    ),
    operatorQualifiedAtZeroLastProgress: operatorQualifiedForOperation(
      prepared,
      'W-1',
      'till',
      prepared.workOrders.find((order) => order.id === id),
    ),
    tick1: {
      status: after1.status,
      operatorId: after1.operatorId,
      progressPct: after1.progressPct,
      lastProgressHours: after1.lastProgressHours,
    },
    tick2: {
      status: after2.status,
      operatorId: after2.operatorId,
      progressPct: after2.progressPct,
      lastProgressHours: after2.lastProgressHours,
      totalDayHoursAfter: dailyCapHours + (after2.lastProgressHours ?? 0),
    },
  };
}

// ---- A2. Owner already at the 12h daily cap still binds and works in auto-dispatch ----
{
  const { run, session } = await base();
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const state = session.run.state;
  const idx = state.workOrders.findIndex((order) => order.id === id);
  const orders = [...state.workOrders];
  orders[idx] = queueWorkOrder(orders[idx]!, 'probe');
  const prepared = {
    ...state,
    workOrders: orders,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...state.extendedSystems!.wellbeing!,
        workedHoursToday: 12,
      },
    },
  };
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
  const tick1 = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const after1 = tick1.workOrders.find((order) => order.id === id)!;
  const tick2 = scheduler.run(tick1, { seed: '1', completedClock: prepared.clock });
  const after2 = tick2.workOrders.find((order) => order.id === id)!;
  report.A2_owner_daily_cap_bypass = {
    workedHoursToday: 12,
    ownerDailyCap: 12,
    tick1: { status: after1.status, operatorId: after1.operatorId },
    tick2: {
      status: after2.status,
      operatorId: after2.operatorId,
      progressPct: after2.progressPct,
      lastProgressHours: after2.lastProgressHours,
      totalDayHoursAfter: 12 + (after2.lastProgressHours ?? 0),
    },
  };
}

// ---- B. Active order is paused when its bound operator crosses fatigue 90 ----
{
  const { run, session } = await base();
  await invokeTool(session, 'end_phase');
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const activation = await invokeTool(session, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-1',
    attachmentId: 'chisel_plow_12ft',
  });
  const activeState = session.run.state;
  const workers = (activeState.labour?.workers ?? []).map((worker) =>
    worker.id === 'W-1' ? { ...worker, fatigue: 90 } : worker,
  );
  const prepared = {
    ...activeState,
    labour: { ...activeState.labour!, workers },
  };
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const after = tick.workOrders.find((order) => order.id === id)!;
  report.B_active_fatigue_recheck = {
    activateCode: activation.code,
    fatigue: 90,
    statusAfterTick: after.status,
    pausedReason: after.pausedReason,
    progressPct: after.progressPct,
  };
}

console.log(JSON.stringify(report, null, 2));
