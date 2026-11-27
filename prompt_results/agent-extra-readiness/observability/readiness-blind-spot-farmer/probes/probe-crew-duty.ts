/** Seed-1 probe: an overdue crew standing duty is an alert, not crew readiness. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const session = createSession(await createRun({ seed: '1' }));
const st = () => session.run.state;
const reflecting = () =>
  (session as unknown as { reflectionPhase?: boolean }).reflectionPhase === true;
async function call(name: string, args: Record<string, unknown> = {}) {
  if (reflecting()) await invokeTool(session, 'end_day', {});
  return invokeTool(session, name, args);
}
async function advanceDays(n: number) {
  let done = 0, guard = 0;
  while (done < n && guard < 12 * n + 8) {
    const day = st().clock.day;
    const r = await invokeTool(session, reflecting() ? 'end_day' : 'end_phase', {});
    if (!r.ok) return;
    if (st().clock.day !== day) done += 1;
    guard += 1;
  }
}
const hire = await call('hire_worker', { role: 'livestock', skill: 1 });
const workerId = (st().labour?.workers ?? []).find((w: any) => w.employed)?.id;
const roster = await call('manage_workforce', {
  action: 'roster',
  task: 'feed',
  intervalDays: 2,
  workerId,
});
await advanceDays(5);
const gaps = await call('manage_workforce', { action: 'gaps' });
const ob = await call('get_observation');
const crew = (ob.data as any).readiness.crew[0];
console.log(
  JSON.stringify(
    {
      seed: '1',
      hire_ok: hire.ok,
      roster_ok: roster.ok,
      roster_data: roster.data,
      gaps_data: gaps.data,
      crew_keys: Object.keys(crew),
      crew_has_due_or_chore_or_day: Object.keys(crew).some((k) =>
        /due|chore|task|day|duty/i.test(k),
      ),
      overdue_alerts: ((ob.data as any).alerts ?? [])
        .filter((a: any) => /standing|overdue/i.test(String(a.message)))
        .map((a: any) => a.message),
    },
    null,
    2,
  ),
);
