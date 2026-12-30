/**
 * Seed-1 probe: does buildObservation merge the short (3-day) payable window
 * and the long (60-day) named deadline window without dropping long rows?
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-05-deadline-slice.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const st = session.run.state;
// Seed-1, day 130 state copy: short window empty, long named deadlines live.
const injected = { ...st, clock: { ...st.clock, day: 130, yearIndex: 0, phase: 'morning' as const, ticks: 129 * 4 } };
session.run = { ...session.run, state: injected };
const obs: any = await invokeTool(session, 'get_observation', {});
const direct: any = buildObservation(injected, { seed });
const dl: any[] = obs.data?.deadlines ?? [];
const sorted = [...dl].sort((a, b) => a.daysUntil - b.daysUntil || String(a.id).localeCompare(String(b.id)));
console.log(JSON.stringify({
  seed,
  directMatchesDispatcher: JSON.stringify(direct.deadlines.map((d: any) => d.id)) === JSON.stringify(dl.map((d: any) => d.id)),
  count: dl.length,
  rows: sorted.map((d: any) => ({ id: d.id, kind: d.kind, daysUntil: d.daysUntil, dueDay: d.dueDay, amountCents: d.amountCents, enablingTool: d.enablingTool ?? null, severity: d.severity ?? null, overdue: d.overdue ?? false })),
  shortWindowRows: dl.filter((d: any) => d.daysUntil <= 3).length,
  longWindowRows: dl.filter((d: any) => d.daysUntil > 3 && d.daysUntil <= 60).length,
  beyond60Rows: dl.filter((d: any) => d.daysUntil > 60).map((d: any) => d.id),
}, null, 2));
