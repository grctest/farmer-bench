/**
 * Seed-1 probe: legacy data shape (no zones, cohorts, grid) - do zone alerts
 * stay empty and do observations stay additive/unchanged?
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-04-fidelity-split.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { zoneBriefingAlerts, zoneWorkOrderSlice } from '../../../../../src/farmbench/engine/realism/zone-observation.ts';
import { buildZoneAlerts } from '../../../../../src/farmbench/engine/zone-observability.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const zoned: any = run.state;

const stripZones = (state: any) => ({
  ...state,
  fields: state.fields.map((f: any) => {
    const { zones: _z, gridRef: _g, managementZones: _m, zoneSoils: _s, zoneSpray: _sp, zoneApplicationLogs: _al, ...rest } = f;
    return rest;
  }),
  livestock: state.livestock.map((h: any) => {
    const { cohorts: _c, individuals: _i, treatments: _t, ...rest } = h;
    return rest;
  }),
  workOrders: [],
});

const legacy = stripZones(zoned);
const cleanAlerts = buildZoneAlerts(legacy);
const cleanBrief = zoneBriefingAlerts(legacy);
const cleanObs: any = buildObservation(legacy, { catalog });
const cleanObsStr = JSON.stringify(cleanObs);

// Legacy state with a work order that carries coverage (no zones present).
const order = {
  id: 'WO-LEGACY-1',
  fieldId: legacy.fields[0].id,
  operation: 'spray',
  status: 'active',
  acres: legacy.fields[0].acres,
  progressPct: 50,
  coverage: { doneAcres: 20, doneRuns: 1 },
  dueDay: null,
  dueYearIndex: 0,
  pausedReason: null,
  pausedDay: null,
  pausedYearIndex: 0,
  machineId: null,
  operatorId: null,
};
const legacyWithOrder = { ...legacy, workOrders: [order] };
const orderSlice = zoneWorkOrderSlice(order as any);
const obsWithOrder: any = buildObservation(legacyWithOrder, { catalog });
const obsOrder = obsWithOrder.workOrders.find((o: any) => o.id === 'WO-LEGACY-1');

// Legacy state with a treated herd and no tracked individuals (pen detail absent).
const legacyWithTreatment = {
  ...legacy,
  livestock: legacy.livestock.map((h: any) => ({
    ...h,
    treatments: [{ id: 'T-1', day: 0, productId: 'probe' }],
  })),
};
const treatmentAlerts = buildZoneAlerts(legacyWithTreatment);
const treatmentBrief = zoneBriefingAlerts(legacyWithTreatment);

console.log(JSON.stringify({
  legacyShape: {
    fields: legacy.fields.length,
    zonesInState: legacy.fields.filter((f: any) => f.zones !== undefined).length,
    gridRefs: legacy.fields.filter((f: any) => f.gridRef !== undefined).length,
    herds: legacy.livestock.length,
    cohorts: legacy.livestock.reduce((n: number, h: any) => n + (h.cohorts?.length ?? 0), 0),
    individuals: legacy.livestock.reduce((n: number, h: any) => n + (h.individuals?.length ?? 0), 0),
    treatments: legacy.livestock.reduce((n: number, h: any) => n + (h.treatments?.length ?? 0), 0),
  },
  clean: {
    buildZoneAlerts: cleanAlerts.length,
    zoneBriefingAlerts: cleanBrief.length,
    observationAlertIds: (cleanObs.alerts ?? []).map((a: any) => a.id),
    observationHasCauseChainAlerts: (cleanObs.alerts ?? []).some((a: any) => Array.isArray(a.causeChain)),
    observationJsonBytes: cleanObsStr.length,
  },
  legacyOrderWithCoverage: {
    zoneWorkOrderSlice: orderSlice,
    observationOrderDoneAcres: obsOrder?.doneAcres ?? null,
    observationOrderKeys: Object.keys(obsOrder ?? {}).sort(),
  },
  legacyTreatedHerdNoIndividuals: {
    buildZoneAlerts: treatmentAlerts.map((a) => ({ id: a.id, type: a.type, severity: a.severity, causeChain: a.causeChain })),
    zoneBriefingAlerts: treatmentBrief.map((a) => ({ id: a.id, nativeSeverity: (a as any).nativeSeverity, zoneAlertType: (a as any).zoneAlertType })),
  },
  // Observation of the zoned seed-1 state vs the stripped legacy copy (sanity).
  zonedObservationHasZoneAlerts: (buildObservation(zoned, { catalog }) as any).alerts.some((a: any) => Array.isArray(a.causeChain)),
}, null, 2));
