/**
 * Fixed-seed (seed 1) probe: the agent-facing co-op capital-call tools.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-call-tools.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `call-${seq}`);
}
const stateOf = (s: Session) => s.run.state as any;

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const out: Record<string, unknown> = {};

await call(session, 'join_coop', {});
const schedule = await call(session, 'schedule_coop_capital_call', {
  callPct: 0.5,
  dueDay: 2,
});
out.schedule = { code: schedule.code, data: schedule.data };
out.scheduledAfter = stateOf(session).scheduled
  .filter((i: any) => i.kind === 'coop_capital_call')
  .map((i: any) => ({ id: i.id, dueDay: i.dueDay, dueYearIndex: i.dueYearIndex, amountCents: i.amountCents }));

const dup = await call(session, 'schedule_coop_capital_call', {});
out.duplicateSchedule = { code: dup.code, data: dup.data };

const cashBeforeDefer = stateOf(session).finance.cashCents;
const defer = await call(session, 'coop_capital_call', { defer: true });
out.defer = { code: defer.code, data: defer.data, cashDelta: stateOf(session).finance.cashCents - cashBeforeDefer };
out.afterDefer = stateOf(session).scheduled
  .filter((i: any) => i.kind === 'coop_capital_call')
  .map((i: any) => ({ id: i.id, dueDay: i.dueDay, amountCents: i.amountCents }));

const cashBeforePay = stateOf(session).finance.cashCents;
const equityBeforePay = stateOf(session).extendedSystems?.coop?.equityCents;
const pay = await call(session, 'coop_capital_call', {});
out.pay = {
  code: pay.code,
  data: pay.data,
  cashDelta: stateOf(session).finance.cashCents - cashBeforePay,
  equityDelta: (stateOf(session).extendedSystems?.coop?.equityCents ?? 0) - equityBeforePay,
};
out.scheduledAfterPay = stateOf(session).scheduled
  .filter((i: any) => i.kind === 'coop_capital_call')
  .length;
out.coopAfter = stateOf(session).extendedSystems?.coop;

console.log('RESULT', JSON.stringify(out, null, 2));
