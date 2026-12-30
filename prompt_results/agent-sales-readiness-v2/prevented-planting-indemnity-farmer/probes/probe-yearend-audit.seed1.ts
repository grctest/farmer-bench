/**
 * Fixed-seed probe: does a legitimate prevented-planting year trip the year-end
 * crop-insurance fraud audit ("no acres planted") on the same policy?
 * Run: bun prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer/probes/probe-yearend-audit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';
import { insuranceSettlementNight } from '../../../../src/farmbench/engine/finance/insurance-night.ts';
import { settlementSweepsNight } from '../../../../src/farmbench/engine/finance/lending-night.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const catalog = run.catalog;
type InvokeResult = { code: string; state: FarmState; data: unknown };
function invoke(name: string, state: FarmState, args: Record<string, unknown>): InvokeResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as InvokeResult;
}
function at(state: FarmState, day: number, phase: 'morning' | 'afternoon' | 'evening' | 'night'): FarmState {
  const idx = { morning: 0, afternoon: 1, evening: 2, night: 3 }[phase];
  return { ...state, clock: { ...state.clock, day, phase, ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + idx } };
}

let state = run.state;
const totalAcres = state.fields.reduce((t, f) => t + Math.max(0, f.acres ?? 0), 0);
const insuredAcres = Math.max(1, Math.floor(totalAcres));
state = invoke('enroll_insurance', state, {
  crop: 'corn', coverageLevel: 0.8, insuredAcres,
  fields: state.fields.slice(0, 1).map((f) => f.id),
}).state;
state = invoke('file_acreage_report', state, { crop: 'corn', filedAcres: insuredAcres }).state;
state = invoke('arm_disaster_campaign', state, { eventId: 'drought', startDay: 40 }).state;
state = at(state, 41, 'morning');
const claim = invoke('claim_prevented_planting', state, {
  policyId: 'POL-1', eventId: 'drought', acres: insuredAcres,
});
state = claim.state;
const day = Number((claim.data as Record<string, unknown>).settlementDay) || 93;
const settled = settlementSweepsNight(at(state, day, 'night'), {
  clock: at(state, day, 'night').clock, seed: SEED, inspectionProbability: 0,
});
const yearEnd = at(settled, 365, 'night');
const audited = insuranceSettlementNight(yearEnd, {
  clock: yearEnd.clock, seed: SEED, inspectionProbability: 0,
});
const out = {
  claimCode: claim.code,
  indemnity: (claim.data as Record<string, unknown>).indemnityCents,
  cashAfterSettlement: settled.finance.cashCents,
  yearEndNotices: audited.notices
    .filter((n) => n.code.startsWith('INSURANCE'))
    .map((n) => ({ code: n.code, message: n.message })),
  policySettledYear: audited.insurance?.policies?.[0]?.settledYear,
};
console.log(JSON.stringify(out, null, 2));
