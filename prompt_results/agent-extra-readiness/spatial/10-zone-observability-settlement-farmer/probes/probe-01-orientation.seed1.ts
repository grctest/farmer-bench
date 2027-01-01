/**
 * Probe 01 — orientation under realism_v1, seed 1.
 * Does the public read surface expose each field zone and its crop state
 * before the agent acts?
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = () => session.run.state;
const field = state().fields[0]!;

const fieldStatusWithFlag = await invokeTool(session, 'get_field_status', {
  field_ids: [field.id],
  include_zones: true,
});
const fieldStatus = await invokeTool(session, 'get_field_status', {
  field_ids: [field.id],
});
const zoneDetail = await invokeTool(session, 'get_zone_detail', {
  fieldId: field.id,
  zoneId: field.zones![0]!.id,
});
const observation = buildObservation(state(), { catalog });
const keysOf = (value: unknown) =>
  value !== null && typeof value === 'object'
    ? Object.keys(value as object).sort()
    : [];

const fieldRow =
  ((fieldStatus.data as any)?.fields ??
    (fieldStatus.data as any)?.items ??
    [])[0] ?? {};
const zoneRow = (zoneDetail.data as any) ?? {};

const out = {
  seed,
  rulesetId: (state() as any).runConfig?.rulesetId ?? null,
  fieldId: field.id,
  fieldAcres: field.acres,
  fieldZones: (field.zones ?? []).map((zone: any) => ({
    id: zone.id,
    acres: zone.acres,
    cropStand: zone.cropStand ?? null,
    standStatus: zone.standStatus ?? null,
    yieldPotentialPct: zone.yieldPotentialPct ?? null,
  })),
  getFieldStatus: {
    code: fieldStatus.code,
    codeWithIncludeZonesFlag: fieldStatusWithFlag.code,
    includeZonesFlagOk: fieldStatusWithFlag.code === 'OK',
    includeZonesFlagZones: (() => {
      const first =
        ((fieldStatusWithFlag.data as any)?.fields ??
          (fieldStatusWithFlag.data as any)?.items ??
          [])[0] ?? {};
      return Array.isArray(first.zones) ? first.zones.length : 0;
    })(),
    rowKeys: keysOf(fieldRow),
    hasZones: Array.isArray(fieldRow.zones),
    zones: (fieldRow.zones ?? []).map((zone: any) => ({
      keys: keysOf(zone),
      zoneId: zone.zoneId ?? zone.id,
      cropId: zone.cropId ?? null,
      stage: zone.stage ?? null,
      gdd: zone.gdd ?? zone.gddAccrued ?? null,
      standStatus: zone.standStatus ?? null,
      yieldPotentialPct: zone.yieldPotentialPct ?? null,
    })),
  },
  getZoneDetail: {
    code: zoneDetail.code,
    rowKeys: keysOf(zoneRow),
    zoneId: zoneRow.zoneId ?? null,
    cropId: zoneRow.cropId ?? null,
    stage: zoneRow.stage ?? null,
    gdd: zoneRow.gdd ?? zoneRow.gddAccrued ?? null,
    standStatus: zoneRow.standStatus ?? null,
    yieldPotentialPct: zoneRow.yieldPotentialPct ?? null,
    hasGrid: zoneRow.grid !== null && zoneRow.grid !== undefined,
  },
  observation: {
    topLevelKeys: keysOf(observation),
    mentionsZones: JSON.stringify(observation).includes('Z-01'),
    zoneKeyPresent: 'zones' in (observation as object),
  },
  noticeTool: (await invokeTool(session, 'get_notices', {})).code,
};
console.log(JSON.stringify(out, null, 2));
