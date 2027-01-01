/** Seed-1 dispatcher probe: legal transitions, terminal immutability, clean refusals. */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolEnvelope,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const report: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);

function stateHash(): string {
  return snapshot(session.run).stateHash;
}

function digest(result: ToolEnvelope, beforeHash: string): Record<string, unknown> {
  const data =
    result.data !== null && typeof result.data === 'object'
      ? (result.data as Record<string, unknown>)
      : {};
  return {
    ok: result.ok,
    code: result.code,
    harness: data['harness'] === true,
    stateBefore: beforeHash,
    stateAfter: snapshot(session.run).stateHash,
    stateUnchanged: beforeHash === snapshot(session.run).stateHash,
    message: typeof data['message'] === 'string' ? data['message'] : undefined,
  };
}

async function attempt(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const beforeHash = stateHash();
  const result = await invokeTool(session, name, args);
  return digest(result, beforeHash);
}

async function orderById(id: string): Promise<Record<string, unknown> | undefined> {
  const result = await invokeTool(session, 'get_work_orders');
  return (result.data as Record<string, unknown>[]).find((order) => order['id'] === id);
}

const start = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 8,
  attachmentId: 'chisel_plow_12ft',
});
const wo = (start.data as { id: string }).id;
report.start = { code: start.code, id: wo, status: (start.data as any).status };

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, unknown>;
const obsOrders = obsData['workOrders'] as Record<string, unknown>[];
report.orientation = {
  observationCode: obs.code,
  observedOrderKeys: Object.keys(obsOrders[0] ?? {}).sort(),
  exposesStatus: 'status' in (obsOrders[0] ?? {}),
  exposesOperation: 'operation' in (obsOrders[0] ?? {}),
  exposesAvailableOperations:
    'availableOperations' in (obsOrders[0] ?? {}) ||
    'availableTransitions' in (obsOrders[0] ?? {}) ||
    'allowedTransitions' in (obsOrders[0] ?? {}),
  alerts: (obsData['alerts'] as Record<string, unknown>[])
    .filter((entry) => entry['kind'] === 'work_order')
    .map((entry) => ({
      id: entry['id'],
      status: entry['status'],
      enablingTool: entry['enablingTool'],
    })),
};

report.proposed = {
  resume: await attempt('resume_work_order', {
    workOrderId: wo,
    operatorId: 'W-owner',
  }),
  pause: await attempt('pause_work_order', { workOrderId: wo }),
};

const activate = await invokeTool(session, 'activate_work_order', {
  workOrderId: wo,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  attachmentId: 'chisel_plow_12ft',
});
report.activate = { code: activate.code, status: (activate.data as any).status };

report.active = {
  pause: await (async () => {
    const result = await invokeTool(session, 'pause_work_order', {
      workOrderId: wo,
      reason: 'probe pause',
    });
    return { code: result.code, status: (result.data as any).status };
  })(),
};
report.resume = await (async () => {
  const result = await invokeTool(session, 'resume_work_order', {
    workOrderId: wo,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });
  return { code: result.code, status: (result.data as any)?.order?.status };
})();

const end = await invokeTool(session, 'end_phase');
const afterEnd = await orderById(wo);
report.completion = {
  endPhaseCode: end.code,
  status: afterEnd?.['status'],
  progressPct: afterEnd?.['progressPct'],
  machineId: afterEnd?.['machineId'],
  operatorId: afterEnd?.['operatorId'],
};

report.terminalRebinding = {
  resume_work_order: await attempt('resume_work_order', {
    workOrderId: wo,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  }),
  activate_work_order_same_machine: await attempt('activate_work_order', {
    workOrderId: wo,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  }),
  activate_work_order_other_machine: await attempt('activate_work_order', {
    workOrderId: wo,
    machineId: 'utility_tractor_75',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  }),
  pause_work_order: await attempt('pause_work_order', { workOrderId: wo }),
  cancel_work_order: await attempt('cancel_work_order', { workOrderId: wo }),
};

const afterTerminal = await orderById(wo);
report.terminalStateAfterAttempts = {
  status: afterTerminal?.['status'],
  progressPct: afterTerminal?.['progressPct'],
  machineId: afterTerminal?.['machineId'],
  operatorId: afterTerminal?.['operatorId'],
  zoneId: afterTerminal?.['zoneId'],
};

report.terminalAdvisoryMutations = {
  reorder_work_order: await (async () => {
    const result = await attempt('reorder_work_order', {
      workOrderId: wo,
      priority: 9,
    });
    const order = await orderById(wo);
    return { ...result, priority: order?.['priority'] };
  })(),
  set_resume_conditions: await (async () => {
    const result = await attempt('set_resume_conditions', {
      workOrderId: wo,
      conditions: { min_soil_temp: 12 },
    });
    const order = await orderById(wo);
    return { ...result, resumeConditions: order?.['resumeConditions'] };
  })(),
};

const postCompletionObservation = (
  await invokeTool(session, 'get_observation')
).data as Record<string, unknown>;
report.completedVisibleInObservation = (
  postCompletionObservation['workOrders'] as Record<string, unknown>[]
).some((order) => order['id'] === wo);
report.recentlyCompletedVisibleInObservation = (
  (postCompletionObservation['recentlyCompletedWorkOrders'] as
    | Record<string, unknown>[]
    | undefined) ?? []
).some((order) => order['id'] === wo);

const second = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 8,
  attachmentId: 'chisel_plow_12ft',
});
const cancelledId = (second.data as { id: string }).id;
const cancel = await invokeTool(session, 'cancel_work_order', {
  workOrderId: cancelledId,
});
report.cancelled = {
  cancelCode: cancel.code,
  activate: await attempt('activate_work_order', {
    workOrderId: cancelledId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  }),
  cancelAgain: await attempt('cancel_work_order', {
    workOrderId: cancelledId,
  }),
  statusAfter: (await orderById(cancelledId))?.['status'],
};

report.invalidOperation = await attempt('start_work_order', {
  operation: 'plow',
  fieldId: 'F-001',
  acres: 8,
});

report.harnessErrorsRecorded = (
  session as unknown as { harnessErrors?: unknown[] }
).harnessErrors?.length;
report.finalStateHash = stateHash();

console.log(JSON.stringify(report, null, 2));
