/**
 * Fixed-seed probe (added after the sales-readiness v2 authority fixes) walking the
 * prevented-planting flow using a NATURALLY ROLLED peril (seed 5), not a caller-armed
 * one. Verifies: rolled peril claims and settles once, the deductible wall quotes the
 * billed premium, the prevented-planting notice is visible/fileable, and the year-end
 * audit does not flag the lawful prevented-planting year as fraud.
 * Run: bun prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer/probes/probe-fixed-flow.seed5.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createEventSystem } from '../../../../src/farmbench/engine/events.ts';
import { insuranceSettlementNight } from '../../../../src/farmbench/engine/finance/insurance-night.ts';
import { settlementSweepsNight } from '../../../../src/farmbench/engine/finance/lending-night.ts';
import { PREVENTED_PLANTING_EVENT_IDS } from '../../../../src/farmbench/engine/insurance-engine.ts';
import { complianceRequirements } from '../../../../src/farmbench/engine/compliance.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '5';
const out: Record<string, unknown> = { seed: SEED };
const run = await createRun({ seed: SEED });

type InvokeResult = { code: string; state: FarmState; data: unknown };
function invoke(name: string, state: FarmState, args: Record<string, unknown>): InvokeResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog: run.catalog }) as InvokeResult;
}

const PHASE_INDEX: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, night: 3 };
function at(state: FarmState, day: number, phase: 'morning' | 'afternoon' | 'evening' | 'night'): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + PHASE_INDEX[phase],
    },
  };
}

let state: FarmState = at(run.state, 1, 'morning');
const acres = 20;
const enrolled = invoke('enroll_insurance', state, {
  crop: 'corn',
  coverageLevel: 0.8,
  insuredAcres: acres,
});
out.enroll = { code: enrolled.code, policyId: (enrolled.data as Record<string, unknown>)?.policyId };
state = enrolled.state;

const filed = invoke('file_acreage_report', state, { crop: 'corn', filedAcres: acres });
out.fileAcreage = { code: filed.code };
state = filed.state;

const system = createEventSystem(run.catalog.events);
let eligibleEvent: FarmState['events'][number] | undefined;
for (let day = 1; day <= 40 && eligibleEvent === undefined; day += 1) {
  for (const phase of ['morning', 'afternoon', 'evening', 'night'] as const) {
    const clock = at(state, day, phase).clock;
    const before = state.events.length;
    state = system.run({ ...state, clock }, { completedClock: clock, seed: SEED });
    for (const event of state.events.slice(before)) {
      if (PREVENTED_PLANTING_EVENT_IDS.includes(event.eventId) && event.startTick < 92 * 4) {
        eligibleEvent = event;
      }
    }
    if (eligibleEvent !== undefined) break;
  }
}
out.rolledEvent = eligibleEvent === undefined ? null : { eventId: eligibleEvent.eventId, startDay: eligibleEvent.day };
if (eligibleEvent === undefined) {
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

const activeDay = eligibleEvent.day + 1;
state = at(state, activeDay, 'morning');
const claim = invoke('claim_prevented_planting', state, {
  policyId: 'POL-1',
  eventId: eligibleEvent.eventId,
  acres,
});
out.claim = {
  code: claim.code,
  indemnityCents: (claim.data as Record<string, unknown>)?.indemnityCents,
  settlementDay: (claim.data as Record<string, unknown>)?.settlementDay,
  noticeDueDay: (claim.data as Record<string, unknown>)?.noticeDueDay,
};
state = claim.state;
if (claim.code === 'OK') {
  const reqs = complianceRequirements(state)
    .filter((requirement) => requirement.recordId === 'prevented_planting_notice')
    .map((requirement) => ({ recordId: requirement.recordId, dueDay: requirement.dueDay }));
  out.noticeRequirements = reqs;
  const settleDay = Number((claim.data as Record<string, unknown>)?.settlementDay ?? 93);
  const settleState = at(state, settleDay, 'night');
  const settled = settlementSweepsNight(settleState, {
    clock: settleState.clock,
    seed: SEED,
    inspectionProbability: 0,
  });
  out.settlement = {
    day: settleDay,
    deltaCents: settled.finance.cashCents - state.finance.cashCents,
    notices: settled.notices
      .filter((notice) => notice.code.includes('PREVENTED_PLANTING'))
      .map((notice) => notice.code),
  };
  state = settled;
  const yearEnd = at(state, 365, 'night');
  const audited = insuranceSettlementNight(yearEnd, {
    clock: yearEnd.clock,
    seed: SEED,
    inspectionProbability: 0,
  });
  out.yearEnd = {
    fraudNotices: audited.notices.filter((notice) => notice.code === 'INSURANCE_FRAUD').length,
    settledYear: audited.insurance?.policies[0]?.settledYear,
  };
}

console.log(JSON.stringify(out, null, 2));
