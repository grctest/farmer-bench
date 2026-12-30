/** Seed-1 probe: status/operation vocabularies, acknowledgement error types, guard seam. */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  WORK_ORDER_OPERATIONS,
  WORK_ORDER_STATUSES,
  activateWorkOrder,
  advanceWorkOrder,
  cancelWorkOrder,
  failWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { classifyToolError } from '../../../../../src/farmbench/tools/tool-codes.ts';

const report: Record<string, unknown> = {};
report.statusVocabulary = [...WORK_ORDER_STATUSES];
report.operationVocabulary = [...WORK_ORDER_OPERATIONS];

const plan = planOperation(
  { acres: 8, widthM: 100, lengthM: 100 },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
);

function errorClass(error: unknown): Record<string, unknown> {
  const classified = classifyToolError(error);
  return {
    thrown: error instanceof Error ? error.constructor.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
    code: classified.code,
    harness: classified.harness,
  };
}

const proposed = createWorkOrder({
  id: 'WO-PROPOSED',
  operation: 'till',
  fieldId: 'F-001',
  acres: 8,
  plan,
  createdTick: 0,
});
const complete = completeWorkOrder({
  ...proposed,
  progressPct: 100,
  status: 'active',
});

report.engineGuardSeam = {
  completeWorkOrder_below_100: errorClass(
    (() => {
      try {
        return completeWorkOrder({ ...proposed, progressPct: 50 });
      } catch (error) {
        return error;
      }
    })(),
  ),
  resumeWorkOrder_on_complete: errorClass(
    (() => {
      try {
        return resumeWorkOrder(complete, 'W-owner', 1);
      } catch (error) {
        return error;
      }
    })(),
  ),
  advanceWorkOrder_on_complete: errorClass(
    (() => {
      try {
        return advanceWorkOrder(complete, 1, 1);
      } catch (error) {
        return error;
      }
    })(),
  ),
  authorize_on_complete: errorClass(
    (() => {
      try {
        return activateWorkOrder(complete, 1);
      } catch (error) {
        return error;
      }
    })(),
  ),
  reserveWorkOrder_on_complete: errorClass(
    (() => {
      try {
        return reserveWorkOrder(complete, 'M', 'W-owner');
      } catch (error) {
        return error;
      }
    })(),
  ),
  pauseWorkOrder_on_complete: errorClass(
    (() => {
      try {
        return pauseWorkOrder(complete, 'weather', 'probe', 1, 0);
      } catch (error) {
        return error;
      }
    })(),
  ),
  cancelWorkOrder_on_complete: errorClass(
    (() => {
      try {
        return cancelWorkOrder(complete, 'probe');
      } catch (error) {
        return error;
      }
    })(),
  ),
};

// Dispatcher vocabulary checks.
const run = await createRun({ seed: '1' });
const session = createSession(run);
const startInvalid = await invokeTool(session, 'start_work_order', {
  operation: 'plow',
  fieldId: 'F-001',
  acres: 8,
});
report.toolInvalidOperation = {
  code: startInvalid.code,
  data: startInvalid.data,
};

const started = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 8,
  attachmentId: 'chisel_plow_12ft',
});
const id = (started.data as { id: string }).id;
report.toolLegalPath = {
  startCode: started.code,
  status: (started.data as { status: string }).status,
  activateCode: (
    await invokeTool(session, 'activate_work_order', {
      workOrderId: id,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      attachmentId: 'chisel_plow_12ft',
    })
  ).code,
  endPhaseCode: (await invokeTool(session, 'end_phase')).code,
  finalStatus: (
    ((await invokeTool(session, 'get_work_orders')).data as Record<string, unknown>[]).find(
      (order) => order['id'] === id,
    )?.['status']
  ),
};

const allOrders = (await invokeTool(session, 'get_work_orders')).data as Record<
  string,
  unknown
>[];
report.runtimeStatusesObserved = [
  ...new Set(allOrders.map((order) => String(order['status']))),
];

// Every transition out of every status, probed through the exported helpers.
const statuses = [...WORK_ORDER_STATUSES];
const transitions: Record<string, Record<string, string>> = {};
for (const status of statuses) {
  const base = { ...proposed, id: `WO-${status}`, status } as Parameters<
    typeof reserveWorkOrder
  >[0];
  const outcomes: Record<string, string> = {};
  const attempt = (label: string, fn: () => unknown): void => {
    try {
      fn();
      outcomes[label] = 'accepted';
    } catch (error) {
      outcomes[label] = errorClass(error).code as string;
    }
  };
  const completeReady = { ...base, progressPct: 100 };
  attempt('reserve', () => reserveWorkOrder(base, 'M', 'W-owner'));
  attempt('queue', () => queueWorkOrder(base, 'probe'));
  attempt('activate', () => activateWorkOrder(base, 1));
  attempt('resume', () => resumeWorkOrder(base, 'W-owner', 1));
  attempt('advance', () => advanceWorkOrder(base, 1, 1));
  attempt('complete', () => completeWorkOrder(completeReady));
  attempt('cancel', () => cancelWorkOrder(base, 'probe'));
  attempt('fail', () => failWorkOrder(base, 'probe'));
  attempt('pause_weather', () => pauseWorkOrder(base, 'weather', 'probe', 1, 0));
  attempt('pause_operator', () => pauseWorkOrder(base, 'operator', 'probe', 1, 0));
  attempt('pause_zone', () => pauseWorkOrder(base, 'zone_blocked', 'probe', 1, 0));
  transitions[status] = outcomes;
}
report.transitionMatrix = transitions;

// Reserved / session-only operations are accepted by start_work_order but
// cannot be executed through the machine path.
const reservedOps: Record<string, unknown> = {};
for (const op of ['store_grain', 'draw_grain', 'milking', 'herd_work']) {
  const startedOp = await invokeTool(session, 'start_work_order', {
    operation: op,
    fieldId: 'F-001',
    acres: 8,
  });
  const opId = (startedOp.data as { id?: string }).id;
  let activateCode: string | undefined;
  if (opId !== undefined) {
    activateCode = (
      await invokeTool(session, 'activate_work_order', {
        workOrderId: opId,
        machineId: 'row_crop_tractor_150',
        operatorId: 'W-owner',
      })
    ).code;
    await invokeTool(session, 'cancel_work_order', { workOrderId: opId });
  }
  reservedOps[op] = {
    startCode: startedOp.code,
    status: (startedOp.data as { status?: string }).status,
    activateCode,
  };
}
report.reservedOperations = reservedOps;

report.finalStateHash = snapshot(session.run).stateHash;

console.log(JSON.stringify(report, null, 2));
