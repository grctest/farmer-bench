import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const buy = async (args: any) => console.log('buy', args.assetKind, (await invokeTool(session, 'buy_automation', args)).code);
await buy({ assetKind: 'auto_feeder', linkedId: 'H-001' });
await buy({ assetKind: 'security_camera' });
const assets = session.run.state.extendedSystems?.automationAssets?.assets ?? [];
const feeder = assets.find(a => a.kind === 'auto_feeder')!;
const cam = assets.find(a => a.kind === 'security_camera')!;
await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId: feeder.id });
await invokeTool(session, 'set_automation', { ruleId: 'R-cam', ruleType: 'security', assetId: cam.id });

const stepNight = async (label: string) => {
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  const r = await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_day'); // close reflection
  const s = session.run.state;
  const last = s.extendedSystems?.lastAutomationNight;
  console.log(label, 'phase->', s.clock.phase, 'day', s.clock.day, 'code', r.code,
    'feed', s.inventory.find(l => l.productId === 'layer-ration')?.quantity,
    'cond', (s.extendedSystems?.automationAssets?.assets ?? []).map(a => `${a.id}:${a.conditionPct}`).join(','),
    'exec', JSON.stringify(last?.executions.map(e => ({ r: e.ruleId, a: e.applied, why: e.reason }))));
};

await stepNight('N1-power-on');
const outage = await invokeTool(session, 'report_grid_outage', { days: 2 });
console.log('report_grid_outage ->', outage.code, JSON.stringify(outage.data));
const ps = await invokeTool(session, 'get_power_status', {});
console.log('get_power_status available=', ps.data?.available, 'power=', JSON.stringify(ps.data?.power));
const as = await invokeTool(session, 'get_automation_status', {});
console.log('get_automation_status loadWithinBackup=', as.data?.loadWithinBackup, 'totalLoadKw=', as.data?.totalLoadKw);
const obs: any = buildObservation(session.run.state, { seed: '1' });
console.log('observation pausedAutomation=', JSON.stringify(obs.infrastructure?.automation?.pausedAutomation ?? obs.infrastructure?.pausedAutomation ?? null));
await stepNight('N2-outage1');
await stepNight('N3-outage2');
await stepNight('N4-grid-restored');
