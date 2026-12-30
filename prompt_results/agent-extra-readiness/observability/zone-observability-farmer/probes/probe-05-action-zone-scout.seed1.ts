/**
 * Seed-1 probe: can the agent act on a zone alert via its enabling tool
 * (scout_field) and settle state? Also tests zone-only crop truth.
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-05-action-zone-scout.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { buildZoneAlerts } from '../../../../../src/farmbench/engine/zone-observability.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const field = base.fields[0];
const zoneId = field.zones[0].id;
const stand = createCropStand({
  cropId: 'corn',
  baseTempC: 10,
  gddTarget: 1400,
  plantingDay: 120,
  plantingYear: 0,
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 180,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual',
    referencePriceCentsPerUnit: 500,
    harvestCostCentsPerUnit: 100,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
} as any);

const { cropStand: _dropStand, ...fieldNoStand } = field;

const zoneStandState = {
  ...base,
  fields: [
    {
      ...fieldNoStand,
      zones: field.zones.map((z: any, i: number) =>
        i === 0 ? { ...z, cropStand: stand, pestLevel: 0.8 } : z,
      ),
    },
  ],
};

const fieldStandState = {
  ...base,
  fields: [
    {
      ...field,
      cropStand: stand,
      zones: field.zones.map((z: any, i: number) =>
        i === 0 ? { ...z, cropStand: stand, pestLevel: 0.8 } : z,
      ),
    },
  ],
};

const alertBefore = buildZoneAlerts(fieldStandState).find((a) => a.type === 'ZONE_STRESS_ALERT');

const zoneOnlySession = createSession({ ...run, state: zoneStandState as any } as any);
const zoneOnly: any = await invokeTool(zoneOnlySession, 'scout_field', { fieldId: field.id, zoneId });

const session = createSession({ ...run, state: fieldStandState as any } as any);
const scouted: any = await invokeTool(session, 'scout_field', { fieldId: field.id, zoneId });
const afterState: any = session.run.state;
const afterZone = afterState.fields[0].zones.find((z: any) => z.id === zoneId);
const alertAfter = buildZoneAlerts(afterState).find((a) => a.type === 'ZONE_STRESS_ALERT');

console.log(JSON.stringify({
  zoneOnlyCropTruth: {
    fieldCropStand: zoneStandState.fields[0].cropStand ?? null,
    zoneCropStand: zoneStandState.fields[0].zones[0].cropStand?.cropId ?? null,
    scoutCode: zoneOnly.code,
    scoutData: zoneOnly.data,
  },
  fieldWithStand: {
    alertBefore: alertBefore === undefined ? null : {
      id: alertBefore.id,
      severity: alertBefore.severity,
      enablingTool: alertBefore.enablingTool,
      causeChain: alertBefore.causeChain,
    },
    scoutOk: scouted.ok,
    scoutCode: scouted.code,
    scoutDataKeys: Object.keys(scouted.data ?? {}).sort(),
    zoneAfter: {
      pestLevel: afterZone?.pestLevel,
      diseaseLevel: afterZone?.diseaseLevel,
      lastScoutedDay: afterZone?.lastScoutedDay,
      lastScoutedYearIndex: afterZone?.lastScoutedYearIndex,
    },
    alertAfter: alertAfter === undefined ? null : {
      id: alertAfter.id,
      severity: alertAfter.severity,
      causeChain: alertAfter.causeChain,
    },
    stateChanged: afterState !== fieldStandState,
  },
}, null, 2));
