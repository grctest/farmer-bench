/**
 * Seed-1 rule-kind probe: register all six AUTOMATION_RULE_KINDS with no
 * capital assets, cross one Night via the public end_phase cascade, and record
 * the ordered execution log, work orders and notices.
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const kinds = [
  'irrigation_timer',
  'frost_heater',
  'auto_feeder',
  'security',
  'overnight_work_continuation',
  'set_milking',
] as const;
const rules = kinds.map((kind, index) => ({
  ruleId: `R${index}-${kind}`,
  ruleType: kind,
  ...(kind === 'irrigation_timer' ? { fieldId: 'F-001', triggerPct: 99, amount: 5 } : {}),
  ...(kind === 'auto_feeder' ? { herdId: 'H-001' } : {}),
}));
for (const rule of rules) {
  const res = await invokeTool(session, 'set_automation', rule);
  console.log('set_automation', rule.ruleId, res.code);
}

const beforeOrders = session.run.state.workOrders.length;
const beforeHash = stateHash(session.run.state);
await invokeTool(session, 'end_phase'); // morning -> afternoon
await invokeTool(session, 'end_phase'); // afternoon -> evening
const eveningTick = session.run.state.clock.ticks;
const eveningEnd = await invokeTool(session, 'end_phase'); // evening -> night -> morning
console.log('evening end_phase:', eveningEnd.code, 'eveningTick:', eveningTick, 'clockAfter:', JSON.stringify(session.run.state.clock));
console.log('stateChanged:', beforeHash !== stateHash(session.run.state));

const last = session.run.state.extendedSystems?.lastAutomationNight;
console.log('lastAutomationNight stamp:', JSON.stringify({ yearIndex: last?.yearIndex, day: last?.day }));
console.log('executions:');
for (const [i, e] of (last?.executions ?? []).entries()) {
  console.log(`  ${i}: ruleId=${e.ruleId} kind=${e.kind} applied=${e.applied} reason=${e.reason}`);
}
console.log('new work orders:');
for (const order of session.run.state.workOrders.slice(beforeOrders)) {
  console.log(' ', JSON.stringify({ id: order.id, op: order.operation, status: order.status, createdTick: order.createdTick, fieldId: order.fieldId, acres: order.acres }));
}
const fresh = session.run.state.notices.filter((n) => n.day === 1 && n.phase === 'night' && n.code.startsWith('AUTOMATION'));
console.log('automation notices this night:', fresh.length);
for (const n of fresh) console.log(' ', n.code, '|', n.message.slice(0, 120));
