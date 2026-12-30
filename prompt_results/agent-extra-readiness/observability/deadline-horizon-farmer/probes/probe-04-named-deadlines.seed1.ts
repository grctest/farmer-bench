/**
 * Seed-1 probe: do named contract/lease/insurance deadlines arrive on the
 * 60-day horizon, and does the RMA dec10 cutoff obey that horizon?
 * Uses clock injection on a seed-1 state (no full-year simulation).
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-04-named-deadlines.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const injectDay = (day: number, yearIndex = 0) => {
  const st = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...st,
      clock: { ...st.clock, yearIndex, day, phase: 'morning', ticks: (yearIndex * 365 + day - 1) * 4 },
    },
  };
};

const { NAMED_DEADLINE_HORIZON_DAYS } = await import('../../../../../src/farmbench/engine/observe-alerts.ts');
const { NEAR_TERM_DEADLINE_DAYS } = await import('../../../../../src/farmbench/engine/observe-views.ts');

const rows: any[] = [];
for (const day of [1, 124, 125, 130, 185, 190, 200]) {
  injectDay(day);
  const obs: any = await invokeTool(session, 'get_observation', {});
  const dl = obs.data?.deadlines ?? [];
  rows.push({
    day,
    count: dl.length,
    leaseDeadlines: dl.filter((d: any) => String(d.id).includes('lease')).map((d: any) => ({ id: d.id, kind: d.kind, daysUntil: d.daysUntil, dueDay: d.dueDay, enablingTool: d.enablingTool, overdue: d.overdue })),
    insuranceDeadlines: dl.filter((d: any) => String(d.id).includes('insurance')).map((d: any) => ({ id: d.id, kind: d.kind, daysUntil: d.daysUntil, dueDay: d.dueDay, enablingTool: d.enablingTool, overdue: d.overdue })),
    maxDaysUntil: dl.reduce((m: number, d: any) => Math.max(m, d.daysUntil), 0),
    beyond60: dl.filter((d: any) => d.daysUntil > NAMED_DEADLINE_HORIZON_DAYS).map((d: any) => ({ id: d.id, daysUntil: d.daysUntil, severity: d.severity })),
  });
}
console.log(JSON.stringify({ seed, NAMED_DEADLINE_HORIZON_DAYS, NEAR_TERM_DEADLINE_DAYS, rows }, null, 2));
