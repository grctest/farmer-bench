/**
 * Fixed-seed (seed 1) dispatcher probe: a booked delivery that misses its day
 * posts a cash penalty and docks buyer standing under enforcement.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-miss.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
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
  return invokeTool(session, name, args, `miss-probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};
const out: Record<string, unknown> = {};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    elevator: { tickets: 0 },
    clock: clockAtTick((200 - 1) * 4), // morning day 200
  },
} as typeof session.run;

const standingBefore = await call(session, 'get_market_standing', {});
out.standingBefore = (standingBefore.data as any).counterpartyStanding;

const booked = await call(session, 'schedule_delivery', {
  dest: 'elevator',
  bushels: 100,
  deliveryDay: 200,
});
out.booking = { code: booked.code, data: booked.data };

const cashBefore = stateOf(session).finance.cashCents;
// Advance through the day to settle the missed window at Night.
let steps = 0;
while (steps < 16 && stateOf(session).scheduled.some((x: any) => x.kind === 'delivery')) {
  tick(session);
  steps += 1;
}
out.steps = steps;
out.clockAfter = stateOf(session).clock;
out.cashDelta = stateOf(session).finance.cashCents - cashBefore;
const standingAfter = await call(session, 'get_market_standing', {});
out.standingAfter = (standingAfter.data as any).counterpartyStanding;
out.missNotices = stateOf(session).notices
  .filter((n: any) => n.code === 'DELIVERY_WINDOW_MISSED' || /DELIVERY/i.test(String(n.id)))
  .slice(-5)
  .map((n: any) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    penaltyCents: n.penaltyCents,
    enablingTool: n.enablingTool,
  }));
out.scheduledAfter = stateOf(session).scheduled.filter(
  (s: any) => s.kind === 'delivery',
);
console.log(JSON.stringify(out, null, 2));
