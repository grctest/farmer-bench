/**
 * Fixed-seed (seed 1) probe: does a failed or departed co-op membership still
 * get to deliver and earn patronage?
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-gating.ts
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

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `gate-${seq}`);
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
function addCorn(s: Session, id: string) {
  s.run = {
    ...s.run,
    state: {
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
    },
  } as typeof s.run;
}

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const out: Record<string, unknown> = {};

await call(session, 'join_coop', {});

// Deliver once, then force a co-op failure and clear the year.
setClock(session, 200, 1);
addCorn(session, 'L-GATE-1');
const d1 = await call(session, 'deliver_to_coop', {
  lotId: 'L-GATE-1',
  bushels: 1000,
});
out.firstDelivery = { code: d1.code, delivered: stateOf(session).extendedSystems?.coop?.deliveredBushels };

setClock(session, 365, 1);
await call(session, 'record_coop_failure', {});
setClock(session, 365, 3);
tick(session); // year 0 day 365 night: writeDownCoopFailure (shares -> 0, failedYearIndex 0)
out.afterFailureCoop = stateOf(session).extendedSystems?.coop;

// Next crop year: the farm is a failed member (shares 0, failedYearIndex 0).
setClock(session, 200, 1, 1);
addCorn(session, 'L-GATE-2');
const d2 = await call(session, 'deliver_to_coop', {
  lotId: 'L-GATE-2',
  bushels: 1000,
});
out.deliveryWhileFailed = {
  code: d2.code,
  data: d2.data,
  coop: stateOf(session).extendedSystems?.coop,
};

// Does year-1 patronage pay a failed member?
setClock(session, 365, 3, 1);
tick(session);
out.coopAfterFailedYearPatronage = stateOf(session).extendedSystems?.coop;
out.failedYearPatronageNotices = stateOf(session)
  .notices.filter((n: any) => n.code === 'COOP_PATRONAGE')
  .map((n: any) => ({ id: n.id, message: n.message }));

// Now test departed member: on a fresh run, join, leave, then deliver.
const run2 = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const s2 = createSession(run2);
await call(s2, 'join_coop', {});
await call(s2, 'leave_coop', {});
addCorn(s2, 'L-GATE-DEPART');
const d3 = await call(s2, 'deliver_to_coop', {
  lotId: 'L-GATE-DEPART',
  bushels: 1000,
});
out.deliveryAfterDeparture = {
  code: d3.code,
  coop: stateOf(s2).extendedSystems?.coop,
};

// Repeat leave on a departed member: can standing be docked twice?
const beforeStanding = stateOf(s2).extendedSystems?.community?.neighbours?.find(
  (n: any) => n.id === 'neighbour-coop',
)?.standing;
const leaveAgain = await call(s2, 'leave_coop', {});
const afterStanding = stateOf(s2).extendedSystems?.community?.neighbours?.find(
  (n: any) => n.id === 'neighbour-coop',
)?.standing;
out.repeatLeave = {
  code: leaveAgain.code,
  standingBefore: beforeStanding,
  standingAfter: afterStanding,
};

console.log('RESULT', JSON.stringify(out, null, 2));
