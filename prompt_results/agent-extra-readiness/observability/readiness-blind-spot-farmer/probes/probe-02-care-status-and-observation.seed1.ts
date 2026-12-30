/**
 * Seed-1 probe: does `careStatus` reach `observation.readiness.herdCare`, and
 * does the readiness row name the exact chore, its due day and its enabling
 * tool when several care reasons are due on different days?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-02-care-status-and-observation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { careStatus } from '../../../../../src/farmbench/engine/care.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const base: any = run.state;

const session0 = createSession(run);
const obs0: any = await invokeTool(session0, 'get_observation', {});
const initialRow = obs0.data?.readiness?.herdCare?.[0] ?? null;
const initialStatus = careStatus(base.livestock[0], base.clock);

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
const session = createSession({ ...run, state: crafted });
const obs: any = await invokeTool(session, 'get_observation', {});
const row = obs.data?.readiness?.herdCare?.find((r: any) => r.herdId === herd.id);
const status = careStatus(herd, clock as any);

const reasonsWithExpectedDue = {
  feed: 'day 18 (fed 17 + 1)',
  water: 'day 19 (water 18 + 1)',
  bedding: 'day 17 (bedding 10 + 7)',
  pen_cleaning_due: 'overdue (bedding 10 + 7 then +1 window)',
  inspection: 'day 15 (inspect day 1 + 14)',
};

console.log(
  JSON.stringify(
    {
      seed,
      initialDay1Observation: {
        careStatusReasons: initialStatus.reasons,
        readinessRow: initialRow,
      },
      craftedMultiReason: {
        clockDay: clock.day,
        careStatus: {
          healthPenaltyPerDay: status.healthPenaltyPerDay,
          neglected: status.neglected,
          reasons: status.reasons,
          lastFedDays: status.lastFedDays,
          lastWaterDays: status.lastWaterDays,
          lastBeddingDays: status.lastBeddingDays,
          lastInspectionDays: status.lastInspectionDays,
        },
        expectedPerReasonDueDays: reasonsWithExpectedDue,
        observedReadinessRow: row,
        rowKeys: row === null ? null : Object.keys(row),
      },
    },
    null,
    2,
  ),
);
