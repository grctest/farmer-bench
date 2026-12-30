/**
 * Seed-1 rule-overwrite probe: two set_automation calls of the same kind with
 * no explicit ruleId. Confirms the default id collapses them to one stored rule
 * (silent overwrite) rather than adding a second rule.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const first = await invokeTool(session, 'set_automation', {
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 30,
  amount: 4,
});
const second = await invokeTool(session, 'set_automation', {
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 50,
  amount: 8,
});
console.log('first:', first.code, JSON.stringify(first.data));
console.log('second:', second.code, JSON.stringify(second.data));
console.log('stored rules:', session.run.state.automation?.rules.length, JSON.stringify(session.run.state.automation?.rules));
