/**
 * Seed-1 dispatcher probe: compare the delegation-policy projection shown in
 * get_observation against what advanceDelegationNight actually settles for a
 * foreman-managed critical task (ditch_mowing) on the day it is assigned.
 * Runs both an autoVerify:false foreman (must fail closed) and an
 * autoVerify:true foreman (must auto-verify when the review score clears).
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const branch = async (autoVerify: boolean) => {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const foreman = await invokeTool(session, 'hire_worker', { role: 'foreman' });
  const foremanId = (foreman.data as { id: string }).id;
  const operator = await invokeTool(session, 'hire_worker', { role: 'operator' });
  const operatorId = (operator.data as { id: string }).id;
  const report = await invokeTool(session, 'assign_report', { workerId: operatorId, managerId: foremanId });
  const policy = await invokeTool(session, 'set_autonomy_policy', {
    workerId: foremanId,
    reviewThreshold: 0.5,
    autoVerify,
  });
  const assigned = await invokeTool(session, 'assign_task', {
    kind: 'ditch_mowing',
    workerId: operatorId,
    managerId: foremanId,
    hours: 2,
    instructionText: 'Mow the access ditch on the north boundary',
    stopRule: 'Stop if the culvert is blocked',
    targetId: 'F-001',
  });
  const taskId = (assigned.data as { taskId?: string }).taskId;
  const readProjection = async () => {
    const obs = await invokeTool(session, 'get_observation');
    const data = obs.data as {
      readiness?: { delegationPolicies?: readonly Record<string, unknown>[] };
      reviewBacklog?: unknown;
    };
    return {
      delegationPolicies: data.readiness?.delegationPolicies ?? null,
      reviewBacklog: data.reviewBacklog ?? null,
    };
  };
  const before = await readProjection();
  for (let step = 0; step < 3; step += 1) {
    await invokeTool(session, 'end_phase');
  }
  const task = session.run.state.taskAssignments?.find((entry) => entry.id === taskId);
  const after = await readProjection();
  return {
    autoVerify,
    setup: {
      assignReport: report.code,
      setPolicy: policy.code,
      assign: assigned.code,
      foremanId,
      operatorId,
      taskId: taskId ?? null,
    },
    before,
    after,
    settledTask: task && {
      status: task.status,
      reviewState: task.reviewState,
      reviewSource: task.reviewSource,
    },
  };
};

console.log('autoVerify:false ->', JSON.stringify(await branch(false)));
console.log('autoVerify:true  ->', JSON.stringify(await branch(true)));
