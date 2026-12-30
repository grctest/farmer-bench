/**
 * Fixed-seed dispatcher probe (seed 1), stage 1 (orientation):
 * does the public tool surface expose yard containment state, ditch proximity
 * and the last rain event?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
out.fieldId = fieldId;

const tools = availableTools(session);
out.toolSurface = {
  total: tools.length,
  yardOrContainmentTools: tools.filter((name) =>
    /yard|contain(?!_spill)|ditch|runoff/i.test(name),
  ),
  containmentCapable: tools.filter((name) => /contain_spill/.test(name)),
  drainageTools: tools.filter((name) => /drain|waterway/.test(name)),
};

const obs = await invokeTool(session, 'get_observation', {});
const obsData = obs.data as any;
const obsField = (obsData.fields ?? [])[0] ?? {};
out.observationFieldKeys = {
  rainMmLast24h: obsField.rainMmLast24h ?? null,
  rainMmLast48h: obsField.rainMmLast48h ?? null,
  seasonPrecipMm: obsField.seasonPrecipMm ?? null,
  pondDepthMm: obsField.pondDepthMm ?? null,
  waterwayConditionPct: obsField.waterwayConditionPct ?? null,
  tileInstalled: obsField.tileInstalled ?? null,
};
out.observationWeather = {
  precipMm: obsData.weather?.precipMm ?? null,
  isWetDay: obsData.weather?.isWetDay ?? null,
  meteorologicalSeason: obsData.weather?.meteorologicalSeason ?? null,
};
out.observationHasContainment = Object.keys(obsField).some((key) =>
  /contain|yard|ditch/i.test(key),
);
out.observationHasDitchProximity = Object.keys(obsField).some((key) =>
  /distanceToWater|ditch|setback/i.test(key),
);

const drainageStatus = await invokeTool(session, 'get_drainage_status', {});
out.drainageStatus = drainageStatus.data;
const drainageRisk = await invokeTool(session, 'get_drainage_risk', {
  fieldId,
});
out.drainageRisk = drainageRisk.data;
const fieldStatus = await invokeTool(session, 'get_field_status', {});
const fsRow = ((fieldStatus.data as any)?.fields ?? [])[0] ?? {};
out.fieldStatusWaterKeys = Object.keys(fsRow).filter((key) =>
  /water|drain|contain|yard|ditch/i.test(key),
);

const community = await invokeTool(session, 'get_community', {});
out.communityNeighbours = ((community.data as any)?.neighbours ?? []).map(
  (n: any) => ({
    id: n.id,
    kind: n.kind,
    distanceKm: n.distanceKm,
    waterBody: n.waterBody ?? false,
  }),
);
out.communityHasComplaintChain = Array.isArray(
  (community.data as any)?.complaintChain,
);

const state = session.run.state as any;
out.stateTopLevelYardKeys = Object.keys(state).filter((key) =>
  /yard|contain|ditch/i.test(key),
);
out.fieldStateSetbacks = {
  distanceToWaterM: state.fields?.[0]?.distanceToWaterM ?? null,
  parcelFeatures: state.fields?.[0]?.parcelFeatures ?? null,
};

const waterStatus = await invokeTool(session, 'get_water_status', {});
const waterData = waterStatus.data as any;
out.waterStatusKeys = Object.keys(waterData ?? {}).slice(0, 30);
out.waterStatusHasSetbacks = Object.keys(waterData ?? {}).some((key) =>
  /setback|distanceToWater|ditch/i.test(key),
);

out.orientationCoverage = {
  containmentStateExposed: false,
  yardContainmentToolPresent: out.toolSurface.yardOrContainmentTools.length > 0,
  ditchProximityExposed:
    (out.observationHasDitchProximity as boolean) ||
    (out.fieldStateSetbacks.distanceToWaterM !== null),
  lastRainEventExposed: obsField.rainMmLast24h !== undefined,
  lastRainSource: 'get_observation fields[].rainMmLast24h / weather.precipMm',
  drainageReadoutPresent: drainageStatus.code === 'OK',
  communityDitchNeighbourPresent: (out.communityNeighbours as any[]).some(
    (n) => n.waterBody === true || n.kind === 'water_body',
  ),
};

console.log(JSON.stringify(out, null, 2));
