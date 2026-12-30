/**
 * Seed-1 probe: a herd with several care reasons due on different days — does
 * the readiness row expose per-reason due days, or collapse to one number?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-03-herdcare-dueday-collapse.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { careStatus } from '../../../../../src/farmbench/engine/care.ts';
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
    lastFedYearIndex: 0, lastFedDay: 17,
    lastWaterCheckYearIndex: 0, lastWaterCheckDay: 18,
    lastBeddingYearIndex: 0, lastBeddingDay: 10,
    lastInspectionYearIndex: 0, lastInspectionDay: 1,
  },
};
const crafted: any = {
  ...base,
  clock,
  livestock: [herd, ...base.livestock.slice(1)],
};
const session = createSession({ ...run, state: crafted });
const r: any = await invokeTool(session, 'get_observation', {});
const row = r.data?.readiness?.herdCare?.find((x: any) => x.herdId === herd.id);
const status = careStatus(herd, clock);

console.log(JSON.stringify({
  seed,
  clockDay: clock.day,
  careStatusReasons: status.reasons,
  careStatusDays: {
    fed: status.lastFedDays,
    water: status.lastWaterDays,
    bedding: status.lastBeddingDays,
    inspection: status.lastInspectionDays,
  },
  expectedPerReasonDueDays: {
    feed: 18, water: 19, bedding: 17, inspection: 15,
  },
  observedHerdCareRow: row,
}, null, 2));
