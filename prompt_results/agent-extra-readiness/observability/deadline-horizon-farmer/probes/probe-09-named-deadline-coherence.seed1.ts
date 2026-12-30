/**
 * Seed-1 probe: the two lease-notice deadline rows point at different actions
 * and do not reconcile: file_report clears the compliance row only, and
 * give_lease_notice leaves both rows on the wall.
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-09-named-deadline-coherence.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const injectDay = (day: number) => {
  const st = session.run.state;
  session.run = { ...session.run, state: { ...st, clock: { ...st.clock, day, yearIndex: 0, phase: 'morning', ticks: (day - 1) * 4 } } };
};
const leaseRows = async () => {
  const o: any = await invokeTool(session, 'get_observation', {});
  return (o.data?.deadlines ?? []).filter((d: any) => String(d.id).includes('lease')).map((d: any) => ({ id: d.id, daysUntil: d.daysUntil, enablingTool: d.enablingTool ?? null }));
};

injectDay(130);
const before = await leaseRows();
const fr: any = await invokeTool(session, 'file_report', { report_type: 'lease_notice' });
const afterFile = await leaseRows();
const give: any = await invokeTool(session, 'give_lease_notice', { leaseId: 'home_place_40' });
const afterGive = await leaseRows();

console.log(JSON.stringify({
  seed,
  before,
  fileReport: { ok: fr.ok, code: fr.code, applications: (session.run.state.programsState?.applications ?? []).filter((a: string) => a.includes('lease_notice')) },
  afterFile,
  giveLeaseNotice: { ok: give.ok, code: give.code, timely: give.data?.timely },
  afterGive,
  leaseNoticeClearedByGive: !afterGive.some((r: any) => r.id === 'lease:home_place_40:notice'),
  complianceFilingClearedByGive: !afterGive.some((r: any) => r.id === 'filing:lease_notice'),
}, null, 2));
