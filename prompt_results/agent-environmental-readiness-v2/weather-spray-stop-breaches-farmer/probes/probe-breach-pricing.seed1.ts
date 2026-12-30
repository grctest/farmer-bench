/**
 * Fixed-seed breach-pricing probe (prompt 53 stage 3): does working through a
 * spray stop cutoff actually settle a cash penalty, a violation record and an
 * inspection fine, and does a compliant pass stay clean?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-breach-pricing.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { applySprayWorkOrder } from '../../../../src/farmbench/engine/crop-operations.ts';
import {
  recordSprayStopBreachViolations,
  sweepComplianceFilings,
} from '../../../../src/farmbench/engine/compliance.ts';
import { inspectionLotteryNight } from '../../../../src/farmbench/engine/finance/compliance-night.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

const baseState = withClock(session.run.state, 111);
const sprayArgs = {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
};

async function bookOrder(stopRule: { windKphMax?: number; rainRisk?: number } | undefined) {
  const booked = createSession({ ...run, state: baseState });
  const res = await invokeTool(booked, 'spray_field', {
    ...sprayArgs,
    ...(stopRule === undefined ? {} : { stopRule }),
  });
  const state = booked.run.state;
  const order = state.workOrders.at(-1);
  if (order === undefined) throw new Error('no spray order created');
  return { createCode: res.code, state, order };
}

// --- breached pass -------------------------------------------------------
const breached = await bookOrder({ windKphMax: 10, rainRisk: 0 });
const completedOrder = { ...breached.order, status: 'complete' as const };
const cashBefore = breached.state.finance.cashCents;
const violationsBefore =
  breached.state.extendedSystems?.compliance?.violations?.length ?? 0;
const settled = applySprayWorkOrder(
  breached.state,
  completedOrder,
  breached.order.effectData as never,
  breached.state.clock,
  SEED,
);
const stopNotice = settled.notices.filter(
  (notice) => notice.code === 'SPRAY_STOP_BREACH',
);
const cashAfter = settled.finance.cashCents;
const stopEntries = settled.ledger.postings
  .slice(breached.state.ledger.postings.length)
  .map((posting) => ({
    memo: posting.memo,
    lines: posting.entries.map((entry) => ({
      account: entry.accountId,
      direction: entry.direction,
      amountCents: entry.amountCents,
    })),
  }));

// Convert the notice to a `spray_stop_breach` violation at the Night sweep.
const nightClock = { ...breached.state.clock, phase: 'night' as const };
const swept = sweepComplianceFilings(settled, nightClock, false);
const sweptKinds = (swept.extendedSystems?.compliance?.violations ?? [])
  .slice(violationsBefore)
  .map((violation) => ({ kind: violation.kind, day: violation.day }));

// Nightly inspection lottery at probability 1 so the fine is deterministic.
const inspected = inspectionLotteryNight(swept, {
  clock: nightClock,
  seed: SEED,
  inspectionProbability: 1,
});
const fineNotices = inspected.notices.filter(
  (notice) => notice.code === 'INSPECTION_FINE',
);
const cashAfterInspection = inspected.finance.cashCents;

out.breached = {
  createCode: breached.createCode,
  stopNotice: stopNotice.map((notice) => ({
    code: notice.code,
    message: notice.message,
  })),
  cashBefore,
  cashAfterStop: cashAfter,
  stopPenaltyCents: cashBefore - cashAfter,
  ledgerEntries: stopEntries,
  violationsAfterSettlement: (
    settled.extendedSystems?.compliance?.violations ?? []
  )
    .slice(violationsBefore)
    .map((violation) => violation.kind),
  violationsAfterSweep: sweptKinds,
  inspectionFineNotices: fineNotices.map((notice) => notice.message),
  fineCents: cashAfterInspection - cashAfter,
  cashAfterInspection,
};

// --- compliant pass (cutoff not exceeded) --------------------------------
const compliant = await bookOrder({ windKphMax: 100, rainRisk: 100 });
const compliantOrder = { ...compliant.order, status: 'complete' as const };
const compliantSettled = applySprayWorkOrder(
  compliant.state,
  compliantOrder,
  compliant.order.effectData as never,
  compliant.state.clock,
  SEED,
);
out.compliant = {
  createCode: compliant.createCode,
  stopBreachNotices: compliantSettled.notices.filter(
    (notice) => notice.code === 'SPRAY_STOP_BREACH',
  ).length,
  violationsAdded: (
    compliantSettled.extendedSystems?.compliance?.violations ?? []
  ).length - (compliant.state.extendedSystems?.compliance?.violations?.length ?? 0),
  ledgerDeltaCents:
    compliant.state.finance.cashCents - compliantSettled.finance.cashCents,
};

console.log(JSON.stringify(out, null, 2));
