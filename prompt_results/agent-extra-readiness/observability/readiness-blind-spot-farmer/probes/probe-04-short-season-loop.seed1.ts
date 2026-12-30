/**
 * Seed-1 probe: play a short fixed-seed season (10 days) through the public
 * dispatcher. Each morning read `readiness.herdCare`, map each due reason to a
 * chore via a hand-written oracle (reason -> CARE_TASKS id), perform it, and
 * confirm readiness updates. Records the real chore path and any dead ends.
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-04-short-season-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

// A perfect agent would still have to invent this mapping; it is not published
// anywhere in the observation or tool schema.
const REASON_TO_TASK: Record<string, string> = {
  feed: 'feed',
  water: 'water',
  bedding: 'bedding',
  pen_cleaning_due: 'pen_cleaning',
  inspection: 'inspect',
  vet: 'vet',
  feed_reserve_empty: 'feed',
  water_reserve_empty: 'water',
};

const daySummaries: any[] = [];

for (let day = 1; day <= 10; day += 1) {
  const obs: any = await invokeTool(session, 'get_observation', {});
  const rows: any[] = obs.data?.readiness?.herdCare ?? [];
  const dueBefore = rows.map((row) => ({ herdId: row.herdId, due: row.due, dueDay: row.dueDay }));
  const performed: any[] = [];
  for (const row of rows) {
    for (const reason of row.due) {
      const task = REASON_TO_TASK[reason];
      if (task === undefined) {
        performed.push({ herdId: row.herdId, reason, task: null, ok: false, code: 'UNMAPPED_REASON' });
        continue;
      }
      const result: any = await invokeTool(session, 'husbandry_task', {
        herdId: row.herdId,
        task,
      });
      performed.push({
        herdId: row.herdId,
        reason,
        task,
        ok: result.ok,
        code: result.code,
      });
    }
  }
  const after: any = await invokeTool(session, 'get_observation', {});
  const afterRows: any[] = after.data?.readiness?.herdCare ?? [];
  daySummaries.push({
    day,
    dueBefore,
    performed,
    dueAfter: afterRows.map((row) => ({ herdId: row.herdId, due: row.due, dueDay: row.dueDay })),
    cashCents: after.data?.cashCents ?? null,
    healthPct: after.data?.herds?.find((h: any) => h.id === 'H-001')?.healthPct ?? null,
  });
  // morning -> afternoon -> evening -> next-day reflection window, then end_day
  // to leave reflection. A fourth end_phase in reflection is PHASE_NOT_ALLOWED.
  for (let step = 0; step < 3; step += 1) {
    await invokeTool(session, 'end_phase', {});
  }
  await invokeTool(session, 'end_day', {});
}

const totals = daySummaries.reduce(
  (acc, d) => {
    for (const p of d.performed) {
      acc.attempts += 1;
      if (p.ok) acc.ok += 1;
      else acc.failures.push({ day: d.day, ...p });
    }
    return acc;
  },
  { attempts: 0, ok: 0, failures: [] as any[] },
);

console.log(
  JSON.stringify(
    {
      seed,
      daysPlayed: daySummaries.length,
      totals,
      firstDay: daySummaries[0],
      lastDay: daySummaries[daySummaries.length - 1],
      perDayDue: daySummaries.map((d) => ({ day: d.day, dueBefore: d.dueBefore, dueAfter: d.dueAfter })),
    },
    null,
    2,
  ),
);
