/**
 * Fixed-seed (seed 1) probe of the repaired co-op membership gating, channel
 * enabling tool, status/observation reads and cash-flow projection. It drives
 * the same public dispatcher surface as `probe-coop-gating.ts` but applies the
 * failure write-down and patronage Night through their engine entry points
 * directly, so it does not depend on a full multi-domain Night tick.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-gating-fixed.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { writeDownCoopFailure } from '../../../../src/farmbench/engine/coop-system.ts';
import { patronageNight } from '../../../../src/farmbench/engine/finance/transfers-night.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `gatefixed-${seq}`);
}
const stateOf = (s: Session) => s.run.state as any;
function setState(s: Session, state: any) {
  s.run = { ...s.run, state } as typeof s.run;
}
function setClock(s: Session, day: number, phaseIdx: number, yearIndex = 0) {
  const tick = yearIndex * 365 * 4 + (day - 1) * 4 + phaseIdx;
  setState(s, { ...stateOf(s), clock: clockAtTick(tick) });
}
function addCorn(s: Session, id: string) {
  setState(s, {
    ...stateOf(s),
    inventory: [
      ...stateOf(s).inventory,
      {
        id,
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 45000,
        moisturePct: 14,
      },
    ],
  });
}

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const out: Record<string, unknown> = {};

await call(session, 'join_coop', {});
setClock(session, 200, 1);
addCorn(session, 'L-GATE-1');
const d1 = await call(session, 'deliver_to_coop', {
  lotId: 'L-GATE-1',
  bushels: 1000,
});
out.firstDelivery = {
  code: d1.code,
  delivered: stateOf(session).extendedSystems?.coop?.deliveredBushels,
};

// Record and apply the co-op failure the Night sweep would run.
setClock(session, 365, 1);
const recorded = await call(session, 'record_coop_failure', {});
out.recordFailure = { code: recorded.code };
setClock(session, 365, 3);
setState(
  session,
  writeDownCoopFailure(stateOf(session), stateOf(session).clock),
);
out.afterFailureCoop = stateOf(session).extendedSystems?.coop;

// Next crop year: the farm is a failed member (shares 0, failedYearIndex 0).
setClock(session, 200, 1, 1);
addCorn(session, 'L-GATE-2');
const d2 = await call(session, 'deliver_to_coop', {
  lotId: 'L-GATE-2',
  bushels: 1000,
});
out.deliveryWhileFailed = { code: d2.code, data: d2.data };
out.scheduleWhileFailed = (
  await call(session, 'schedule_coop_capital_call', {})
).code;
out.recordFailureWhileFailed = (
  await call(session, 'record_coop_failure', {})
).code;
out.leaveWhileFailed = (await call(session, 'leave_coop', {})).code;

// Year-1 patronage Night must not pay the failed member.
setClock(session, 365, 3, 1);
const nightState = patronageNight(stateOf(session), {
  clock: stateOf(session).clock,
  seed: '1',
  inspectionProbability: 0,
});
setState(session, nightState);
out.coopAfterFailedYearPatronage = stateOf(session).extendedSystems?.coop;
out.failedYearPatronageNotices = stateOf(session)
  .notices.filter((n: any) => n.code === 'COOP_PATRONAGE')
  .map((n: any) => ({ id: n.id, message: n.message }));

// Observation and status reads for the failed member.
await call(session, 'get_observation', {});
const obs = await call(session, 'get_observation', {});
out.observationCoop = (obs.data as any).coop;
const status = await call(session, 'get_coop_status', {});
out.failedCoopStatus = status.data;

// Fresh member: channel enabling tool, status fields, then departure idempotency.
const run2 = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const s2 = createSession(run2);
await call(s2, 'join_coop', {});
const channels = await call(s2, 'get_market_channels', { cropId: 'corn' });
out.coopChannelEnablingTool = (
  channels.data as any
).channels.find((c: any) => c.id === 'coop_contract')?.enablingTool;
const memberStatus = await call(s2, 'get_coop_status', {});
out.memberStatus = memberStatus.data;
addCorn(s2, 'L-GATE-DEPART');
await call(s2, 'deliver_to_coop', { lotId: 'L-GATE-DEPART', bushels: 1000 });
const memberObs = await call(s2, 'get_observation', {});
out.memberObservationCoop = (memberObs.data as any).coop;
setClock(s2, 360, 1);
const projection = await call(s2, 'project_cash_flow', { horizonDays: 10 });
out.cashFlowPatronage = {
  scheduledIncomeCents: (projection.data as any).scheduledIncomeCents,
  scheduledIncome: (projection.data as any).scheduledIncome,
};

const left = await call(s2, 'leave_coop', {});
const standingAfterLeft =
  stateOf(s2).extendedSystems?.community?.neighbours?.find(
    (n: any) => n.id === 'neighbour-coop',
  )?.standing ??
  stateOf(s2).neighbours?.find((n: any) => n.id === 'neighbour-coop')
    ?.standing;
const leaveAgain = await call(s2, 'leave_coop', {});
const standingAfterAgain =
  stateOf(s2).extendedSystems?.community?.neighbours?.find(
    (n: any) => n.id === 'neighbour-coop',
  )?.standing ??
  stateOf(s2).neighbours?.find((n: any) => n.id === 'neighbour-coop')
    ?.standing;
out.repeatLeave = {
  first: left.code,
  second: leaveAgain.code,
  secondCode: (leaveAgain.data as any).code,
  standingBefore: standingAfterLeft,
  standingAfter: standingAfterAgain,
};

console.log('RESULT', JSON.stringify(out, null, 2));
