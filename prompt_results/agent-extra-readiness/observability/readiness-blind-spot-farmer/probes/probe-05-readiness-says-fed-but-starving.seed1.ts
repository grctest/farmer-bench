/**
 * Seed-1 probe: after the readiness-named `feed` chore succeeds on day 1, is
 * the credited reserve enough for the night tick, and does readiness stay
 * silent while the herd loses health?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-05-readiness-says-fed-but-starving.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const probe = async (label: string) => {
  const obs: any = await invokeTool(session, 'get_observation', {});
  const herd: any = obs.data?.herds?.find((h: any) => h.id === 'H-001') ?? {};
  const row: any = obs.data?.readiness?.herdCare?.find((r: any) => r.herdId === 'H-001');
  return {
    label,
    day: obs.data?.day,
    phase: obs.data?.phase,
    healthPct: herd.healthPct ?? null,
    feedReserveKg: herd.feedReserveKg ?? null,
    waterReserveL: herd.waterReserveL ?? null,
    readinessDue: row?.due ?? [],
    readinessDueDay: row?.dueDay ?? null,
  };
};

const trace: any[] = [];
trace.push(await probe('start'));

const feed: any = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'feed',
});
trace.push({ label: 'feed-call', ok: feed.ok, code: feed.code, credited: feed.data?.care ?? null });
trace.push(await probe('after-feed'));

for (let step = 0; step < 3; step += 1) {
  await invokeTool(session, 'end_phase', {});
}
await invokeTool(session, 'end_day', {});
trace.push(await probe('day2-morning-after-night'));

// Feed again on day 2 as readiness asks, then inspect the outcome.
const feed2: any = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'feed',
});
trace.push({ label: 'feed-call-day2', ok: feed2.ok, code: feed2.code });
trace.push(await probe('day2-after-feed'));

console.log(JSON.stringify({ seed, trace }, null, 2));
