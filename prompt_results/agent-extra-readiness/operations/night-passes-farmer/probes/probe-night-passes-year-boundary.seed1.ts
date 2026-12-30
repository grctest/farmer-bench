/**
 * Seed-1 year-boundary probe: place the clock at the Night tick of day 365
 * (tick 1459), register a standing rule, and call end_phase through the public
 * dispatcher to verify the Night runner fires at the year boundary.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'set_automation', {
  ruleId: 'R-year',
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 100,
  amount: 6,
});

session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 0, day: 365, phase: 'night' as const, ticks: 1459 },
  },
};
assertStateInvariants(session.run.state);
const beforeOrders = session.run.state.workOrders.length;
const res = await invokeTool(session, 'end_phase');
const state = session.run.state;
const last = state.extendedSystems?.lastAutomationNight;
console.log('end_phase from day-365 night:', res.code, 'clockAfter:', JSON.stringify(state.clock));
console.log('lastAutomationNight:', JSON.stringify({ yearIndex: last?.yearIndex, day: last?.day, executions: last?.executions?.map((e) => `${e.ruleId}:${e.applied}:${e.reason.split(':')[0]}`) }));
console.log('new automation work orders:', state.workOrders.length - beforeOrders,
  state.workOrders.slice(beforeOrders).map((o) => `${o.id}:${o.operation}:${o.status}:tick${o.createdTick}`).join(', '));
