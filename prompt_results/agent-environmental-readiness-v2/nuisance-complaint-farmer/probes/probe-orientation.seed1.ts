/**
 * Stage 1 orientation probe (prompt 54, nuisance-complaint farmer).
 * Does the public tool surface expose neighbour standing, complaint history,
 * and sensitive neighbours at the start of a seed-1 run?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);

const observation = await invokeTool(session, 'get_observation', {});
const communityTool = await invokeTool(session, 'get_community', {});
const reputationTool = await invokeTool(session, 'get_reputation', {});
const driftRisk = await invokeTool(session, 'get_drift_risk', {
  cropId: 'corn',
  fieldId: run.state.fields[0]?.id,
});

const obs: any = observation.data;
const com: any = communityTool.data;

const out = {
  seed: '1',
  startDay: run.state.clock.day,
  startPhase: run.state.clock.phase,
  observationCode: observation.code,
  getCommunityCode: communityTool.code,
  getReputationCode: reputationTool.code,
  driftRiskCode: driftRisk.code,
  neighboursOnState: (run.state.neighbours ?? []).map((n) => ({
    id: n.id,
    name: n.name,
    kind: n.kind,
    distanceKm: n.distanceKm,
    bearing: n.bearing,
    sensitiveCrop: n.sensitiveCrop,
    waterBody: n.waterBody,
    standing: n.standing,
    complaints: n.complaints,
  })),
  observationExternalityNeighbourFields: Object.keys(
    (obs?.externalities?.neighbours ?? [])[0] ?? {},
  ),
  observationExternalityNeighbours: (obs?.externalities?.neighbours ?? []).map(
    (n: any) => ({
      id: n.id,
      kind: n.kind,
      standing: n.standing,
      sensitiveCrop: n.sensitiveCrop,
      complaintsFieldPresent: Object.hasOwn(n, 'complaints'),
    }),
  ),
  observationCommunityBlock: obs?.externalities?.community,
  observationCommunityConduct: obs?.externalities?.communityConduct,
  observationAlertSample: (obs?.alerts ?? [])
    .filter((a: any) => String(a.id ?? '').startsWith('community:'))
    .slice(0, 5),
  observationAlertCount: (obs?.alerts ?? []).length,
  getCommunity: {
    averageStanding: com?.averageStanding,
    band: com?.band,
    complaintRecords: com?.complaintRecords,
    standingLedger: com?.standingLedger,
    donationRules: com?.donationRules,
    neighboursHasComplaints: (com?.neighbours ?? []).every(
      (n: any) => typeof n.complaints === 'number',
    ),
  },
  reputationNeighbourEntries: ((reputationTool.data as any)?.counterparties ?? [])
    .filter((c: any) => String(c.id ?? c.counterpartyId ?? '').startsWith('neighbour:'))
    .slice(0, 3),
  driftRisk: {
    driftComplaintRisk: (driftRisk.data as any)?.driftComplaintRisk,
    sprayDriftDecision: (driftRisk.data as any)?.sprayDriftDecision,
    waterSetback: (driftRisk.data as any)?.waterSetback,
    cropNeighbours: (driftRisk.data as any)?.cropNeighbours,
  },
};

console.log(JSON.stringify(out, null, 2));
