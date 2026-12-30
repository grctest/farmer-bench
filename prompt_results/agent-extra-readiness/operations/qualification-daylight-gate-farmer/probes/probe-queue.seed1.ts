/** Seed-1 probe: queue selection advances to the next eligible order and never skips a qualified one. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { createSchedulerSystem, operatorQualifiedForOperation } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  selectNextQueuedOrder,
  sortWorkOrders,
  type WorkOrderState,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  DEFAULT_CAPACITY_RESOURCES,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

function order(
  state: Awaited<ReturnType<typeof createRun>>['state'],
  id: string,
  operation: WorkOrderState['operation'],
  fieldId: string,
  priority: number,
  createdTick: number,
): WorkOrderState {
  const field = state.fields.find((candidate) => candidate.id === fieldId)!;
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  return queueWorkOrder(
    createWorkOrder({
      id,
      operation,
      fieldId,
      acres: field.acres,
      plan,
      priority,
      createdTick,
      machineId: null,
      operatorId: null,
    }),
    'probe',
  );
}

const report: Record<string, unknown> = {};

// ---- A. selectNextQueuedOrder pure behavior ----
{
  const run = await createRun({ seed: '1' });
  const state = run.state;
  const field = state.fields[0]!;
  const low = order(state, 'WO-LOW', 'till', field.id, 0, 10);
  const high = order(state, 'WO-HIGH', 'till', field.id, 5, 10);
  const older = order(state, 'WO-OLD', 'till', field.id, 0, 0);
  report.A_select_next_queued_order = {
    priorityWinner: sortWorkOrders([low, high])[0]?.id,
    selectedByPriority: selectNextQueuedOrder([low, high], 10)?.id,
    selectedAfterStarvationWait: selectNextQueuedOrder([low, high, older], 60)?.id,
    selectedWhenEmpty: selectNextQueuedOrder([], 10),
  };
}

// ---- B. Dispatch skips an ineligible head but binds the next eligible order ----
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  for (const machineId of [
    'utility_tractor_75',
    'row_crop_tractor_150',
    'sprayer_pull_60ft',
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
    workerId: 'W-TILL',
  });
  await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-TILL',
    certification: 'equipment_training',
  });
  await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 20 });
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
  const state = session.run.state;
  const fieldA = state.fields[0]!;
  const fieldB = state.fields[0]!;
  // WO-SPRAY is higher priority (5) but nobody is qualified to spray:
  // owner is fatigued, W-TILL has no spray cert/specialty.
  const sprayOrder = order(state, 'WO-SPRAY', 'spray', fieldA.id, 5, 0);
  // WO-TILL is lower priority (0) and W-TILL is qualified for till.
  const tillOrder = order(state, 'WO-TILL', 'till', fieldB.id, 0, 0);
  const prepared = { ...state, workOrders: [sprayOrder, tillOrder] };
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const afterSpray = tick.workOrders.find((entry) => entry.id === 'WO-SPRAY')!;
  const afterTill = tick.workOrders.find((entry) => entry.id === 'WO-TILL')!;
  report.B_dispatch_skips_ineligible_head = {
    qualifiedChecks: {
      owner_spray: operatorQualifiedForOperation(prepared, 'W-owner', 'spray', sprayOrder),
      tiller_spray: operatorQualifiedForOperation(prepared, 'W-TILL', 'spray', sprayOrder),
      owner_till: operatorQualifiedForOperation(prepared, 'W-owner', 'till', tillOrder),
      tiller_till: operatorQualifiedForOperation(prepared, 'W-TILL', 'till', tillOrder),
    },
    sprayAfterTick: {
      status: afterSpray.status,
      operatorId: afterSpray.operatorId,
      progressPct: afterSpray.progressPct,
    },
    tillAfterTick: {
      status: afterTill.status,
      operatorId: afterTill.operatorId,
      progressPct: afterTill.progressPct,
    },
  };
}

// ---- C. Two eligible orders: the higher-priority head binds, not a lower one ----
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  for (const machineId of [
    'row_crop_tractor_150',
    'field_cultivator_15ft',
  ]) {
    await invokeTool(session, 'draw_machine_from_layup', { machineId });
  }
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'field_cultivator_15ft',
  });
  const state = session.run.state;
  const fieldA = state.fields[0]!;
  const fieldB = state.fields[0]!;
  const head = order(state, 'WO-HEAD', 'till', fieldA.id, 5, 0);
  const tail = order(state, 'WO-TAIL', 'till', fieldB.id, 0, 0);
  const prepared = { ...state, workOrders: [tail, head] };
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
    crops: run.catalog.crops,
    equipment: run.catalog.equipment,
  });
  const tick = scheduler.run(prepared, { seed: '1', completedClock: prepared.clock });
  const afterHead = tick.workOrders.find((entry) => entry.id === 'WO-HEAD')!;
  const afterTail = tick.workOrders.find((entry) => entry.id === 'WO-TAIL')!;
  report.C_no_eligible_order_skipped = {
    head: { status: afterHead.status, operatorId: afterHead.operatorId },
    tail: { status: afterTail.status, operatorId: afterTail.operatorId },
  };
}

console.log(JSON.stringify(report, null, 2));
