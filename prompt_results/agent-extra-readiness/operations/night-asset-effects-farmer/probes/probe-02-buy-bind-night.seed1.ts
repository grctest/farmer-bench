import { createRun, stateHash } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const show = (label: string, res: any) => console.log(label, '->', res.code, res.code === 'OK' ? '' : JSON.stringify(res.data));

for (const args of [
  { assetKind: 'auto_feeder', linkedId: 'H-001' },
  { assetKind: 'ventilation_controller', linkedId: 'H-001' },
  { assetKind: 'security_camera' },
  { assetKind: 'robotic_milker' },
  { assetKind: 'irrigation_controller', linkedId: 'F-001' },
]) {
  const r = await invokeTool(session, 'buy_automation', args);
  show(`buy_automation ${args.assetKind}`, r);
}
const assets = session.run.state.extendedSystems?.automationAssets?.assets ?? [];
console.log('assets', assets.map(a => `${a.id}:${a.kind}:${a.linkedId ?? '-'}:${a.conditionPct}`).join(', '));
const feeder = assets.find(a => a.kind === 'auto_feeder')!;
const vent = assets.find(a => a.kind === 'ventilation_controller')!;
const cam = assets.find(a => a.kind === 'security_camera')!;
for (const args of [
  { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId: feeder.id },
  { ruleId: 'R-frost', ruleType: 'frost_heater', herdId: 'H-001', assetId: vent.id },
  { ruleId: 'R-cam', ruleType: 'security', assetId: cam.id },
]) show(`set_automation ${args.ruleId}`, await invokeTool(session, 'set_automation', args));

await invokeTool(session, 'end_phase'); // afternoon
await invokeTool(session, 'end_phase'); // evening
const end = await invokeTool(session, 'end_phase'); // night -> morning
console.log('night end_phase ->', end.code, JSON.stringify(session.run.state.clock));

let s = session.run.state;
console.log('feed lot', s.inventory.find(l => l.productId === 'layer-ration')?.quantity);
console.log('herd reserve', s.livestock.find(h => h.id === 'H-001')?.feedReserveKg, 'health', s.livestock.find(h => h.id === 'H-001')?.healthPct);
console.log('conditions after night1', (s.extendedSystems?.automationAssets?.assets ?? []).map(a => `${a.id}:${a.conditionPct}`).join(', '));
console.log('lastNight', JSON.stringify(s.extendedSystems?.lastAutomationNight, null, 0));
for (const p of s.ledger.postings.filter(p => p.day === 1 && p.phase === 'night')) console.log('posting', p.memo, JSON.stringify(p.entries));
console.log('notices night', s.notices.filter(n => n.day === 1 && n.phase === 'night').map(n => n.code).join(', '));
