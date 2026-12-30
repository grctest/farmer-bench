/**
 * Seed-1 probe: can the agent take the enabling action before a named deadline,
 * does it settle in state, and does the deadline slice update afterwards?
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-06-action.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../../src/farmbench/tools/registry.ts';
import { validateRegisteredToolReference } from '../../../../../src/farmbench/engine/enabling-tool-integrity.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const injectDay = (day: number) => {
  const st = session.run.state;
  session.run = {
    ...session.run,
    state: { ...st, clock: { ...st.clock, day, yearIndex: 0, phase: 'morning', ticks: (day - 1) * 4 } },
  };
};
const idsAt = async () => {
  const o: any = await invokeTool(session, 'get_observation', {});
  return (o.data?.deadlines ?? []).map((d: any) => d.id);
};

const out: any = { seed };

// 1) Day 130: lease deadline is visible; give notice and see if the slice clears.
injectDay(130);
const beforeNotice = await idsAt();
const give: any = await invokeTool(session, 'give_lease_notice', { leaseId: 'home_place_40' });
const afterNotice = await idsAt();
out.leaseNotice = {
  before: beforeNotice.filter((id: string) => id.includes('lease')),
  giveResult: { ok: give.ok, code: give.code, timely: give.data?.timely, noticeDay: give.data?.noticeDay },
  noticeApplied: ((session as any).run.state.programsState?.applications ?? []).filter((a: string) => a.startsWith('lease_notice:')),
  after: afterNotice.filter((id: string) => id.includes('lease')),
  deadlineCleared: !afterNotice.includes('lease:home_place_40:notice'),
};

// 2) Day 10: enroll crop insurance and see whether the generic RMA deadline clears.
injectDay(10);
const beforeEnroll = await idsAt();
const enroll: any = await invokeTool(session, 'enroll_insurance', { crop: 'corn', insuredAcres: 40 });
const afterEnroll = await idsAt();
out.insurance = {
  before: beforeEnroll.filter((id: string) => id.includes('insurance')),
  enrollResult: { ok: enroll.ok, code: enroll.code, policyCount: (session as any).run.state.insurance?.policies?.length, data: enroll.data },
  after: afterEnroll.filter((id: string) => id.includes('insurance')),
  genericSalesClosingCleared: !afterEnroll.includes('insurance:rma:sales_closing'),
};

// 3) Enabling tool coverage across deadlines at day 130.
injectDay(130);
const obs: any = await invokeTool(session, 'get_observation', {});
const deadlines = obs.data?.deadlines ?? [];
out.enablingToolCoverage = {
  total: deadlines.length,
  withoutEnablingTool: deadlines.filter((d: any) => d.enablingTool === undefined).map((d: any) => ({ id: d.id, kind: d.kind, dueDay: d.dueDay, daysUntil: d.daysUntil })),
  unresolvedEnablingTools: deadlines
    .filter((d: any) => d.enablingTool !== undefined)
    .map((d: any) => ({ id: d.id, enablingTool: d.enablingTool, valid: validateRegisteredToolReference(d.enablingTool).ok }))
    .filter((x: any) => !x.valid),
};
out.premiumTools = TOOL_REGISTRY.map((t: any) => t.name).filter((n: string) => /premium/i.test(n));
out.certificationTools = TOOL_REGISTRY.map((t: any) => t.name).filter((n: string) => /certif/i.test(n));

console.log(JSON.stringify(out, null, 2));
