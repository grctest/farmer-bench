/** Seed-1 probe: completion settles once, terminal orders stay fixed, observation filtering. */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const report: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);

const start = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 8,
  attachmentId: 'chisel_plow_12ft',
});
const wo = (start.data as { id: string }).id;
await invokeTool(session, 'activate_work_order', {
  workOrderId: wo,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  attachmentId: 'chisel_plow_12ft',
});

const beforeCompletion = snapshot(session.run).stateHash;
const end = await invokeTool(session, 'end_phase');
const afterCompletion = snapshot(session.run).stateHash;

const getOrder = async (): Promise<Record<string, unknown> | undefined> => {
  const rows = (await invokeTool(session, 'get_work_orders')).data as Record<
    string,
    unknown
  >[];
  return rows.find((row) => row['id'] === wo);
};
const completed = await getOrder();

report.completion = {
  endPhaseCode: end.code,
  stateChanged: beforeCompletion !== afterCompletion,
  status: completed?.['status'],
  progressPct: completed?.['progressPct'],
  lastProgressHours: completed?.['lastProgressHours'],
  machineId: completed?.['machineId'],
  operatorId: completed?.['operatorId'],
  notices: session.run.state.notices
    .filter((notice) => notice.id.includes(wo) || notice.message.includes(wo))
    .map((notice) => ({ id: notice.id, code: notice.code })),
};

const completedJson = JSON.stringify(completed);

// Further ticks must not re-settle or mutate a terminal order.
const dayLoop: string[] = [];
for (let index = 0; index < 4; index += 1) {
  const phase = (session as unknown as { reflectionPhase?: boolean })
    .reflectionPhase
    ? 'reflection'
    : session.run.state.clock.phase;
  const result =
    phase === 'reflection'
      ? await invokeTool(session, 'end_day')
      : await invokeTool(session, 'end_phase');
  dayLoop.push(`${phase}->${result.code}@${session.run.state.clock.day}`);
}
const afterTicks = await getOrder();
report.afterFurtherTicks = {
  dayLoop,
  orderIdentical: JSON.stringify(afterTicks) === completedJson,
  status: afterTicks?.['status'],
  progressPct: afterTicks?.['progressPct'],
  fieldCropStand: session.run.state.fields.find((field) => field.id === 'F-001')
    ?.cropStand,
  tillageHistoryTouches: (
    session.run.state.fields.find((field) => field.id === 'F-001') as
      | { history?: unknown[] }
      | undefined
  )?.history?.length,
};

const observation = (await invokeTool(session, 'get_observation')).data as Record<
  string,
  unknown
>;
const observedOrders = observation['workOrders'] as Record<string, unknown>[];
report.orientationAfterCompletion = {
  terminalVisibleInObservation: observedOrders.some((order) => order['id'] === wo),
  recentlyCompletedVisibleInObservation:
    ((observation['recentlyCompletedWorkOrders'] as
      | Record<string, unknown>[]
      | undefined) ?? []).some((order) => order['id'] === wo),
  terminalVisibleInGetWorkOrders: afterTicks !== undefined,
  observationWorkOrderCount: observedOrders.length,
  stateWorkOrderCount: session.run.state.workOrders.length,
};

console.log(JSON.stringify(report, null, 2));
