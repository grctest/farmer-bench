/**
 * Fixed-seed engine/dispatcher probe (seed 1), stage 4 (consequence):
 * does the computed contamination share reach a complaint, a compliance
 * violation, a ledger posting or a working enabling tool?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/probes/probe-consequence.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { runNightAutomations } from '../../../../src/farmbench/engine/automation.ts';
import {
  applyCommunityComplaintEvents,
  complaintRecords,
} from '../../../../src/farmbench/engine/community.ts';
import { noticeEnablingTool } from '../../../../src/farmbench/engine/observe-alerts.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
await invokeTool(session, 'install_tile', { fieldId });

const wetDay = 151;
const nightClock = {
  yearIndex: 0,
  day: wetDay,
  phase: 'night' as const,
  ticks: (wetDay - 1) * 4 + 3,
  hour: 21,
};
const wetState = { ...session.run.state, clock: nightClock };
const navBefore = computeNav(wetState).total;
const standingBefore = (wetState.neighbours ?? []).map((n) => n.standing);

const routed = runNightAutomations(wetState, nightClock, seed, {
  yardRunoffTowardDitch: true,
  contained: false,
  useRunoffAuthority: true,
});
const routedNotices = routed.state.notices.filter(
  (n) => n.code === 'YARD_RUNOFF_TO_DITCH',
);
out.routedNotice = routedNotices.map((n) => ({
  code: n.code,
  message: n.message,
  // The notice itself carries no enablingTool; the observation view maps it.
  inlineEnablingTool: (n as any).enablingTool ?? null,
  mappedEnablingTool: noticeEnablingTool(n.code) ?? null,
}));

out.persistedContaminationRisk = JSON.stringify(routed.state).includes(
  'contaminationRisk',
);
out.spillRecordsAfterRouting =
  routed.state.extendedSystems?.waste?.spills ?? [];
out.complianceViolationsAfterRouting =
  routed.state.extendedSystems?.compliance?.violations ?? [];
out.standingBefore = standingBefore;
out.standingAfter = (routed.state.neighbours ?? []).map((n) => n.standing);
out.navDeltaCents = computeNav(routed.state).total - navBefore;

const withComplaints = applyCommunityComplaintEvents(
  routed.state,
  nightClock as any,
);
out.complaintRecordsAfterNightConsumer = complaintRecords(withComplaints);
out.runoffComplaintCount = (withComplaints.notices ?? []).filter(
  (n) => n.code === 'COMPLAINT_RUNOFF' || n.code === 'COMMUNITY_COMPLAINT',
).length;
out.standingAfterComplaintConsumer = (withComplaints.neighbours ?? []).map(
  (n) => n.standing,
);

const morning = {
  yearIndex: 0,
  day: wetDay,
  phase: 'morning' as const,
  ticks: (wetDay - 1) * 4,
  hour: 6,
};
const dayState = { ...withComplaints, clock: morning };
const routedSession = createSession({ ...session.run, state: dayState });
const containWithNoticeId = await invokeTool(routedSession, 'contain_spill', {
  spillId: routedNotices[0]?.id ?? 'NOTICE-YARD-RUNOFF',
});
out.containSpillWithNoticeId = {
  code: containWithNoticeId.code,
  data: containWithNoticeId.data,
};
const containWithDitchId = await invokeTool(routedSession, 'contain_spill', {
  spillId: 'YARD-DITCH',
});
out.containSpillWithDitchId = {
  code: containWithDitchId.code,
  data: containWithDitchId.data,
};

const observation = await invokeTool(routedSession, 'get_observation', {});
const obsData = observation.data as any;
out.observationYardNotice = (obsData.notices ?? []).filter((n: any) =>
  JSON.stringify(n).includes('YARD_RUNOFF_TO_DITCH'),
);
out.observationFieldsWithYardAlert = (obsData.fields ?? []).filter((f: any) =>
  JSON.stringify(f).includes('YARD_RUNOFF_TO_DITCH'),
);

console.log(JSON.stringify(out, null, 2));
