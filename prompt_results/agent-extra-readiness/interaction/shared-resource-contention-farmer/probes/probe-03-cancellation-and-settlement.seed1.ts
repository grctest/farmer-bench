/**
 * Fixed-seed (seed=1) probe: is the 25% cancellation penalty applied
 * uniformly to bookings from two different enterprise field blocks, does
 * cancelling release the crew-days, and what happens to the weekly pool once
 * a booking settles inside the same week?
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/shared-resource-contention-farmer/probes/probe-03-cancellation-and-settlement.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

async function marketWeek(service: string, weekIndex: number) {
  const env = await invokeTool(session, 'get_contractor_market', {});
  const row = ((env.data as any).quotes as any[]).find((q) => q.service === service);
  const w = row?.weeks?.[weekIndex];
  return w === undefined
    ? null
    : {
        weekIndex: w.weekIndex,
        seededBookedCrewDays: w.seededBookedCrewDays,
        bookedCrewDays: w.bookedCrewDays,
        remainingCapacityPct: w.remainingCapacityPct,
        availableCrewDays: w.availableCrewDays,
        quotedRateCents: w.quotedRateCents,
      };
}
function contractorScore(): number {
  return (session.run.state as any).reputation?.counterparties?.contractor?.score ?? 50;
}
function cash(): number {
  return session.run.state.finance.cashCents;
}

// Two enterprise field blocks: F-001 (40a) and a leased F-002 (35a).
const lease = await invokeTool(session, 'create_lease', { parcelId: 'crp_ready_strip_35' });
const secondField = (lease.data as any)?.fieldId as string;

const report: Record<string, unknown> = {
  seed,
  enterpriseFields: { F001: 40, [secondField]: 35 },
  baseline: { week0: await marketWeek('till', 0), cashCents: cash() },
};

// Same-week bookings from each enterprise (40a and 35a -> 4 crew-days each).
const bookA = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-001', startDay: 3, endDay: 5, bookOnly: true,
});
const bookB = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: secondField, startDay: 3, endDay: 5, bookOnly: true,
});
report['bookings'] = {
  enterpriseA: {
    code: bookA.code,
    bookingId: (bookA.data as any)?.bookingId,
    lockedCostCents: (bookA.data as any)?.lockedCostCents,
    advertisedPenaltyCents: (bookA.data as any)?.cancellationPenaltyCents,
    cancellationPct: (bookA.data as any)?.cancellationPct,
  },
  enterpriseB: {
    code: bookB.code,
    bookingId: (bookB.data as any)?.bookingId,
    lockedCostCents: (bookB.data as any)?.lockedCostCents,
    advertisedPenaltyCents: (bookB.data as any)?.cancellationPenaltyCents,
    cancellationPct: (bookB.data as any)?.cancellationPct,
  },
  week0AfterBookings: await marketWeek('till', 0),
  cashAfterBookings: cash(),
};

const cashBeforeCancel = cash();
const cancelA = await invokeTool(session, 'cancel_contractor_booking', {
  bookingId: (bookA.data as any)?.bookingId,
});
const cancelB = await invokeTool(session, 'cancel_contractor_booking', {
  bookingId: (bookB.data as any)?.bookingId,
});
const cashAfterCancel = cash();
report['cancellations'] = {
  enterpriseA: { code: cancelA.code, data: cancelA.data },
  enterpriseB: { code: cancelB.code, data: cancelB.data },
  cashDeltaCents: cashAfterCancel - cashBeforeCancel,
  expectedPenaltySumCents:
    ((cancelA.data as any)?.penaltyCents ?? 0) + ((cancelB.data as any)?.penaltyCents ?? 0),
  week0AfterCancel: await marketWeek('till', 0),
  reCancelSameId: await invokeTool(session, 'cancel_contractor_booking', {
    bookingId: (bookA.data as any)?.bookingId,
  }).then((env) => ({ code: env.code, data: env.data })),
};

// Settlement + mid-week release: book a 40a till for day 3 of week 0, then
// advance three days (day 1 -> day 4) so the Night pass settles it on day 4.
const settleBook = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-001', startDay: 3, endDay: 3, bookOnly: true,
});
const beforeSettle = {
  cashCents: cash(),
  score: contractorScore(),
  week0: await marketWeek('till', 0),
};
const advanceResults: string[] = [];
for (let day = 0; day < 3; day += 1) {
  const step = await invokeTool(session, 'advance_one_day', {});
  advanceResults.push(`${step.code}@day${(session.run.state as any).clock.day}`);
}
const settledNotices = (session.run.state as any).notices
  .filter((n: any) => n.code.startsWith('CONTRACTOR_BOOKING'))
  .map((n: any) => ({ code: n.code, message: n.message }));
const afterSettle = {
  day: (session.run.state as any).clock.day,
  cashCents: cash(),
  score: contractorScore(),
  week0: await marketWeek('till', 0),
  scheduledContractorBookings: (session.run.state as any).scheduled
    .filter((item: any) => item.kind === 'contractor_booking')
    .map((item: any) => item.id),
};
// Rebook inside the same week after settlement: this is the stale-availability
// release the weekly pool does not prevent.
const rebook = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-001', startDay: 5, endDay: 5, bookOnly: true,
});
report['settlementAndWeeklyRelease'] = {
  booking: {
    code: settleBook.code,
    bookingId: (settleBook.data as any)?.bookingId,
    lockedCostCents: (settleBook.data as any)?.lockedCostCents,
  },
  beforeSettle,
  advanceResults,
  settledNotices,
  afterSettle,
  sameWeekRebookAfterSettlement: {
    code: rebook.code,
    crewDays: (rebook.data as any)?.crewDays ?? null,
    lockedCostCents: (rebook.data as any)?.lockedCostCents ?? null,
    week0After: await marketWeek('till', 0),
  },
};

console.log(JSON.stringify(report, null, 2));
