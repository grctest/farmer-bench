/**
 * Seed-1 surface probe: orientation + rule registration.
 * Uses the public dispatcher (createSession / invokeTool) and buildObservation.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, availableTools } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const tools = availableTools(session).map((tool) => typeof tool === 'string' ? tool : tool.name);
const names = new Set(tools);
console.log('available automation tools:', [...names].filter((n) => n.includes('automation') || n === 'manage_water_ops'));
console.log('set_automation available:', names.has('set_automation'));
console.log('get_automation_status available:', names.has('get_automation_status'));

const before = buildObservation(session.run.state);
const beforeAuto = (before as any).infrastructure?.automation;
console.log('before rules:', beforeAuto?.ruleCount ?? 'missing', 'ruleKinds:', JSON.stringify(beforeAuto?.ruleKinds ?? null));

const setAuto = await invokeTool(session, 'set_automation', {
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 55,
  amount: 8,
});
console.log('set_automation irrigation_timer:', setAuto.code, JSON.stringify(setAuto.data));

const setFeed = await invokeTool(session, 'set_automation', {
  ruleType: 'auto_feeder',
  herdId: 'H-001',
});
console.log('set_automation auto_feeder:', setFeed.code, JSON.stringify(setFeed.data));

const setSnake = await invokeTool(session, 'set_automation', {
  rule_id: 'R-snake',
  rule_type: 'frost_heater',
  herd_id: 'H-001',
});
console.log('set_automation snake_case:', setSnake.code, JSON.stringify(setSnake.data));

const status = await invokeTool(session, 'get_automation_status', {});
console.log('get_automation_status rules:', JSON.stringify(status.data?.rules ?? null));

const after = buildObservation(session.run.state);
const afterAuto = (after as any).infrastructure?.automation;
console.log('after rules:', JSON.stringify(afterAuto?.rules ?? null));
console.log('after ruleKinds:', JSON.stringify(afterAuto?.ruleKinds ?? null));
console.log('observation business_state rules on top-level?', Object.keys(after).filter((k) => k.toLowerCase().includes('automat')));
