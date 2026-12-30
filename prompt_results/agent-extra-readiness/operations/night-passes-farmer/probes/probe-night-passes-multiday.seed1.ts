/**
 * Seed-1 multi-day walk: a standing irrigation rule (always below threshold)
 * plus a no-asset auto_feeder rule. Five consecutive days through the public
 * dispatcher record that the Night runner fires every day, in order, and how
 * its evidence accumulates.
 *
 * Reflection handling mirrors the scripted day loop: after the evening
 * end_phase cascade, a reflection window is closed with end_day.
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

await invokeTool(session, 'set_automation', {
  ruleId: 'R-irrigate',
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 100,
  amount: 6,
});
await invokeTool(session, 'set_automation', {
  ruleId: 'R-feed',
  ruleType: 'auto_feeder',
  herdId: 'H-001',
});

for (let day = 1; day <= 5; day++) {
  await invokeTool(session, 'end_phase'); // morning -> afternoon
  await invokeTool(session, 'end_phase'); // afternoon -> evening
  const eveningClock = { ...session.run.state.clock };
  const beforeHash = stateHash(session.run.state);
  const end = await invokeTool(session, 'end_phase'); // evening -> night -> morning
  if (session.reflectionPhase) {
    const after = await invokeTool(session, 'end_day');
    console.log('reflection close:', after.code);
  }
  const state = session.run.state;
  const last = state.extendedSystems?.lastAutomationNight;
  const executions = last?.executions ?? [];
  const orders = state.workOrders.filter((order) => order.id.startsWith('WO-AUTO-R-irrigate'));
  const summary = executions.map((e) => `${e.ruleId}:${e.applied}:${e.reason.split(':')[0]}`).join(' | ');
  console.log(`day ${day} (${eveningClock.day}/${eveningClock.phase} -> ${state.clock.day}/${state.clock.phase}) code=${end.code} night=${last?.day} -> ${summary}; irrigateOrders=${orders.length}; changed=${beforeHash !== stateHash(state)}; notices=${state.notices.length}`);
}
console.log('total irrigation work orders:', session.run.state.workOrders.filter((o) => o.id.startsWith('WO-AUTO-R-irrigate')).length);
console.log('lastAutomationNight stamp:', JSON.stringify(session.run.state.extendedSystems?.lastAutomationNight));
console.log('notice count:', session.run.state.notices.length, 'automation notices:', session.run.state.notices.filter((n) => n.code.startsWith('AUTOMATION')).length);
