/**
 * Fixed-seed (seed 1) co-op patronage dispatcher probe.
 *
 * Exercises the public tool surface end-to-end on one 365-day crop year:
 *   1. orientation before membership (get_coop_status / get_observation)
 *   2. join_coop (membership share, equity, NAV haircut)
 *   3. engine capital call issued on day 30, settled on day 44
 *   4. deliver_to_coop of a conforming bushel lot (records delivered bushels)
 *   5. day-365 Night pass posts the patronage split (half cash, half equity)
 *   6. NAV haircut re-valued, taxable income includes patronage
 *   7. record_coop_failure + Night writes equity down to zero
 *
 * Documented preconditions:
 *   - seed '1' (deterministic).
 *   - the clock jumps directly to the evening of the day under test instead of
 *     ticking all 1,460 phases (each tick is ~1.1s); the finance Night path is
 *     purely day-keyed, so every tested day reaches its real Night systems.
 *   - one harvested corn lot (5,000 bu, 14% moisture) is injected on day 360
 *     so the co-op delivery surface can be exercised without replaying the
 *     full agronomy cycle.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-season.ts
 */
import {
  createRun,
  endPhase,
} from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { taxableIncomeIncludingPatronageCents } from '../../../../src/farmbench/engine/finance/transfers-night.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `coop-${seq}`);
}
const stateOf = (s: Session) => s.run.state as any;
function setClock(s: Session, day: number, phaseIdx: number, yearIndex = 0) {
  const tick = yearIndex * 365 * 4 + (day - 1) * 4 + phaseIdx;
  s.run = {
    ...s.run,
    state: { ...stateOf(s), clock: clockAtTick(tick) },
  } as typeof s.run;
}
function tick(s: Session) {
  s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, {
    validate: false,
  });
}
function navSnapshot(s: Session) {
  const st = stateOf(s);
  const nav = computeNav(st);
  return {
    total: nav.total,
    cash: nav.cash,
    coopEquity: nav.coopEquity,
    ledgerCoopEquity: accountBalanceCents(st.ledger, 'coop_equity'),
    ledgerCoopPatronage: accountBalanceCents(st.ledger, 'coop_patronage'),
    cashCents: st.finance.cashCents,
    stateEquityCents: st.extendedSystems?.coop?.equityCents ?? 0,
    shares: st.extendedSystems?.coop?.membershipShares ?? 0,
    patronageTaxable: taxableIncomeIncludingPatronageCents(st),
  };
}

const result: Record<string, unknown> = { seed: '1' };

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);

result.start = navSnapshot(session);

// 1. Orientation before joining.
const statusBefore = await call(session, 'get_coop_status', {});
const obsBefore = await call(session, 'get_observation', {});
result.orientationBefore = {
  status: statusBefore.data,
  observationCoop: (obsBefore.data as any)?.coop ?? null,
  availableHasCoopTools: [
    'get_coop_status',
    'get_coop_equity',
    'join_coop',
    'coop_capital_call',
    'schedule_coop_capital_call',
    'record_coop_failure',
    'leave_coop',
    'pay_coop_call',
    'deliver_to_coop',
  ].map((name) => ({
    name,
    available: (statusBefore as any).availableTools?.includes(name) ?? null,
  })),
};

// 2. Join the co-op.
const join = await call(session, 'join_coop', {});
result.join = { code: join.code, data: join.data };
result.afterJoin = navSnapshot(session);
const statusAfterJoin = await call(session, 'get_coop_status', {});
result.statusAfterJoin = statusAfterJoin.data;
const equityProbe = await call(session, 'get_coop_equity', {
  equityCents: 999999,
  haircutPct: 0.99,
});
result.getCoopEquity = {
  code: equityProbe.code,
  data: equityProbe.data,
};
const equityPlain = await call(session, 'get_coop_equity', {});
result.getCoopEquityPlain = { code: equityPlain.code, data: equityPlain.data };

// 3. Engine capital call issued on day 30, settled on day 44.
setClock(session, 30, 3); // day 30 night
tick(session); // finance runs with completedClock day 30 night: scheduleEngineCoopCapitalCall
const callScheduled = stateOf(session).scheduled.filter(
  (item: any) => item.kind === 'coop_capital_call',
);
result.day30CallScheduled = callScheduled;
result.day30Night = navSnapshot(session);

setClock(session, 44, 3); // day 44 night
const cashBeforeCall = stateOf(session).finance.cashCents;
const equityBeforeCall = stateOf(session).extendedSystems?.coop?.equityCents;
tick(session); // finance runs with completedClock day 44 night: settleDueCoopCapitalCalls
const callAfterSettle = stateOf(session).scheduled.filter(
  (item: any) => item.kind === 'coop_capital_call',
);
result.day44CallSettlement = {
  callPostings: stateOf(session).ledger.postings
    .filter((p: any) => p.memo.startsWith('Co-op capital call'))
    .map((p: any) => ({ memo: p.memo, entries: p.entries })),
  cashDelta: stateOf(session).finance.cashCents - cashBeforeCall,
  equityDelta:
    (stateOf(session).extendedSystems?.coop?.equityCents ?? 0) -
    equityBeforeCall,
  remainingScheduledCalls: callAfterSettle.length,
  snapshot: navSnapshot(session),
  notices: stateOf(session)
    .notices.filter((n: any) => n.code.startsWith('COOP_CAPITAL'))
    .map((n: any) => n.code),
};

// 4. Deliver conforming bushels (records delivered volume for patron-age).
setClock(session, 360, 0); // day 360 morning
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    inventory: [
      ...stateOf(session).inventory,
      {
        id: 'L-COOP-CORN-PROBE',
        productId: 'corn',
        quantity: 5000,
        unit: 'bu',
        valueCents: 225000,
        moisturePct: 14,
      },
    ],
  },
} as typeof session.run;
const cashBeforeDeliver = stateOf(session).finance.cashCents;
const deliver = await call(session, 'deliver_to_coop', {
  lotId: 'L-COOP-CORN-PROBE',
  bushels: 5000,
  priceCentsPerBu: 999,
  price: 999,
});
result.deliver = {
  code: deliver.code,
  data: deliver.data,
  cashDelta: stateOf(session).finance.cashCents - cashBeforeDeliver,
  coopState: stateOf(session).extendedSystems?.coop,
  observationCoop: ((await call(session, 'get_observation', {})).data as any)
    ?.coop,
};

// 5. Day-365 Night pass posts the patronage split.
setClock(session, 365, 3); // day 365 night
const beforePatronage = navSnapshot(session);
tick(session); // finance runs with completedClock day 365 night: patronageNight before tax audit
result.day365Patronage = {
  before: beforePatronage,
  after: navSnapshot(session),
  patronagePostings: stateOf(session).ledger.postings
    .filter((p: any) => p.memo.startsWith('Cooperative patronage'))
    .map((p: any) => ({ memo: p.memo, entries: p.entries })),
  coopState: stateOf(session).extendedSystems?.coop,
  notices: stateOf(session)
    .notices.filter((n: any) => n.code === 'COOP_PATRONAGE')
    .map((n: any) => n.message),
};

// 6. Record a co-op failure and let the next Night write equity down.
setClock(session, 365, 1, 1); // year 1, day 365 afternoon (tool allows M/A/E)
const recordFailure = await call(session, 'record_coop_failure', {});
const beforeFailure = navSnapshot(session);
setClock(session, 365, 3, 1); // year 1, day 365 night
tick(session); // finance runs with completedClock year 1 day 365 night: writeDownCoopFailure
result.failure = {
  recordCode: recordFailure.code,
  recordData: recordFailure.data,
  before: beforeFailure,
  after: navSnapshot(session),
  coopState: stateOf(session).extendedSystems?.coop,
  failureWriteDownPostings: stateOf(session).ledger.postings
    .filter((p: any) => p.memo.startsWith('Co-op failure write-down'))
    .map((p: any) => ({ memo: p.memo, entries: p.entries })),
  notices: stateOf(session)
    .notices.filter((n: any) => n.code === 'COOP_FAILURE')
    .map((n: any) => n.message),
  coopActiveAfter:
    stateOf(session).extendedSystems?.coop?.membershipShares === 0 &&
    stateOf(session).extendedSystems?.coop?.failedYearIndex === 1,
};

console.log('RESULT', JSON.stringify(result, null, 2));
