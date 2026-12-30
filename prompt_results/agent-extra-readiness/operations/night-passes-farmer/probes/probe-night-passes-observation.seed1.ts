/**
 * Seed-1 observation probe: after one Night with two rules, verify what the
 * agent can actually see through buildObservation (lastNight, rules, catalog)
 * and get_automation_status.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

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
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase'); // evening -> night -> morning

const obs = buildObservation(session.run.state) as any;
const automation = obs.infrastructure?.automation;
console.log('observation path keys:', Object.keys(automation ?? {}));
console.log('observation rules:', JSON.stringify(automation?.rules));
console.log('observation lastNight:', JSON.stringify(automation?.lastNight));
console.log('observation catalog kinds:', (automation?.catalog ?? []).map((row: any) => `${row.kind}->${row.ruleKind}:${row.minScale}${row.scaleBasis}`).join(', '));
const status = await invokeTool(session, 'get_automation_status', {});
console.log('status rules:', JSON.stringify(status.data?.rules));
console.log('status contains lastNight field:', Object.hasOwn(status.data ?? {}, 'lastNight'));
const statusAsset = await invokeTool(session, 'get_automation_status', {});
console.log('status totalLoadKw/backup:', statusAsset.data?.totalLoadKw, statusAsset.data?.backupCapacityKw, 'loadWithinBackup:', statusAsset.data?.loadWithinBackup);
