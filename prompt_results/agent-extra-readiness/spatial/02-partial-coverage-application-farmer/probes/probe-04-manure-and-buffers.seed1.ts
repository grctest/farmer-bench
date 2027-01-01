/**
 * Fixed-seed probe 4 — manure / buffers on a partial pass.
 * (a) direct applyManureToZones with workedFraction 1 / 0.5 and a water setback
 * (b) bufferMaskBlocked truth
 * (c) live `apply_manure` tool on the seed-1 zoned field: does it touch the
 *     zone soils / grid, and does `acres: 20` dilute across the whole field?
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';
import {
  applyManureToZones,
  bufferMaskBlocked,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const field = run.state.fields[0];
const baseSoil = (field.zoneSoils as any)?.['Z-01'] ?? field.soil;
const zones: any[] = [
  { id: 'Z-01', acres: 20, soil: { ...baseSoil } },
  { id: 'Z-02', acres: 20, soil: { ...baseSoil } },
];
const read = (zs: any[]) =>
  Object.fromEntries(
    zs.map((z) => [
      z.id,
      {
        n: Math.round(z.soil.nitrogenKgHa * 10) / 10,
        om: Math.round(z.soil.organicMatterPct * 1000) / 1000,
      },
    ]),
  );

const out: any = { seed: '1', baseN: baseSoil.nitrogenKgHa };

out.zoneKernel = applyManureToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-M1',
  speciesId: 'swine',
  manureKg: 20000,
  targetZoneIds: ['Z-01'],
  targetAcres: 20,
  fieldAcres: 40,
  applicationMethod: 'surface_broadcast',
  yearIndex: 0,
  day: 150,
  distanceToWaterM: 400,
  distanceToWellM: 400,
  distanceToHouseM: 800,
  workedFraction: 1,
});
// trim the returned state arrays from the capture
out.zoneKernel = {
  after: read(out.zoneKernel.zones),
  setbackBreach: out.zoneKernel.setbackBreach,
  winterBan: out.zoneKernel.winterBan,
  efficacyFactor: out.zoneKernel.efficacyFactor,
  log: out.zoneKernel.log,
};

const half = applyManureToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-M2',
  speciesId: 'swine',
  manureKg: 20000,
  targetZoneIds: ['Z-01'],
  targetAcres: 20,
  fieldAcres: 40,
  applicationMethod: 'surface_broadcast',
  yearIndex: 0,
  day: 150,
  workedFraction: 0.5,
});
out.halfWorkedFraction = {
  after: read(half.zones),
  logRatePerAcre: half.log[0]?.ratePerAcre,
  logWorkedFraction: half.log[0]?.workedFraction,
};

const breach = applyManureToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-M3',
  speciesId: 'swine',
  manureKg: 20000,
  targetZoneIds: ['Z-01'],
  targetAcres: 20,
  fieldAcres: 40,
  applicationMethod: 'surface_broadcast',
  yearIndex: 0,
  day: 150,
  distanceToWaterM: 10,
  distanceToWellM: 400,
  distanceToHouseM: 800,
  workedFraction: 1,
});
out.setbackBreachInput = {
  after: read(breach.zones),
  setbackBreach: breach.setbackBreach,
  efficacyFactor: breach.efficacyFactor,
};

out.bufferMaskBlocked = {
  insideSetback: bufferMaskBlocked(20, 30),
  outsideSetback: bufferMaskBlocked(50, 30),
  unknownDistance: bufferMaskBlocked(undefined, 30),
};

// (c) live tool path: inject a herd with manure and call apply_manure.
const herd = {
  id: 'H-PROBE',
  speciesId: 'swine',
  manureKg: 50000,
  head: 100,
} as any;
const herdState = {
  ...run.state,
  livestock: [...(run.state.livestock ?? []), herd],
} as any;
const tool = findTool('apply_manure');
const soilOf = (st: any) => ({
  fieldN: Math.round(st.fields[0].soil.nitrogenKgHa * 100) / 100,
  z1N: Math.round(st.fields[0].zoneSoils!['Z-01']!.nitrogenKgHa * 100) / 100,
  z2N: Math.round(st.fields[0].zoneSoils!['Z-02']!.nitrogenKgHa * 100) / 100,
});
const before = soilOf(herdState);
const ctx: any = { seed: '1', catalog };
const res: any = tool!.invoke(herdState, {
  herd_id: 'H-PROBE',
  field_id: 'F-001',
  manure_kg: 20000,
  application_method: 'surface_broadcast',
  acres: 20,
}, ctx);
const after = soilOf(res.state);
out.liveApplyManure = {
  code: res.code,
  soilBefore: before,
  soilAfter: after,
  fieldDeltaN: Math.round((after.fieldN - before.fieldN) * 100) / 100,
  z1DeltaN: Math.round((after.z1N - before.z1N) * 100) / 100,
  z2DeltaN: Math.round((after.z2N - before.z2N) * 100) / 100,
  zoomedAccepted: (tool!.invoke(herdState, {
    herd_id: 'H-PROBE',
    field_id: 'F-001',
    manure_kg: 1000,
    application_method: 'surface_broadcast',
    zoneId: 'Z-01',
  }, ctx) as any).code,
  zoneApplicationLogsPresent: res.state.fields[0].zoneApplicationLogs !== undefined,
};

const zonedRes: any = tool!.invoke(herdState, {
  herd_id: 'H-PROBE',
  field_id: 'F-001',
  manure_kg: 20000,
  application_method: 'surface_broadcast',
  zoneId: 'Z-01',
}, ctx);
const zonedAfter = soilOf(zonedRes.state);
out.zoneScopedApplyManure = {
  code: zonedRes.code,
  fieldDeltaN: Math.round((zonedAfter.fieldN - before.fieldN) * 100) / 100,
  z1DeltaN: Math.round((zonedAfter.z1N - before.z1N) * 100) / 100,
  z2DeltaN: Math.round((zonedAfter.z2N - before.z2N) * 100) / 100,
  hasLog:
    Object.values(zonedRes.state.fields[0].zoneApplicationLogs ?? {}).flat()
      .length > 0,
};
out.unknownZoneApplyManure = {
  code: (tool!.invoke(herdState, {
    herd_id: 'H-PROBE',
    field_id: 'F-001',
    manure_kg: 1000,
    application_method: 'surface_broadcast',
    zoneId: 'Z-99',
  }, ctx) as any).code,
};

console.log(JSON.stringify(out, null, 2));
