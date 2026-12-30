/** Seed-1 dispatcher probe: the Night resume plan shows paused orders and bounds. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

type Rec = Record<string, unknown>;
const run = await createRun({ seed: '1' });
const session = createSession(run);

const started = await invokeTool(session, 'start_work_order', {
  operation: 'haul',
  fieldId: 'F-001',
  acres: 20,
});
const workOrderId = (started.data as Rec).id as string;
await invokeTool(session, 'activate_work_order', {
  workOrderId,
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
await invokeTool(session, 'pause_work_order', {
  workOrderId,
  reason: 'storm warning',
});
await invokeTool(session, 'set_resume_conditions', {
  workOrderId,
  conditions: { min_soil_temp: 50 },
});

// Move the session clock to the Night of day 2 (the order paused on day 1).
const state = session.run.state;
session.run = {
  ...session.run,
  state: {
    ...state,
    clock: { ...state.clock, yearIndex: 0, day: 2, phase: 'night', ticks: 7 },
  },
};

const plan = await invokeTool(session, 'get_night_resume_plan', {});
const data = plan.data as Rec;

// Clear the gate and re-run the plan: an operator pause should still hold.
const evening = session.run.state;
session.run = {
  ...session.run,
  state: {
    ...evening,
    clock: { ...evening.clock, phase: 'evening', ticks: 6 },
  },
};
await invokeTool(session, 'set_resume_conditions', {
  workOrderId,
  action: 'clear',
});
const nightState = session.run.state;
session.run = {
  ...session.run,
  state: {
    ...nightState,
    clock: { ...nightState.clock, phase: 'night', ticks: 7 },
  },
};
const clearedPlan = await invokeTool(session, 'get_night_resume_plan', {});
const clearedData = clearedPlan.data as Rec;
console.log(
  JSON.stringify(
    {
      seed: '1',
      code: plan.code,
      plannedResumes: data.plannedResumes,
      gate: data.gate,
      plan: data.plan,
      alerts: data.alerts,
      withoutGate: {
        plannedResumes: clearedData.plannedResumes,
        decision: ((clearedData.plan as Rec[])[0] as Rec)?.decision,
      },
    },
    null,
    2,
  ),
);
