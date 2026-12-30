import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const a = session.run.state.extendedSystems!.automationAssets!.assets[0]!;
await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId: a.id });
await invokeTool(session, 'report_grid_outage', { days: 2 });
const obs: any = buildObservation(session.run.state, { seed: '1' });
console.log('infra.power.pausedAutomation', JSON.stringify(obs.infrastructure.power?.pausedAutomation));
console.log('infra.power.pausedAutomationAssetIds', JSON.stringify(obs.infrastructure.power?.pausedAutomationAssetIds));
console.log('infra.power.installedAutomationLoadKw', obs.infrastructure.power?.installedAutomationLoadKw, 'generatorReserveHours', obs.infrastructure.power?.generatorReserveHours);
console.log('infra.automation.assets[0].powered', obs.infrastructure.automation.assets[0].powered, 'ruleBound', obs.infrastructure.automation.assets[0].ruleBound);
console.log('infra.automation.loadWithinBackup', obs.infrastructure.automation.loadWithinBackup);
