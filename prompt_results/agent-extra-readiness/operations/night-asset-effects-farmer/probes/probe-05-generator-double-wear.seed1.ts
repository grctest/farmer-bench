import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const bg = await invokeTool(session, 'buy_automation', { assetKind: 'generator_auto_transfer' });
console.log('buy generator', bg.code);
const bc = await invokeTool(session, 'buy_automation', { assetKind: 'security_camera' });
console.log('buy camera', bc.code);
const assets = session.run.state.extendedSystems!.automationAssets!.assets;
const gen = assets.find(a => a.kind === 'generator_auto_transfer')!;
const cam = assets.find(a => a.kind === 'security_camera')!;
console.log('assets', assets.map(a => `${a.id}:${a.kind}:${a.conditionPct}`).join(','));
const sr = await invokeTool(session, 'set_automation', { ruleId: 'R-gen', ruleType: 'security', assetId: gen.id });
const sr2 = await invokeTool(session, 'set_automation', { ruleId: 'R-cam', ruleType: 'security', assetId: cam.id });
console.log('rules', sr.code, sr2.code);

const stepNight = async (label: string) => {
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_day');
  const s = session.run.state;
  const g = s.extendedSystems!.automationAssets!.assets.find(a => a.kind === 'generator_auto_transfer')!;
  const last = s.extendedSystems?.lastAutomationNight;
  console.log(label, 'day', s.clock.day, 'genCond', g.conditionPct, 'fuel', s.extendedSystems?.power?.generatorFuelL,
    'exec', JSON.stringify(last?.executions.map(e => ({ r: e.ruleId, a: e.applied, why: e.reason }))));
  return g.conditionPct;
};

const before = (await stepNight('N1-grid-up'));
const outage = await invokeTool(session, 'report_grid_outage', { days: 2 });
console.log('outage', outage.code, 'available', outage.data?.powerAvailable);
await stepNight('N2-outage-carried');
await stepNight('N3-outage-carried');
await stepNight('N4-grid-up');
