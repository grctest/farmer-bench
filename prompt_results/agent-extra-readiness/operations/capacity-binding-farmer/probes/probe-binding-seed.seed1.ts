/** Seed-1 dispatcher probe: queue path, activation gate, seed settlement and cancel seam. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

const SEED_PRODUCT = 'seed-barley';
const SEED_ORDER_QTY = 4000;
const SEED_USE_QTY = 3600;
const MACHINES_TO_UNLAY = [
  'utility_tractor_75',
  'row_crop_tractor_150',
  'planter_8row',
  'chisel_plow_12ft',
];

function seedLotQuantity(session: Session): number {
  return session.run.state.inventory
    .filter((lot) => lot.productId.startsWith(SEED_PRODUCT))
    .reduce((total, lot) => total + lot.quantity, 0);
}

function seedPostings(session: Session): string[] {
  return session.run.state.ledger.postings
    .map((posting) => posting.memo)
    .filter((memo) => memo.toLowerCase().includes('seed'));
}

async function freshFundedSession(): Promise<Session> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'order_input', {
    product: SEED_PRODUCT,
    quantity: SEED_ORDER_QTY,
  });
  for (let step = 0; step < 4; step += 1) {
    await invokeTool(session, 'end_phase');
  }
  await invokeTool(session, 'end_day');
  for (const machineId of MACHINES_TO_UNLAY) {
    await invokeTool(session, 'draw_machine_from_layup', { machineId });
  }
  return session;
}

const report: Record<string, unknown> = {};

// Scenario A: unconfigured auto-bind queues with free capacity; activate_work_order is a no-op.
{
  const session = await freshFundedSession();
  const before = seedLotQuantity(session);
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'barley',
    seedUnits: SEED_USE_QTY,
  });
  const orderId = (plant.data as Record<string, unknown>)['workOrderId'];
  const afterQueue = seedLotQuantity(session);
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: orderId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'planter_8row',
  });
  const explicit = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'barley',
    seedUnits: SEED_USE_QTY,
    machine_id: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'planter_8row',
  });
  report.scenarioA_unconfiguredQueue = {
    plantCode: plant.code,
    workOrderStatus: (plant.data as Record<string, unknown>)['workOrderStatus'],
    queuedReason: (plant.data as Record<string, unknown>)['queuedReason'],
    enablingTool: (plant.data as Record<string, unknown>)['enablingTool'],
    seedBefore: before,
    seedAfterQueue: afterQueue,
    seedUntouchedByQueue: before === afterQueue,
    activateQueued: {
      code: activate.code,
      data: activate.data,
    },
    explicitAttachmentFieldCall: {
      code: explicit.code,
      workOrderStatus: (explicit.data as Record<string, unknown>)['workOrderStatus'],
      enablingTool: (explicit.data as Record<string, unknown>)['enablingTool'],
      seedAfterCall: seedLotQuantity(session),
    },
  };
}

// Scenario B: configured implement binds immediately, spends seed once; cancel strands it.
{
  const session = await freshFundedSession();
  const configured = await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    cropId: 'barley',
  });
  const before = seedLotQuantity(session);
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'barley',
    seedUnits: SEED_USE_QTY,
  });
  const orderId = (plant.data as Record<string, unknown>)['workOrderId'];
  const afterBind = seedLotQuantity(session);
  const postingsAtBind = seedPostings(session);
  const orderAtBind = session.run.state.workOrders.find((o) => o.id === orderId);
  const cancel = await invokeTool(session, 'cancel_work_order', {
    workOrderId: orderId,
    reason: 'probe-cancel-before-field-effect',
  });
  const progressAtCancel = orderAtBind?.progressPct ?? null;
  report.scenarioB_boundCancelSeam = {
    configureCode: configured.code,
    plantCode: plant.code,
    workOrderStatus: (plant.data as Record<string, unknown>)['workOrderStatus'],
    seedBefore: before,
    seedAfterBind: afterBind,
    seedDrop: before - afterBind,
    seedSettled: (orderAtBind?.effectData as Record<string, unknown> | undefined)?.['seedSettled'],
    postingsAtBind,
    progressPctWhenCancelled: progressAtCancel,
    cancelCode: cancel.code,
    cancelStatus: (cancel.data as Record<string, unknown>)['status'],
    seedAfterCancel: seedLotQuantity(session),
    postingsAfterCancel: seedPostings(session),
    seedReversedOnCancel: seedLotQuantity(session) !== afterBind,
  };
}

// Scenario C: queued while operator is busy; scheduler promotion spends seed exactly once.
{
  const session = await freshFundedSession();
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'utility_tractor_75',
    attachmentId: 'planter_8row',
  });
  const till = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const tillId = (till.data as Record<string, unknown>)['id'];
  const activated = await invokeTool(session, 'activate_work_order', {
    workOrderId: tillId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  });
  const before = seedLotQuantity(session);
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'barley',
    seedUnits: SEED_USE_QTY,
  });
  const afterQueue = seedLotQuantity(session);
  await invokeTool(session, 'cancel_work_order', {
    workOrderId: tillId,
    reason: 'probe-free-operator',
  });
  await invokeTool(session, 'end_phase');
  const orderId = (plant.data as Record<string, unknown>)['workOrderId'];
  const afterTick = seedLotQuantity(session);
  const orderAfter = session.run.state.workOrders.find((o) => o.id === orderId);
  report.scenarioC_queuePromotion = {
    tillActivateCode: activated.code,
    plantCode: plant.code,
    workOrderStatusAtCreation: (plant.data as Record<string, unknown>)['workOrderStatus'],
    seedBeforeQueue: before,
    seedAfterQueue: afterQueue,
    seedUntouchedWhileQueued: before === afterQueue,
    afterTick: {
      status: orderAfter?.status,
      machineId: orderAfter?.machineId,
      operatorId: orderAfter?.operatorId,
      seedSettled: (orderAfter?.effectData as Record<string, unknown> | undefined)?.['seedSettled'],
      seedQuantity: afterTick,
      seedConsumedOnce: afterQueue - afterTick === SEED_USE_QTY,
      postings: seedPostings(session),
    },
  };
}

// Scenario D: explicit machine/operator/attachment on plant_field drops attachmentId.
{
  const session = await freshFundedSession();
  const before = seedLotQuantity(session);
  const explicit = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'barley',
    seedUnits: SEED_USE_QTY,
    machine_id: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'planter_8row',
  });
  const ordersAfter = session.run.state.workOrders.map((order) => ({
    id: order.id,
    status: order.status,
    machineId: order.machineId,
    operatorId: order.operatorId,
  }));
  report.scenarioD_explicitAttachmentDropped = {
    code: explicit.code,
    workOrderStatus: (explicit.data as Record<string, unknown>)['workOrderStatus'],
    enablingTool: (explicit.data as Record<string, unknown>)['enablingTool'],
    seedBefore: before,
    seedAfter: seedLotQuantity(session),
    ordersAfter,
  };
}

console.log(JSON.stringify(report, null, 2));
