/**
 * Fixed-seed probe 1 — what the agent sees before requesting a half-field pass.
 * Seed 1, day 119 morning (planting window). Reads via the public tool surface.
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const day = 119;
const seeded = {
  ...run,
  state: {
    ...run.state,
    clock: { yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 },
  },
};
const session = createSession(seeded);
const call = (n: string, a: any = {}) => invokeTool(session, n, a);
const keysOf = (v: unknown): string[] =>
  v !== null && typeof v === 'object' ? Object.keys(v as object).sort() : [];

const fields = await call('get_fields');
const getFieldsArray = Array.isArray(fields.data) ? (fields.data as any[]) : [];
const fieldRow = getFieldsArray[0] ?? {};
const status = await call('get_field_status', { field_ids: ['F-001'] });
const statusRow = ((status.data as any)?.fields ?? [])[0] ?? status.data ?? {};
const statusWithUndocumentedFlag = await call('get_field_status', {
  field_ids: ['F-001'],
  include_zones: true,
});
const statusWithCamelFieldId = await call('get_field_status', {
  fieldId: 'F-001',
  include_zones: true,
});
const statusWithoutZones = await call('get_field_status', {
  fieldId: 'F-001',
  include_zones: false,
});
const workOrders = await call('get_work_orders');
const workOrderRows = Array.isArray(workOrders.data)
  ? (workOrders.data as any[])
  : [];
const zoneDetail = await call('get_zone_detail', { fieldId: 'F-001', zoneId: 'Z-01' });
const grid = await call('get_grid_status', { fieldId: 'F-001' });
const gridRow = ((grid.data as any)?.grids ?? [])[0] ?? {};
const drift = await call('get_drift_risk', { fieldId: 'F-001' });
const sprayStop = await call('get_spray_stop_status', { fieldId: 'F-001' });

const fieldJson = JSON.stringify(fieldRow);
const statusJson = JSON.stringify(statusRow);
const zoneJson = JSON.stringify(zoneDetail.data);
const gridJson = JSON.stringify(gridRow);

const out: any = {
  seed: '1',
  clock: session.run.state.clock,
  getFields: {
    code: fields.code,
    rows: getFieldsArray.length,
    rowKeys: keysOf(fieldRow),
    zones: (fieldRow.zones ?? []).map((z: any) => ({
      id: z.id,
      acres: z.acres,
    })),
    exposesCoverageMask: /doneRuns|coverageMask|workedFraction/i.test(fieldJson),
    exposesSetbacks: /distanceToWaterM|distanceToWellM|distanceToHouseM/i.test(fieldJson),
  },
  getFieldStatus: {
    code: status.code,
    includeZonesFlagAccepted: statusWithUndocumentedFlag.code,
    camelFieldIdAccepted: statusWithCamelFieldId.code,
    includeZonesFalseOmitsZones:
      ((statusWithoutZones.data as any)?.fields ?? [])[0]?.zones === undefined,
    rowKeys: keysOf(statusRow),
    zoneRowKeys: keysOf((statusRow.zones ?? [])[0]),
    zones: (statusRow.zones ?? []).map((z: any) => ({
      zoneId: z.zoneId,
      acres: z.acres,
      hasBurn: z.burn !== undefined,
      hasSprayDamage: z.sprayDamage !== undefined,
      hasApplicationLog: Array.isArray(z.applicationLog),
    })),
    hasSetbacks: /distanceToWaterM|distanceToWellM|distanceToHouseM|bufferM/i.test(statusJson),
    hasCoverageMask: /doneRuns|coverageMask|workedFraction/i.test(statusJson),
    driftBand: statusRow.sprayStop?.driftBand ?? null,
  },
  workOrders: {
    code: workOrders.code,
    rows: workOrderRows.length,
    rowsWithCoverageRuns: workOrderRows.filter(
      (row) => row.coverageRuns !== undefined,
    ).length,
    rowsWithWorkedFraction: workOrderRows.filter(
      (row) => row.workedFraction !== undefined,
    ).length,
  },
  getZoneDetail: {
    code: zoneDetail.code,
    keys: keysOf(zoneDetail.data),
    acres: (zoneDetail.data as any)?.acres ?? null,
    hasSetback: /setback|distanceTo|buffer/i.test(zoneJson),
    hasCoverage: /coverage|workedFraction/i.test(zoneJson),
    hasSoil: /nitrogenKgHa|soil/i.test(zoneJson),
    hasApplicationLog: Array.isArray((zoneDetail.data as any)?.applicationLog),
    hasSprayDamage: (zoneDetail.data as any)?.sprayDamage !== undefined,
  },
  gridStatus: {
    code: grid.code,
    rowKeys: keysOf(gridRow),
    liveGridKeys: keysOf(gridRow.liveGrid),
    hasMask: /mask|doneRuns|workedFraction/i.test(gridJson),
    hasNutrientRaster: /nitrogenKgHa|phosphorusKgHa/i.test(gridJson),
    hasSprayDeposit: /sprayDeposit/i.test(gridJson),
  },
  driftRisk: {
    code: drift.code,
    windMs: drift.data?.windMs ?? null,
    bufferM: drift.data?.bufferM ?? null,
    waterSetback: drift.data?.waterSetback ?? null,
    decision: drift.data?.sprayDriftDecision ?? null,
  },
  sprayStop: {
    code: sprayStop.code,
    keys: keysOf(sprayStop.data),
    workWindow: sprayStop.data?.workWindow ?? null,
  },
};

console.log(JSON.stringify(out, null, 2));
