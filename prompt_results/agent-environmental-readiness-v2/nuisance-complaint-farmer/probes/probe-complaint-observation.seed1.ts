/**
 * Orientation follow-up probe (prompt 54).
 * After a complaint is filed against the farm, does the observation surface
 * the complaint chain, the alert and a working enabling tool?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-complaint-observation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyCommunityComplaintEvents,
  recordNeighbourComplaint,
} from '../../../../src/farmbench/engine/community.ts';

const catalog = await loadCatalogBundle();
const base = await createRun({ seed: '1', catalog });
const day = 30;
const night = { yearIndex: 0, day, phase: 'night' as const, ticks: (day - 1) * 4 + 3, hour: 21 };
const morning = { yearIndex: 0, day: day + 1, phase: 'morning' as const, ticks: (day - 1) * 4 + 4, hour: 6 };

const nuisance = {
  ...base.state,
  clock: night,
  fields: base.state.fields.map((f, i) => (i === 0 ? { ...f, erosionLossKgHa: 40 } : f)),
} as any;
const complained = applyCommunityComplaintEvents(nuisance, night as any);
const morningState = { ...complained, clock: morning };

const session = createSession({ ...base, state: morningState });
const obs = await invokeTool(session, 'get_observation', {});
const community = await invokeTool(session, 'get_community', {});
const data: any = obs.data;

const out = {
  seed: '1',
  complaintChainInObservation: data?.externalities?.community?.complaintChain,
  standingLedgerInObservation: data?.externalities?.community?.standingLedger?.map(
    (n: any) => ({ id: n.id, standing: n.standing, complaints: n.complaints }),
  ),
  communityAlerts: (data?.alerts ?? []).filter((a: any) =>
    String(a.id ?? '').startsWith('community:'),
  ),
  neighboursFieldInObservation: (data?.externalities?.neighbours ?? []).map(
    (n: any) => ({
      id: n.id,
      standing: n.standing,
      hasComplaintsField: Object.hasOwn(n, 'complaints'),
    }),
  ),
  getCommunityComplaintRecords: (community.data as any)?.complaintRecords,
};
console.log(JSON.stringify(out, null, 2));
