/**
 * Focused seed-1 probe: does the "due day / days-overdue" detail exist in the
 * engine and in get_herd_status / husbandry_task results but NOT in readiness?
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { careStatus } from '../../../../src/farmbench/engine/care.ts';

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
    if (!r.ok) return { stopped: true, code: r.code };
    if (st().clock.day !== day) done += 1;
    guard += 1;
  }
  return { advanced: done };
}

await call('buy_livestock', { speciesId: 'beef_cow_calf', head: 4 });
const herdId = st().livestock[0].id;
await call('husbandry_task', { task: 'feed', herdId });
await call('husbandry_task', { task: 'water', herdId });
await call('husbandry_task', { task: 'inspect', herdId });
await advanceDays(16);

const hs = await call('get_herd_status', { herdId });
const ob = await call('get_observation');
const hsCare = (hs.data as any)?.herds?.[0]?.care;
const readiness = (ob.data as any)?.readiness?.herdCare?.[0];
const direct = careStatus(st().livestock[0], st().clock);

const taskRes = await call('husbandry_task', { task: 'feed', herdId });
console.log(
  JSON.stringify(
    {
      seed: '1',
      day: st().clock.day,
      engine_careStatus: direct,
      get_herd_status_care: hsCare,
      readiness_herdCare: readiness,
      readiness_keys: readiness ? Object.keys(readiness) : [],
      husbandry_task_result_care: (taskRes.data as any)?.care ?? null,
      days_present_in_engine_and_herd_status_but_absent_from_readiness: {
        engine_has_lastFedDays: direct.lastFedDays !== null,
        herd_status_has_lastFedDays: hsCare?.lastFedDays ?? null,
        readiness_has_any_day_field: readiness
          ? Object.keys(readiness).some((k) => /day|dueDay/i.test(k))
          : false,
      },
    },
    null,
    2,
  ),
);
