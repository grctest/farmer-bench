/**
 * Seed-1 dispatcher probe for the sorting-rasterization lens.
 *
 * Part A — public tool surface orientation: what the agent can see about
 *          priorities, cellM, per-zone progress and coverage notes.
 * Part B — live dispatcher stage: activate zoned orders at cellM 1/5 and
 *          record the mask each advance produces and the cap notice.
 * Part C — engine-level live dispatch: priority dispatch order and live
 *          preemption with a single-machine capacity budget.
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import {
  runScheduler,
  createSchedulerSystem,
} from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  activateWorkOrder,
  WORK_ORDER_MASK_FALLBACK_NOTE,
  type WorkOrderState,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runTick } from '../../../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const report: Record<string, unknown> = {};

// ---------------------------------------------------------------------------
// Part A — orientation through the public tool surface.
// ---------------------------------------------------------------------------
const run = await createRun({ seed: '1' });
const session = createSession(run);

// A1: priority is not accepted by start_work_order (schema rejection).
const priorityAttempt = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  zoneId: 'Z-01',
  cellM: 1,
  priority: 9,
});
report.startWorkOrderPriorityArg = {
  code: priorityAttempt.code,
  data: priorityAttempt.data,
};

// A2: dueDay is accepted but not persisted on the created order.
const startB = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  zones: ['Z-01', 'Z-02'],
  cellM: 1,
  dueDay: 5,
});
const orderB = (startB.data as { id: string }).id;
report.startWorkOrderDueDayArg = {
  code: startB.code,
  dueDay: (startB.data as Record<string, unknown>)['dueDay'],
  status: (startB.data as Record<string, unknown>)['status'],
  cellM: (startB.data as { coverage?: { cellM?: number } }).coverage?.cellM,
  ignoredArgs: (startB.data as Record<string, unknown>)['ignoredArgs'],
};
await invokeTool(session, 'reorder_work_order', {
  workOrderId: orderB,
  priority: 9,
});

const obsBefore = await invokeTool(session, 'get_observation');
const obsOrders = ((obsBefore.data as Record<string, unknown>)['workOrders'] ??
  []) as Record<string, unknown>[];
const rawOrders = (await invokeTool(session, 'get_work_orders'))
  .data as Record<string, unknown>[];
const rawB = rawOrders.find((entry) => entry['id'] === orderB);
report.orientation = {
  observationWorkOrderKeys:
    obsOrders[0] === undefined ? null : Object.keys(obsOrders[0]).sort(),
  observationExposesPriority: obsOrders.some(
    (entry) => typeof entry['priority'] === 'number',
  ),
  observationExposesZoneProgress: obsOrders.some(
    (entry) => entry['zoneProgress'] !== undefined,
  ),
  observationExposesCellM: obsOrders.some(
    (entry) =>
      (entry['coverage'] as { cellM?: number } | undefined)?.cellM !== undefined,
  ),
  observationExposesCoverageNote: obsOrders.some(
    (entry) => entry['coverageNote'] !== undefined,
  ),
  rawWorkOrderCoverageKeys: Object.keys(
    (rawB?.['coverage'] as Record<string, unknown>) ?? {},
  ).sort(),
  rawExposesCellM:
    (rawB?.['coverage'] as { cellM?: number } | undefined)?.cellM === 1,
  rawExposesZoneProgress: rawB?.['zoneProgress'] !== undefined,
};

// ---------------------------------------------------------------------------
// Part B — live dispatcher: advance zoned orders and collect mask evidence.
// Each variant gets a fresh seed-1 session so phase locks cannot interfere.
// ---------------------------------------------------------------------------
async function runVariant(
  args: Record<string, unknown>,
  label: string,
): Promise<Record<string, unknown>> {
  const variantRun = await createRun({ seed: '1' });
  const variantSession = createSession(variantRun);
  const created = await invokeTool(variantSession, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    ...args,
  });
  const id = (created.data as { id: string }).id;
  const activation = await invokeTool(variantSession, 'activate_work_order', {
    workOrderId: id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'chisel_plow_12ft',
  });
  const end = await invokeTool(variantSession, 'end_phase');
  const raw = ((await invokeTool(variantSession, 'get_work_orders'))
    .data as Record<string, unknown>[]).find((entry) => entry['id'] === id);
  const obs = ((await invokeTool(variantSession, 'get_observation'))
    .data as Record<string, unknown>)['workOrders'] as
    | Record<string, unknown>[]
    | undefined;
  const obsOrder = (obs ?? []).find((entry) => entry['id'] === id);
  const notices = (await invokeTool(variantSession, 'get_notices'))
    .data as Record<string, unknown>[];
  const maskNotices = notices.filter((notice) =>
    String(notice['message'] ?? '').includes(WORK_ORDER_MASK_FALLBACK_NOTE),
  );
  return {
    label,
    createdStatus: (created.data as Record<string, unknown>)['status'],
    createCellM: (created.data as { coverage?: { cellM?: number } }).coverage
      ?.cellM,
    activationCode: activation.code,
    endCode: end.code,
    status: raw?.['status'],
    pausedReason: raw?.['pausedReason'],
    progressPct: raw?.['progressPct'],
    doneAcres: (raw?.['coverage'] as { doneAcres?: number } | undefined)
      ?.doneAcres,
    maskDetail: (raw?.['coverage'] as { maskDetail?: string } | undefined)
      ?.maskDetail,
    runCount: (raw?.['coverage'] as { doneRuns?: unknown[] } | undefined)
      ?.doneRuns?.length,
    zoneProgress: raw?.['zoneProgress'],
    observationCoverageNote: obsOrder?.['coverageNote'] ?? null,
    maskNoticeCount: maskNotices.length,
    lastMaskNotice: maskNotices.at(-1)?.['message'] ?? null,
  };
}

report.liveDispatch = {
  cellCapWholeField: await runVariant(
    { zones: ['Z-01', 'Z-02'], cellM: 1 },
    '40ac-cellM1-win',
  ),
  singleZoneFullMask: await runVariant(
    { zoneId: 'Z-01', cellM: 1 },
    '20ac-cellM1-full',
  ),
  coarseWholeField: await runVariant(
    { zones: ['Z-01', 'Z-02'], cellM: 5 },
    '40ac-cellM5-full',
  ),
};

// ---------------------------------------------------------------------------
// Part C — engine-level live dispatch: queue order and preemption.
// ---------------------------------------------------------------------------
const engineRun = await createRun({ seed: '1' });
const engineState = engineRun.state;
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);
const seededResource = { crew: 1, machines: 1, trucks: 0 };

function tillOrder(
  id: string,
  overrides: Partial<Parameters<typeof createWorkOrder>[0]> = {},
): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-001',
    acres: 20,
    plan,
    createdTick: 0,
    zones: [{ id: 'Z-01', acres: 20 }],
    cellM: 1,
    ...overrides,
  });
}

// Queued orders at three priorities; only one machine slot is available.
const queuedLow = queueWorkOrder(
  { ...tillOrder('WO-Q-LOW', { priority: 1 }), dueDay: 1, dueYearIndex: 0 },
  'probe',
);
const queuedMid = queueWorkOrder(
  { ...tillOrder('WO-Q-MID', { priority: 5 }), dueDay: 20, dueYearIndex: 0 },
  'probe',
);
const queuedHigh = queueWorkOrder(
  { ...tillOrder('WO-Q-HIGH', { priority: 9 }), dueDay: 20, dueYearIndex: 0 },
  'probe',
);
const sortDispatch = runScheduler(
  {
    ...engineState,
    workOrders: [queuedLow, queuedMid, queuedHigh],
    clock: engineState.clock,
  },
  2,
  engineState.clock,
  seededResource,
);
const dispatched = sortDispatch.state.workOrders.filter(
  (order) => order.id.startsWith('WO-Q-') && order.status === 'active',
);
report.liveSortDispatch = {
  activeAfterTick: dispatched.map((order) => ({
    id: order.id,
    priority: order.priority,
    machineId: order.machineId,
    operatorId: order.operatorId,
  })),
  queuedRemaining: sortDispatch.state.workOrders
    .filter((order) => order.id.startsWith('WO-Q-') && order.status === 'queued')
    .map((order) => ({ id: order.id, priority: order.priority })),
};

// Preemption: a lower-priority active order holds the only capable machine and
// a higher-priority order is queued.
const machineId = engineState.machinery.machines[0]!.machineId;
const activeLow = activateWorkOrder(
  reserveWorkOrder(tillOrder('WO-PR-LOW', { priority: 1 }), machineId, 'W-owner'),
  0,
);
const readyHigh = queueWorkOrder(tillOrder('WO-PR-HIGH', { priority: 9 }), 'probe');
let currentState = {
  ...engineState,
  workOrders: [activeLow, readyHigh],
};
const preemptTick = runScheduler(
  currentState,
  2,
  engineState.clock,
  seededResource,
);
report.livePreemption = {
  highOrder: preemptTick.state.workOrders
    .filter((order) => order.id === 'WO-PR-HIGH')
    .map((order) => ({
      status: order.status,
      machineId: order.machineId,
      operatorId: order.operatorId,
    }))[0],
  lowOrder: preemptTick.state.workOrders
    .filter((order) => order.id === 'WO-PR-LOW')
    .map((order) => ({
      status: order.status,
      machineId: order.machineId,
      operatorId: order.operatorId,
      stale: order.stale,
      pausedReason: order.pausedReason,
      doneAcres: order.coverage?.doneAcres,
      progressPct: order.progressPct,
    }))[0],
};

// Drive a few real ticks through the scheduler system and watch the mask on the
// surviving active order.
const scheduler = createSchedulerSystem({ resources: seededResource });
currentState = preemptTick.state;
const maskTrace: Record<string, unknown>[] = [];
for (let tick = 0; tick < 4; tick += 1) {
  currentState = runTick(currentState, [scheduler]);
  const high = currentState.workOrders.find(
    (order) => order.id === 'WO-PR-HIGH',
  );
  maskTrace.push({
    tick,
    status: high?.status,
    progressPct: high?.progressPct,
    doneAcres: high?.coverage?.doneAcres,
    runCount: high?.coverage?.doneRuns?.length,
    maskDetail: high?.coverage?.maskDetail,
    zoneProgress: high?.zoneProgress,
  });
  if (high?.status === 'complete') break;
}
report.liveMaskTrace = maskTrace;
report.invariantsAfterLiveTicks = (() => {
  const high = currentState.workOrders.find(
    (order) => order.id === 'WO-PR-HIGH',
  );
  return high === undefined ? null : { zoneProgress: high.zoneProgress };
})();

report.finalSeed1StateHash = snapshot(engineRun).stateHash;
console.log(JSON.stringify(report, null, 2));
