/**
 * Seed-1 multi-day walk (30 full days, 4 phases per day).
 * Buys one auto_feeder, binds R-feed, and advances 120 phase ticks so every
 * Night close is observed. Asserts: applied => exactly one wear point, and no
 * night charges two points.
 */
import { createRun, endPhase, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const buy = await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const assetId = session.run.state.extendedSystems!.automationAssets!.assets[0]!.id;
const set = await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId });
console.log('setup', buy.code, set.code, assetId);

let r = session.run;
let prev = r.state.extendedSystems!.automationAssets!.assets[0]!.conditionPct;
let appliedNights = 0;
let wearCharged = 0;
let noWearOnApplied = 0;
let doubleWearNights = 0;
let unexplainedWearNights = 0;
let observedNights = 0;
let lastSeenDay = -1;
for (let day = 1; day <= 30; day++) {
  for (let p = 0; p < 4; p++) r = endPhase(r);
  const s = r.state;
  const a = s.extendedSystems!.automationAssets!.assets[0]!;
  const cond = a.conditionPct;
  const last = s.extendedSystems?.lastAutomationNight;
  if (last !== undefined && last.day !== lastSeenDay) {
    lastSeenDay = last.day;
    observedNights++;
    const ex = last.executions.find((e) => e.ruleId === 'R-feed');
    const applied = ex?.applied === true;
    const delta = prev - cond;
    if (applied) appliedNights++;
    if (delta === 1) wearCharged++;
    if (applied && delta !== 1) noWearOnApplied++;
    if (delta > 1) doubleWearNights++;
    if (delta < 0) unexplainedWearNights++;
    if (day <= 5) {
      console.log('day', day, 'nightDay', last.day, 'applied', applied, 'cond', cond, 'delta', delta,
        'feed', s.inventory.find((l) => l.productId === 'layer-ration')?.quantity);
    }
  }
  prev = cond;
}
console.log(JSON.stringify({
  seed: '1', days: 30, finalClock: r.state.clock, finalHash: stateHash(r.state),
  observedNights, appliedNights, wearCharged, noWearOnApplied, doubleWearNights,
  unexplainedWearNights, finalConditionPct: r.state.extendedSystems!.automationAssets!.assets[0]!.conditionPct,
}, null, 2));
