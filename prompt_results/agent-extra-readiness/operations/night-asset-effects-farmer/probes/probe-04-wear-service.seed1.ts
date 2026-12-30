import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const assetId = session.run.state.extendedSystems!.automationAssets!.assets[0]!.id;
await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId });

// Fixture: put the asset at 2% condition so the terminal wear is reachable in a few nights.
const setCondition = (pct: number) => {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      extendedSystems: {
        ...session.run.state.extendedSystems,
        automationAssets: {
          assets: session.run.state.extendedSystems!.automationAssets!.assets.map(a =>
            a.id === assetId ? { ...a, conditionPct: pct } : a),
        },
      },
    },
  };
};
setCondition(2);

const stepNight = async (label: string) => {
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_day');
  const s = session.run.state;
  const a = s.extendedSystems!.automationAssets!.assets[0]!;
  const last = s.extendedSystems?.lastAutomationNight;
  console.log(label, 'cond', a.conditionPct,
    'exec', JSON.stringify(last?.executions.map(e => ({ r: e.ruleId, a: e.applied, why: e.reason }))),
    'notices', s.notices.filter(n => n.day === s.clock.day - 1 && n.phase === 'night' && /AUTOMATION/.test(n.code)).map(n => n.code + (n.enablingTool ? `:${n.enablingTool}` : '')).join(','));
};

await stepNight('N1-cond2');
await stepNight('N2-cond1');
await stepNight('N3-cond0');
await stepNight('N4-worn');
const st = await invokeTool(session, 'get_automation_status', {});
console.log('status service', JSON.stringify(st.data?.service));
console.log('status alerts', JSON.stringify(st.data?.conditionAlerts));
const svc = await invokeTool(session, 'service_automation', { assetId });
console.log('service at 0 ->', svc.code, JSON.stringify(svc.data));
const svc2 = await invokeTool(session, 'service_automation', { assetId });
console.log('service at 100 ->', svc2.code, JSON.stringify(svc2.data));
await stepNight('N5-serviced');
