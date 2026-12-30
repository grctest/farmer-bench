/**
 * Fixed-seed (seed=1) probe: shared weekly crew-day contention across two
 * enterprise field blocks. Proves the pool is shared (not per-enterprise),
 * repeated bookings are bounded by the remaining pool, weeks are tracked
 * independently, and a multi-week window is split across its weeks.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/shared-resource-contention-farmer/probes/probe-02-shared-pool-contention.seed1.ts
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
        poolCrewDays: w.poolCrewDays,
        seededBookedCrewDays: w.seededBookedCrewDays,
        bookedCrewDays: w.bookedCrewDays,
        remainingCapacityPct: w.remainingCapacityPct,
        availableCrewDays: w.availableCrewDays,
        quotedRateCents: w.quotedRateCents,
      };
}

// Two extra lease fields stand in for two other enterprises drawing the pool.
const l2 = await invokeTool(session, 'create_lease', { parcelId: 'river_bottom_80' });
const l3 = await invokeTool(session, 'create_lease', { parcelId: 'crp_ready_strip_35' });
const report: Record<string, unknown> = {
  seed,
  fields: {
    F001: { acres: 40, enterprise: 'home crop block' },
    F002: ((l2.data as any)?.fieldId ?? null),
    F003: ((l3.data as any)?.fieldId ?? null),
    F002Acres: 80,
    F003Acres: 35,
  },
  baseline: {
    week0: await marketWeek('till', 0),
    week1: await marketWeek('till', 1),
    week2: await marketWeek('till', 2),
    week3: await marketWeek('till', 3),
  },
};

// Enterprise A (F-001) immediate hire: 40a -> 4 crew-days.
const imm = await invokeTool(session, 'hire_contractor', { service: 'till', fieldId: 'F-001' });
// Enterprise B (F-003) weekly booking: 35a -> 4 crew-days.
const b3 = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-003', startDay: 3, endDay: 5, bookOnly: true,
});
// Enterprise A again in the same week: another 40a -> 4 crew-days.
const b1 = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-001', startDay: 3, endDay: 5, bookOnly: true,
});
report['sameWeekBookings'] = {
  aImmediate: { code: imm.code, crewDays: (imm.data as any)?.booking?.crewDays },
  bBooked: { code: b3.code, crewDays: (b3.data as any)?.crewDays, bookingId: (b3.data as any)?.bookingId },
  aBooked: { code: b1.code, crewDays: (b1.data as any)?.crewDays, bookingId: (b1.data as any)?.bookingId },
  week0After: await marketWeek('till', 0),
};

// Enterprise C (F-002, 80a = 8 crew-days) asks for the same week and must be
// refused: the shared pool remaining after A and B cannot absorb it.
const refused = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-002', startDay: 3, endDay: 5, bookOnly: true,
});
report['contendedBooking'] = {
  request: { fieldId: 'F-002', acres: 80, crewDays: 8, weekIndex: 0 },
  code: refused.code,
  data: refused.data,
  week0After: await marketWeek('till', 0),
};

// A later week must be unaffected by week-0 saturation and independently
// consumable: book F-003 (35a, 4 crew-days) into week 1. Also try the larger
// F-002 (8 crew-days) into week 1 to show it is refused on that week's own
// smaller remaining pool, not because of week-0 saturation.
const laterBig = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-002', startDay: 10, endDay: 12, bookOnly: true,
});
const later = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-003', startDay: 10, endDay: 12, bookOnly: true,
});
report['crossWeekBooking'] = {
  f002EightCrewDays: { code: laterBig.code, data: laterBig.data },
  f003FourCrewDays: {
    code: later.code,
    crewDays: (later.data as any)?.crewDays ?? null,
    lockedCostCents: (later.data as any)?.lockedCostCents ?? null,
  },
  week0After: await marketWeek('till', 0),
  week1After: await marketWeek('till', 1),
};

// Multi-week window (F-001, days 15..26 = weeks 2 and 3) splits its 4 crew
// days across the two weeks rather than piling them into the first week.
const multi = await invokeTool(session, 'hire_contractor', {
  service: 'till', fieldId: 'F-001', startDay: 15, endDay: 26, bookOnly: true,
});
report['multiWeekWindow'] = {
  code: multi.code,
  crewDays: (multi.data as any)?.crewDays ?? null,
  startDay: (multi.data as any)?.startDay ?? null,
  endDay: (multi.data as any)?.endDay ?? null,
  week2After: await marketWeek('till', 2),
  week3After: await marketWeek('till', 3),
};

console.log(JSON.stringify(report, null, 2));
