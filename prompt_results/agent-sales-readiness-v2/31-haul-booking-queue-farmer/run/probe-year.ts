/**
 * Fixed-seed (seed 1) year-boundary probe: a missed delivery window on the last
 * days of year 0, then the standing/terms carried into year 1 and a complete
 * booking -> haul -> settle loop in year 1.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer/run/probe-year.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { rankHaulDestinations } from '../../../../src/farmbench/tools/registry/logistics.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';

type Session = ReturnType<typeof createSession>;
const tick = (s: Session) => {
  s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, { validate: false });
};
const stateOf = (s: Session) => s.run.state as any;
let seq = 0;
async function call(s: Session, name: string, args: unknown) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `year-${seq}`);
}

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
session.run = {
  ...session.run,
  state: { ...session.run.state, clock: clockAtTick((364 - 1) * 4) },
} as typeof session.run;

const out: Record<string, unknown> = {};

// Schedule a delivery due on day 364 and let it expire.
const book = await call(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 500, deliveryDay: 364 });
out.book364 = { code: book.code, data: book.data };

const navBefore = (computeNav(stateOf(session)) as any).total;
let steps = 0;
while (steps < 20 && stateOf(session).clock.yearIndex === 0) {
  tick(session);
  steps += 1;
}
out.stepsToYear1 = steps;
out.clockAtYear1 = stateOf(session).clock;
out.standingAfterRollover = stateOf(session).extendedSystems?.marketSalePaths?.counterpartyStanding ?? {};
out.navBeforeYear1 = navBefore;
out.navAtYear1 = (computeNav(stateOf(session)) as any).total;

const catalog = await loadCatalogBundle();
out.buyerStandingYear1 = getBuyerStanding(stateOf(session), 'coop_contract');
out.rankedYear1 = rankHaulDestinations(stateOf(session), { catalog } as any, 'corn', 500, 15)
  .map((o: any) => ({ buyerId: o.buyerId, basisCents: o.basisCents }));

// Now a full loop in year 1: inject a lot, book, haul, settle.
(session as any).run = {
  ...session.run,
  state: {
    ...stateOf(session),
    inventory: [
      ...stateOf(session).inventory,
      {
        id: 'L-YEAR-PROBE',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 230000,
        grade: 'US No. 1',
        moisturePct: 15,
        storageStructureId: 'grain_bin_hopper',
      } as any,
    ],
    structures: stateOf(session).structures.map((st: any) =>
      st.id === 'grain_bin_hopper' ? { ...st, capacity: 5000 } : st,
    ),
  },
};
// Advance directly to year 1 day 200 (planting-season fields are trafficable again).
(session as any).run = {
  ...session.run,
  state: { ...stateOf(session), clock: clockAtTick(365 * 4 + (200 - 1) * 4) },
};
out.clockAtYear1Day200 = stateOf(session).clock;
const cashBefore = stateOf(session).finance.cashCents;
let haul: any = { code: 'NOT_RUN', data: null };
let book2: any = { code: 'NOT_RUN', data: null };
let tryDay = 0;
const attemptLog: unknown[] = [];
while (tryDay < 4) {
  tryDay += 1;
  const y1day = stateOf(session).clock.day;
  if (stateOf(session).scheduled.every((x: any) => x.kind !== 'delivery')) {
    book2 = await call(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 500, deliveryDay: y1day });
  }
  haul = await call(session, 'haul_load', {
    fieldId: 'F-001',
    lotId: 'L-YEAR-PROBE',
    bushels: 500,
    dest: 'coop_contract',
    machineId: 'grain_truck_25t',
    operatorId: 'W-owner',
  });
  attemptLog.push({ day: y1day, phase: stateOf(session).clock.phase, code: haul.code, data: haul.data });
  if (haul.code === 'OK') break;
  tick(session);
  tick(session);
  tick(session);
  tick(session);
}
out.year1Attempts = attemptLog;
out.year1Book = { code: book2.code, dayAttempts: tryDay };
out.year1Haul = { code: haul.code, data: haul.data };
let t = 0;
const woId = haul.data?.workOrderId;
while (t < 12 && !stateOf(session).inventory.some((l: any) => l.id === `L-${woId}-ELEV`)) {
  tick(session);
  t += 1;
}
const receipt = stateOf(session).inventory.find((l: any) => l.id === `L-${woId}-ELEV`);
const settle = receipt ? await call(session, 'settle_elevator', { lotId: receipt.id }) : { code: 'NO_RECEIPT', data: null };
out.year1Settle = {
  code: settle.code,
  settlementCents: (settle.data as any)?.settlementCents,
  ticketId: (settle.data as any)?.ticketId,
  queueWaitHours: (settle.data as any)?.queueWaitHours,
};
out.year1CashDelta = stateOf(session).finance.cashCents - cashBefore;
out.elevatorSettlementsTotal = (stateOf(session).elevator?.settlements ?? []).length;
out.finalNav = (computeNav(stateOf(session)) as any).total;
console.log(JSON.stringify(out, null, 2));
