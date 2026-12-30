import { writeFileSync } from 'node:fs';
import { createRun, endPhase, stateHash } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const b = await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const assetId = session.run.state.extendedSystems!.automationAssets!.assets[0]!.id;
const sm = await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId });
console.log('setup', b.code, sm.code, assetId);

let r = session.run;
let appliedNights = 0;
let wearCharged = 0;
let doubleWearNights = 0;
let unexplainedWearNights = 0;
let notAppliedNights = 0;
let prevCond = r.state.extendedSystems!.automationAssets!.assets[0]!.conditionPct;
let firstWearOutDay: number | null = null;
const appliedDays: number[] = [];
const feedStart = r.state.inventory.find(l => l.productId === 'layer-ration')?.quantity ?? 0;
for (let day = 1; day <= 365; day++) {
  for (let phase = 0; phase < 3; phase++) r = endPhase(r);
  const a = r.state.extendedSystems?.automationAssets?.assets?.[0];
  const cond = a?.conditionPct ?? -1;
  const executions = r.state.extendedSystems?.lastAutomationNight?.executions ?? [];
  const feedExec = executions.find(e => e.ruleId === 'R-feed');
  const applied = feedExec?.applied === true;
  const delta = prevCond - cond;
  if (applied) { appliedNights++; appliedDays.push(day); }
  else notAppliedNights++;
  if (delta === 1) wearCharged++;
  if (delta > 1) doubleWearNights++;
  if (delta < 0) unexplainedWearNights++;
  if (cond === 0 && firstWearOutDay === null) firstWearOutDay = day;
  prevCond = cond;
  if (day === 30 || day === 100 || day === 365) {
    console.log('day', day, 'cond', cond, 'applied', applied, 'feed', r.state.inventory.find(l => l.productId === 'layer-ration')?.quantity, 'cash', r.state.finance.cashCents);
  }
}
const s = r.state;
const ledger = s.ledger;
const upkeepCount = ledger.postings.filter(p => p.memo === 'Automation labour upkeep').length;
const maintCount = ledger.postings.filter(p => p.memo === 'Automation annual maintenance').length;
const feedEnd = s.inventory.find(l => l.productId === 'layer-ration')?.quantity ?? 0;
const out = {
  seed: '1',
  days: 365,
  finalClock: s.clock,
  finalHash: stateHash(s),
  appliedNights,
  notAppliedNights,
  wearCharged,
  doubleWearNights,
  unexplainedWearNights,
  firstWearOutDay,
  finalConditionPct: s.extendedSystems?.automationAssets?.assets?.[0]?.conditionPct,
  feedStart, feedEnd,
  maintenancePostings: maintCount,
  labourUpkeepPostings: upkeepCount,
  cashFinal: s.finance.cashCents,
  firstAppliedDays: appliedDays.slice(0, 5),
  lastAppliedDays: appliedDays.slice(-5),
};
writeFileSync('/tmp/nae-probes/p7-year.out.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
