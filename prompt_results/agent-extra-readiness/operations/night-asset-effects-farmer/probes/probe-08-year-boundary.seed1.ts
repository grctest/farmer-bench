/**
 * Seed-1 year-boundary probe. Moves a purchased+rule-bound auto_feeder to the
 * day-365 clock and crosses into year 1, checking one effect + one wear on
 * each Night and the annual maintenance stamp across the boundary.
 */
import { createRun, endPhase } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { chargeAutomationAnnualMaintenance } from '../../../../../src/farmbench/engine/automation-assets.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'buy_automation', { assetKind: 'auto_feeder', linkedId: 'H-001' });
const assetId = session.run.state.extendedSystems!.automationAssets!.assets[0]!.id;
await invokeTool(session, 'set_automation', { ruleId: 'R-feed', ruleType: 'auto_feeder', herdId: 'H-001', assetId });

let r = session.run;
r = {
  ...r,
  state: {
    ...r.state,
    clock: { yearIndex: 0, day: 365, phase: 'morning', ticks: 1456 },
  },
};
const step = async (label: string) => {
  for (let p = 0; p < 4; p++) r = endPhase(r);
  const s = r.state;
  const a = s.extendedSystems!.automationAssets!.assets[0]!;
  const last = s.extendedSystems?.lastAutomationNight;
  const ex = last?.executions.find((e) => e.ruleId === 'R-feed');
  const maint = s.notices.filter((n) => n.code === 'AUTOMATION_MAINTENANCE').slice(-1)[0];
  console.log(label, 'clock', JSON.stringify(s.clock), 'cond', a.conditionPct,
    'applied', ex?.applied, 'lastNightDay', last?.day, 'lastMaint', a.lastMaintenanceYearIndex,
    'maintNotice', maint?.message ?? null);
};
console.log('start clock', JSON.stringify(r.state.clock));
await step('cross-day365');
await step('cross-year1-day1');

// Idempotency: charge the same year a second time and confirm no new posting.
const before = r.state.ledger.postings.filter((p) => p.memo === 'Automation annual maintenance').length;
const again = chargeAutomationAnnualMaintenance(r.state, r.state.clock);
const after = again.ledger.postings.filter((p) => p.memo === 'Automation annual maintenance').length;
console.log('annual maintenance postings before/after replay:', before, after);
