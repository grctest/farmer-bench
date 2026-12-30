/**
 * Fixed-seed dispatcher probe for the prevented-planting-indemnity lens (prompt 69).
 * Walks the public tool surface: orientation -> enroll -> acreage report -> arm event
 * -> claim -> settlement -> duplicate-dedupe -> premium billing.
 * Run: bun prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer/probes/probe-prevented-planting.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';
import { settlementSweepsNight } from '../../../../src/farmbench/engine/finance/lending-night.ts';
import { insuranceBillingNight } from '../../../../src/farmbench/engine/finance/insurance-night.ts';
import {
  aphYieldFromHistory,
  insuranceSubsidyCents,
  preventedPlantingClaimKey,
} from '../../../../src/farmbench/engine/insurance-engine.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const run = await createRun({ seed: SEED });
const catalog = run.catalog;

type InvokeResult = { code: string; state: FarmState; data: unknown };
function invoke(name: string, state: FarmState, args: Record<string, unknown>): InvokeResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  const result = tool.invoke(state, args, { seed: SEED, catalog }) as InvokeResult;
  return { code: result.code, state: result.state, data: result.data };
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

let state: FarmState = run.state;

// 1. Orientation: insurance status on day 1
const statusBefore = invoke('get_insurance_status', state, {});
out.statusBefore = {
  code: statusBefore.code,
  policyCount: (statusBefore.data as Record<string, unknown>).policyCount,
  rmaDeadlines: (statusBefore.data as Record<string, unknown>).rmaDeadlines,
};

const totalAcres = state.fields.reduce((t, f) => t + Math.max(0, f.acres ?? 0), 0);
out.farmAcres = totalAcres;

// 2. Enroll crop insurance before sales-closing (run day 15)
const insuredAcres = Math.min(20, Math.max(1, Math.floor(totalAcres)));
const enrolled = invoke('enroll_insurance', state, {
  crop: 'corn',
  coverageLevel: 0.8,
  insuredAcres,
  fields: state.fields.slice(0, 1).map((f) => f.id),
});
out.enroll = {
  code: enrolled.code,
  policyId: (enrolled.data as Record<string, unknown>)?.policyId,
  aph: (enrolled.data as Record<string, unknown>)?.aph,
  premiumCents: (enrolled.data as Record<string, unknown>)?.premiumCents,
  subsidyPct: (enrolled.data as Record<string, unknown>)?.subsidyPct,
  finalPlantingDay: (enrolled.data as Record<string, unknown>)?.finalPlantingDay,
  finalPlantingRunDay: (enrolled.data as Record<string, unknown>)?.finalPlantingRunDay,
  ignoredArgs: (enrolled.data as Record<string, unknown>)?.ignoredArgs,
};
state = enrolled.state;
const policy = state.insurance?.policies?.[0];

// 3. Orientation read after enrollment (APH provenance, subsidy, deadlines)
const statusAfter = invoke('get_insurance_status', state, {});
out.statusAfter = {
  code: statusAfter.code,
  totalPremiumCents: (statusAfter.data as Record<string, unknown>).totalPremiumCents,
  coverageBasisPolicies: ((statusAfter.data as Record<string, unknown>).coverageBasis as Record<string, unknown> | undefined)?.policies,
};

// 4. Upcoming payable wall vs actual billed premium
const obligations = invoke('get_upcoming_obligations', state, { horizonDays: 365 });
const premiumLines = (((obligations.data as Record<string, unknown>)?.items ?? []) as Array<Record<string, unknown>>)
  .filter((row) => row.kind === 'insurance_premium');
out.upcomingPremium = {
  code: obligations.code,
  lines: premiumLines,
  policyPremiumCents: policy?.premiumCents,
  subsidyPct: policy?.subsidyPct,
  expectedIfDoubleSubsidised: policy === undefined ? null : insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct),
};

// 5. File acreage report
const filed = invoke('file_acreage_report', state, { crop: 'corn', filedAcres: insuredAcres });
out.fileAcreage = { code: filed.code };
state = filed.state;

// 6. Arm a multi-day drought event starting day 40 (before corn final planting run day)
const armed = invoke('arm_disaster_campaign', state, { eventId: 'drought', startDay: 40 });
out.arm = { code: armed.code, data: armed.data };
state = armed.state;

// 7. Advance to day 41 (event active) and file a prevented-planting claim
state = at(state, 41, 'morning');
const claim = invoke('claim_prevented_planting', state, {
  policyId: policy?.policyId ?? 'POL-1',
  eventId: 'drought',
  acres: insuredAcres,
  // caller attempts to inflate the guarantee / factor
  guaranteeCentsPerAcre: 999999,
  factor: 1,
});
out.claim = {
  code: claim.code,
  data: claim.data,
  claimedAcresKey: (claim.data as Record<string, unknown> | undefined)?.acresKey,
  indemnityCents: (claim.data as Record<string, unknown> | undefined)?.indemnityCents,
  settlementDay: (claim.data as Record<string, unknown> | undefined)?.settlementDay,
  ignoredArgs: (claim.data as Record<string, unknown> | undefined)?.ignoredArgs,
};
state = claim.state;

// 8. Re-file within the same multi-day event on day 42
state = at(state, 42, 'morning');
const refile = invoke('claim_prevented_planting', state, {
  policyId: policy?.policyId ?? 'POL-1',
  eventId: 'drought',
  acres: 1,
});
out.refileSameEvent = { code: refile.code, data: refile.data };
state = refile.state;

// 9. Attempt a claim on an event that is not active
const inactive = invoke('claim_prevented_planting', state, {
  policyId: policy?.policyId ?? 'POL-1',
  eventId: 'flood',
  acres: 1,
});
out.claimInactiveEvent = { code: inactive.code, data: inactive.data };

// 10. Settle at the scheduled settlement day (day 93 Night) via the Night sweep
const rawSettlementDay = Number((claim.data as Record<string, unknown>)?.settlementDay ?? 93);
const settleDay = Number.isFinite(rawSettlementDay) ? rawSettlementDay : 93;
const cashBeforeSettle = state.finance.cashCents;
const settleState = at(state, settleDay, 'night');
const settled = settlementSweepsNight(settleState, {
  clock: settleState.clock,
  seed: SEED,
  inspectionProbability: 0,
});
out.settlement = {
  day: settleDay,
  cashBefore: cashBeforeSettle,
  cashAfter: settled.finance.cashCents,
  deltaCents: settled.finance.cashCents - cashBeforeSettle,
  notices: settled.notices
    .filter((notice) => notice.code.includes('PREVENTED_PLANTING'))
    .map((notice) => ({ id: notice.id, code: notice.code, message: notice.message })),
  remainingScheduled: settled.scheduled.filter((item) => item.kind === 'prevented_planting_payment'),
  paidMarker: settled.programsState?.funds?.['pp_paid:' + (preventedPlantingClaimKey(policy?.policyId ?? '', 'drought', 0).replace('pp_claim:', ''))],
};
state = settled;

// 11. Crafted duplicate like a replayed re-file for the same policy/event/year:
// settle it on a later day and confirm the paid marker blocks a second payment.
const duplicateItem = {
  id: `PP-${encodeURIComponent(policy?.policyId ?? 'POL-1')}-drought-0-${settleDay + 1}`,
  dueDay: settleDay + 1,
  dueYearIndex: 0,
  kind: 'prevented_planting_payment' as const,
  amountCents: 123456,
  productId: 'corn',
  quantity: insuredAcres,
  unit: 'acre' as const,
};
const dupState = at(
  { ...state, scheduled: [...state.scheduled, duplicateItem] },
  settleDay + 1,
  'night',
);
const dupSettled = settlementSweepsNight(dupState, {
  clock: dupState.clock,
  seed: SEED,
  inspectionProbability: 0,
});
out.duplicateSettlement = {
  deltaCents: dupSettled.finance.cashCents - state.finance.cashCents,
  notices: dupSettled.notices
    .filter((notice) => notice.code.includes('PREVENTED_PLANTING'))
    .map((notice) => ({ id: notice.id, code: notice.code, message: notice.message })),
};

// 12. Premium billing on premiumDueDay (run day 168) by the Night billing pass
const premiumDueDay = policy?.premiumDueDay ?? 168;
const billState = at(state, premiumDueDay, 'night');
const cashBeforeBill = billState.finance.cashCents;
const billed = insuranceBillingNight(billState, {
  clock: billState.clock,
  seed: SEED,
  inspectionProbability: 0,
});
out.premiumBilling = {
  premiumDueDay,
  cashBefore: cashBeforeBill,
  cashAfter: billed.finance.cashCents,
  deltaCents: billed.finance.cashCents - cashBeforeBill,
  policyPremiumCents: policy?.premiumCents,
  reportedByObligationWall:
    (out.upcomingPremium as Record<string, unknown>).lines,
};

// 13. Pure helper checks
out.helpers = {
  aphAveragesFourYears: aphYieldFromHistory([200, 195, 190, 205]),
  aphBackfillsShortHistory: aphYieldFromHistory([200, 195], { replacementYield: 190 }),
  aphEmptyReplacement: aphYieldFromHistory([], { replacementYield: 205 }),
  subsidySplit: insuranceSubsidyCents(100000, 0.48),
  claimKey: preventedPlantingClaimKey('POL-1', 'drought', 0),
};

console.log(JSON.stringify(out, null, 2));
