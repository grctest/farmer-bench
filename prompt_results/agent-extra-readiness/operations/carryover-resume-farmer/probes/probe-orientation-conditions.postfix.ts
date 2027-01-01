/** Seed-1 dispatcher probe (postfix): orientation, gate code and manual resume under 10 rounds. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

type Rec = Record<string, unknown>;

const run = await createRun({ seed: '1' });
const session = createSession(run);
const record = async (tool: string, args: Rec) => {
  const result = await invokeTool(session, tool, args);
  return { tool, args, code: result.code, data: result.data };
};

const started = await record('start_work_order', {
  operation: 'haul',
  fieldId: 'F-001',
  acres: 20,
});
const wo = (started.data as Rec).id as string;
await record('activate_work_order', {
  workOrderId: wo,
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
const paused = await record('pause_work_order', {
  workOrderId: wo,
  reason: 'storm warning',
});
await record('set_resume_conditions', {
  workOrderId: wo,
  conditions: { min_soil_temp: 50, wind_below: 0.5 },
});
const obs = await record('get_observation', {});
const carry = (obs.data as Rec).carryover as Rec | undefined;
const gateCheck = await record('get_work_order_resume', { workOrderId: wo });
const blocked = await record('resume_work_order', {
  workOrderId: wo,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
await record('set_resume_conditions', { workOrderId: wo, action: 'clear' });
const resumed = await record('resume_work_order', {
  workOrderId: wo,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      pausedStatus: (paused.data as Rec).status,
      carryoverHasResumeConditions:
        carry !== undefined && JSON.stringify(carry).includes('resumeConditions'),
      gateDecision: gateCheck.data,
      resumeWithUnmetGate: { code: blocked.code, data: blocked.data },
      resumeAfterClear: { code: resumed.code },
      finalStatus: session.run.state.workOrders.find((o) => o.id === wo)?.status,
    },
    null,
    2,
  ),
);
