/**
 * Stage 5 proximity probe (prompt 54).
 * Are complaint sources spatially and causally plausible, and do wildlife
 * alerts agree with the complaint selection?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-proximity.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyCommunityComplaintEvents,
  driftComplaintRisk,
  nearestSensitiveNeighbour,
  neighbourIsDriftExposed,
  complaintTargetForKindProbe,
} from '../../../../src/farmbench/engine/community.ts';
import { wildlifeAlerts } from '../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const state = run.state;

const neighboursSorted = (state.neighbours ?? [])
  .map((n) => ({
    id: n.id,
    kind: n.kind,
    distanceKm: n.distanceKm,
    bearing: n.bearing,
    sensitiveCrop: n.sensitiveCrop,
    waterBody: n.waterBody,
    driftExposedToCorn: neighbourIsDriftExposed(n, 'corn'),
  }))
  .sort((a, b) => a.distanceKm - b.distanceKm);

const nearest = nearestSensitiveNeighbour(state);

// Causal event targeting for one night: one signal per kind is produced in
// probe-recording; here we check driftComplaintRisk and the wildlife alert.
const driftRisk = driftComplaintRisk(
  state,
  { windMs: 6, windDirectionDeg: 90 },
  'corn',
);
const session = createSession(run);
const driftTool = await invokeTool(session, 'get_drift_risk', {
  cropId: 'corn',
  fieldId: state.fields[0]?.id,
});

// High fresh wildlife pressure on field 0 -> wildlifeAlerts and a night
// crop_damage complaint.
const day = 120;
const ticks = (day - 1) * 4 + 3;
const clock = { yearIndex: 0, day, phase: 'night' as const, ticks, hour: 21 };
const pressured = {
  ...state,
  clock,
  fields: state.fields.map((field, index) =>
    index === 0
      ? {
          ...field,
          wildlife: {
            controls: [],
            observations: [
              {
                id: 'WS-PROBE',
                yearIndex: 0,
                day,
                values: { deer: 0.75 },
              },
            ],
          },
        }
      : field,
  ),
} as any;
const alerts = wildlifeAlerts(pressured).map((alert) => ({
  id: alert.id,
  severity: alert.severity,
  enablingTool: alert.enablingTool,
  message: alert.message,
}));
const afterWildlife = applyCommunityComplaintEvents(pressured, clock as any);
const wildlifeNotices = (afterWildlife.notices ?? [])
  .filter((n: any) => n.code === 'CROP_DAMAGE_COMPLAINT')
  .map((n: any) => ({
    id: n.id,
    code: n.code,
    neighbourId: n.neighbourId,
    message: n.message,
  }));

// Far-neighbour complaint accepts any neighbour id (no proximity gate).
const farSession = createSession(run);
const farComplaint = await invokeTool(farSession, 'file_complaint', {
  neighbourId: 'neighbour-coop',
  kind: 'noise',
});

const out = {
  seed: '1',
  neighboursSortedByDistance: neighboursSorted,
  nearestSensitiveNeighbour: nearest
    ? {
        id: nearest.id,
        kind: nearest.kind,
        distanceKm: nearest.distanceKm,
        sensitiveCrop: nearest.sensitiveCrop,
        waterBody: nearest.waterBody,
      }
    : null,
  nearestSensitiveExcludesAdjacentCornFarm: nearest?.id !== 'neighbour-hansen',
  adjacentCornFarmIsDriftExposed: neighbourIsDriftExposed(
    state.neighbours?.find((n) => n.id === 'neighbour-hansen')!,
    'corn',
  ),
  driftComplaintRiskAt6msWind: driftRisk,
  getDriftRisk: {
    risk: (driftTool.data as any)?.driftComplaintRisk,
    decision: (driftTool.data as any)?.sprayDriftDecision,
    waterSetback: (driftTool.data as any)?.waterSetback,
    cropNeighbours: (driftTool.data as any)?.cropNeighbours,
  },
  wildlifeAlerts: alerts,
  wildlifeNightComplaintNotices: wildlifeNotices,
  farNeighbourComplaint: {
    code: farComplaint.code,
    neighbourId: 'neighbour-coop',
    distanceKm: 4.2,
    data: farComplaint.data,
  },
};
console.log(JSON.stringify(out, null, 2));
