/**
 * Seed-1 short multi-day walk (5 full days, 4 phases per day) against the
 * published profile wear rate (100/365 condition points per working Night).
 * Verifies applied => exactly one profile wear point and no double charge.
 */
import { createRun, endPhase } from '../../../../../src/farmbench/engine/facade.ts';
import { AUTOMATION_CONDITION_WEAR_PER_NIGHT, AUTOMATION_ASSET_PROFILES } from '../../../../../src/farmbench/engine/automation-assets.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const buy = await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const assetId = session.run.state.extendedSystems!.automationAssets!.assets[0]!.id;
const set = await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId });
console.log('setup', buy.code, set.code, assetId);

const expectedWear = AUTOMATION_ASSET_PROFILES.auto_feeder.wearPerNight;
let r = session.run;
let prev = r.state.extendedSystems!.automationAssets!.assets[0]!.conditionPct;
let observedNights = 0;
let appliedNights = 0;
let singleWearNights = 0;
let doubleWearNights = 0;
let noWearOnApplied = 0;
let lastSeenDay = -1;
for (let day = 1; day <= 5; day++) {
  for (let p = 0; p < 4; p++) r = endPhase(r);
  const s = r.state;
  const cond = s.extendedSystems!.automationAssets!.assets[0]!.conditionPct;
  const last = s.extendedSystems?.lastAutomationNight;
  if (last !== undefined && last.day !== lastSeenDay) {
    lastSeenDay = last.day;
    observedNights++;
    const ex = last.executions.find((e) => e.ruleId === 'R-feed');
    const applied = ex?.applied === true;
    const wear = prev - cond;
    const publisherWear = last.wears?.find((w) => w.assetId === assetId)?.wearPct ?? 0;
    if (applied) appliedNights++;
    if (applied && Math.abs(wear - expectedWear) < 1e-6) singleWearNights++;
    if (wear > expectedWear * 1.5) doubleWearNights++;
    if (applied && Math.abs(wear - expectedWear) >= 1e-6) noWearOnApplied++;
    console.log('day', day, 'nightDay', last.day, 'applied', applied, 'cond', cond,
      'wear', Number(wear.toFixed(6)), 'publishedWear', Number(publisherWear.toFixed(6)));
  }
  prev = cond;
}
console.log(JSON.stringify({
  seed: '1', days: 5, expectedWear, observedNights, appliedNights, singleWearNights,
  doubleWearNights, noWearOnApplied,
  finalConditionPct: r.state.extendedSystems!.automationAssets!.assets[0]!.conditionPct,
}, null, 2));
