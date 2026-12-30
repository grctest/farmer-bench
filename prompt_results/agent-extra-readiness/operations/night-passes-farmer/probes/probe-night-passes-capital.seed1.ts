/**
 * Seed-1 capital-automation probe.
 * Buys eligible assets through buy_automation, binds standing rules with exact
 * assetId, crosses one Night (day 1 is a seed-1 frost night), and records the
 * real state mutations, ledger postings and execution order.
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const buys: Array<Record<string, unknown>> = [
  { assetKind: 'auto_feeder', linkedId: 'H-001' },
  { assetKind: 'ventilation_controller', linkedId: 'H-001' },
  { assetKind: 'security_camera' },
  { assetKind: 'robotic_milker' }, // should fail scale gate on 60 layers
];
for (const args of buys) {
  const res = await invokeTool(session, 'buy_automation', args);
  console.log('buy_automation', JSON.stringify(args), '->', res.code,
    res.code === 'OK' ? `cost=${res.data?.costCents}` : JSON.stringify(res.data));
}
const assets = session.run.state.extendedSystems?.automationAssets?.assets ?? [];
console.log('installed assets:', assets.map((a) => `${a.id}:${a.kind}:${a.linkedId ?? '-'}:${a.conditionPct}%`).join(', '));

const feeder = assets.find((a) => a.kind === 'auto_feeder');
const vent = assets.find((a) => a.kind === 'ventilation_controller');
const camera = assets.find((a) => a.kind === 'security_camera');
const rules: Array<Record<string, unknown>> = [
  { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', ...(feeder ? { assetId: feeder.id } : {}) },
  { ruleId: 'R-frost', ruleType: 'frost_heater', herdId: 'H-001', ...(vent ? { assetId: vent.id } : {}) },
  { ruleId: 'R-security', ruleType: 'security', ...(camera ? { assetId: camera.id } : {}) },
];
for (const rule of rules) {
  const res = await invokeTool(session, 'set_automation', rule);
  console.log('set_automation', rule.ruleId, '->', res.code);
}

// Fixture: an unhealthy confined herd so ventilation has a real health effect.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    livestock: session.run.state.livestock.map((herd) =>
      herd.id === 'H-001' ? { ...herd, healthPct: 80 } : herd),
  },
};

const before = session.run.state;
const beforeRation = before.inventory.find((lot) => lot.productId === 'layer-ration')?.quantity ?? 0;
const beforeReserve = before.livestock[0]?.feedReserveKg ?? 0;
const beforeCash = before.finance.cashCents;
const beforePostings = before.ledger.postings.length;
const beforeHash = stateHash(before);

await invokeTool(session, 'end_phase'); // morning -> afternoon
await invokeTool(session, 'end_phase'); // afternoon -> evening
const end = await invokeTool(session, 'end_phase'); // evening -> night -> morning
console.log('evening end_phase ->', end.code, JSON.stringify(session.run.state.clock));

const after = session.run.state;
const afterRation = after.inventory.find((lot) => lot.productId === 'layer-ration')?.quantity ?? 0;
const afterReserve = after.livestock[0]?.feedReserveKg ?? 0;
console.log('stateHash changed:', beforeHash !== stateHash(after));
console.log('ration kg', beforeRation, '->', afterRation);
console.log('herd feedReserveKg', beforeReserve, '->', afterReserve);
console.log('herd healthPct', before.livestock[0]?.healthPct, '->', after.livestock[0]?.healthPct);
console.log('cash', beforeCash, '->', after.finance.cashCents, 'new postings:', after.ledger.postings.length - beforePostings);
for (const posting of after.ledger.postings.slice(beforePostings)) {
  console.log('  posting:', posting.day, posting.phase, posting.memo, posting.entries?.map((e: any) => `${e.accountId}:${e.direction}:${e.amountCents}`).join(','));
}
const last = after.extendedSystems?.lastAutomationNight;
console.log('executions:');
for (const [i, e] of (last?.executions ?? []).entries()) {
  console.log(`  ${i}: ruleId=${e.ruleId} kind=${e.kind} applied=${e.applied} reason=${e.reason}`);
}
console.log('asset conditions after:', (after.extendedSystems?.automationAssets?.assets ?? []).map((a) => `${a.id}:${a.conditionPct}%`).join(', '));
