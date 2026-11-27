/** Seed-1 probe: readiness "due" reason strings are not all valid task args. */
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
await call('buy_livestock', { speciesId: 'beef_cow_calf', head: 4 });
const herdId = st().livestock[0].id;
await call('husbandry_task', { task: 'inspect', herdId });
await advanceDays(16);
const ob = await call('get_observation');
const due = (ob.data as any).readiness.herdCare[0].due as string[];
const results: Record<string, unknown> = {};
for (const reason of due) {
  const r = await call('husbandry_task', { task: reason, herdId });
  results[reason] = { ok: r.ok, code: r.code };
}
console.log(JSON.stringify({ seed: '1', due, literal_reason_as_task_results: results }, null, 2));
