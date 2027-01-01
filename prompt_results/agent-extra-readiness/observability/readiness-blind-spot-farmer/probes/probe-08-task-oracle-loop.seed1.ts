/**
 * Seed-1 probe: a readiness follower that reads the published per-reason `task`
 * field instead of a hand-written reason table. Runs 5 simulated days through
 * the dispatcher and records health, reserves and chore outcomes.
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-08-task-oracle-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const read = async () => {
  const obs: any = await invokeTool(session, 'get_observation', {});
  const herd: any = obs.data?.herds?.find((h: any) => h.id === 'H-001') ?? {};
  const row: any = obs.data?.readiness?.herdCare?.find(
    (r: any) => r.herdId === 'H-001',
  );
  return {
    day: obs.data?.day,
    phase: obs.data?.phase,
    healthPct: herd.healthPct ?? null,
    feedReserveKg: herd.feedReserveKg ?? null,
    waterReserveL: herd.waterReserveL ?? null,
    reasons: (row?.reasons ?? []).map((entry: any) => ({
      reason: entry.reason,
      task: entry.task,
    })),
  };
};

const days: any[] = [];
for (let day = 1; day <= 5; day += 1) {
  const before = await read();
  const performed: any[] = [];
  const seenTasks = new Set<string>();
  for (const entry of before.reasons) {
    if (entry.task === undefined || seenTasks.has(entry.task)) continue;
    seenTasks.add(entry.task);
    const result: any = await invokeTool(session, 'husbandry_task', {
      herdId: 'H-001',
      task: entry.task,
    });
    performed.push({
      reason: entry.reason,
      task: entry.task,
      ok: result.ok,
      code: result.code,
    });
  }
  const after = await read();
  days.push({ day, before, performed, after });
  for (let step = 0; step < 3; step += 1) await invokeTool(session, 'end_phase', {});
  await invokeTool(session, 'end_day', {});
}

console.log(JSON.stringify({ seed, days }, null, 2));
