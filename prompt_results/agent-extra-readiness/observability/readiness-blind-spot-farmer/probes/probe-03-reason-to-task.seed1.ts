/**
 * Seed-1 probe: are published readiness `due` reasons accepted by
 * `husbandry_task.task`? Does the accepted chore resolve the reason and does
 * readiness then update?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-03-reason-to-task.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const base: any = run.state;

const clock = { yearIndex: 0, day: 20, phase: 'morning' as const, ticks: 76 };
const herd = {
  ...base.livestock[0],
  feedReserveKg: 500,
  waterReserveL: 500,
  healthPct: 95,
  care: {
    lastFedYearIndex: 0,
    lastFedDay: 17,
    lastWaterCheckYearIndex: 0,
    lastWaterCheckDay: 18,
    lastBeddingYearIndex: 0,
    lastBeddingDay: 10,
    lastInspectionYearIndex: 0,
    lastInspectionDay: 1,
    recentTasks: [],
  },
};
const crafted: any = { ...base, clock, livestock: [herd, ...base.livestock.slice(1)] };

// 1. Ask the observation what is due.
const readSession = createSession({ ...run, state: crafted });
const before: any = await invokeTool(readSession, 'get_observation', {});
const rowBefore = before.data?.readiness?.herdCare?.find((r: any) => r.herdId === herd.id);

// 2. Feed each published reason straight back as a task argument.
const session = createSession({ ...run, state: crafted });
const reasonAttempts = [];
for (const reason of rowBefore.due) {
  const r: any = await invokeTool(session, 'husbandry_task', {
    herdId: herd.id,
    task: reason,
  });
  reasonAttempts.push({ reason, ok: r.ok, code: r.code, data: r.data });
}

// 3. Now use the canonical CARE_TASKS ids a human would have to guess.
const mappedSession = createSession({ ...run, state: crafted });
const resolvedAttempts = [];
for (const [reason, task] of [
  ['feed', 'feed'],
  ['water', 'water'],
  ['bedding', 'bedding'],
  ['pen_cleaning_due', 'pen_cleaning'],
  ['inspection', 'inspect'],
]) {
  const r: any = await invokeTool(mappedSession, 'husbandry_task', {
    herdId: herd.id,
    task,
  });
  resolvedAttempts.push({
    reason,
    task,
    ok: r.ok,
    code: r.code,
    requiredCostCents: r.data?.totalCostCents ?? r.data?.requiredCents ?? null,
  });
}

const after: any = await invokeTool(mappedSession, 'get_observation', {});
const rowAfter = after.data?.readiness?.herdCare?.find((r: any) => r.herdId === herd.id);

console.log(
  JSON.stringify(
    {
      seed,
      before: { due: rowBefore.due, dueDay: rowBefore.dueDay, lastDone: rowBefore.lastDone },
      reasonAttempts,
      resolvedAttempts,
      after: {
        rowPresent: rowAfter !== undefined,
        due: rowAfter?.due ?? null,
        dueDay: rowAfter?.dueDay ?? null,
        lastDone: rowAfter?.lastDone ?? null,
        neglected: rowAfter?.neglected ?? null,
        healthPenaltyPerDay: rowAfter?.healthPenaltyPerDay ?? null,
      },
    },
    null,
    2,
  ),
);
