/**
 * Probe 02 — plan fanout and mixed-field notice, seed 1.
 * 1. Direct `planPlantFanout` / `planHarvestFanout` / `mixedFieldNotice` on field zones.
 * 2. Live `plant_field` on a heterogeneous field (Z-01 occupied, Z-02 free)
 *    to check the MIXED_FIELD_USE_ZONE_TOOL notice and per-zone outcome lines.
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/probe-02-fanout-mixed-notice.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  mixedFieldNotice,
  planHarvestFanout,
  planPlantFanout,
} from '../../../../../src/farmbench/engine/zone-fanout.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const field = run.state.fields[0]!;
const zones = field.zones!;
const plantInput = {
  cropId: 'corn',
  day: 120,
  yearIndex: 0,
  soilTempC: 20,
  catalogMaxYield: 220,
};

const allOk = planPlantFanout(zones, zones.map((zone) => zone.id), plantInput);
const duplicates = planPlantFanout(zones, ['Z-01', 'Z-01', 'Z-02'], plantInput);

const plantedZones = plantZone(zones, {
  fieldId: field.id,
  zoneId: 'Z-01',
  cropId: 'corn',
  day: 120,
  yearIndex: 0,
  zoneAcres: zones[0]!.acres,
  soilTempC: 20,
  catalogMaxYield: 220,
  referencePriceCentsPerUnit: 450,
});
const mixedPlant = planPlantFanout(plantedZones, ['Z-01', 'Z-02'], plantInput);
const mixedNotice = mixedFieldNotice(field.id, 'plant', mixedPlant);

const mature = plantedZones.map((zone) =>
  zone.id !== 'Z-01' || zone.cropStand === undefined
    ? zone
    : {
        ...zone,
        cropStand: {
          ...zone.cropStand,
          stage: 'mature' as const,
          gddAccrued: zone.cropStand.gddTarget,
        },
      },
);
const mixedHarvest = planHarvestFanout(mature, ['Z-01', 'Z-02'], 240, 0);
const harvestNotice = mixedFieldNotice(field.id, 'harvest', mixedHarvest);

// ---- Live booking on a heterogeneous field: plant Z-01 by zone, then whole-field plant.
const seedUnits = 33_500 * field.acres * 3;
let staged: FarmState = {
  ...run.state,
  clock: { yearIndex: 0, day: 120, phase: 'morning', ticks: 119 * 4 },
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-PROBE-SEED-CORN',
      productId: 'seed-corn',
      quantity: seedUnits,
      unit: 'seeds',
      valueCents: seedUnits,
    },
  ],
};
const session = createSession({ ...run, state: staged });
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const zonedPlant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * 20,
  zoneId: 'Z-01',
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const beforeState = session.run.state;
const noticesBefore = beforeState.notices.length;
for (let i = 0; i < 12; i += 1) {
  await invokeTool(session, 'end_phase', {});
  if (
    session.run.state.workOrders.some(
      (order) => order.operation === 'plant' && order.status === 'complete',
    )
  ) {
    break;
  }
}
const wholePlant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * 40,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const noticeRead = await invokeTool(session, 'get_notices', {});
const noticeReadHasMixed = JSON.stringify(noticeRead.data).includes(
  'MIXED_FIELD_USE_ZONE_TOOL',
);
const lastOrder = session.run.state.workOrders.at(-1);

const out = {
  seed,
  fieldId: field.id,
  zoneIds: zones.map((zone) => zone.id),
  planPlantFanout: {
    allOk,
    duplicates,
    mixedPlant,
    mixedNotice,
  },
  planHarvestFanout: {
    mixedHarvest,
    harvestNotice,
  },
  liveMixedPlantBooking: {
    zonedPlant: { code: zonedPlant.code, id: (zonedPlant.data as any)?.id },
    wholePlant: {
      code: wholePlant.code,
      zoneResults: (wholePlant.data as any)?.zoneResults ?? null,
      notices: (wholePlant.data as any)?.notices ?? null,
    },
    bookedWorkOrderZones: lastOrder?.zones ?? null,
    noticesBefore,
    noticesAfter: session.run.state.notices.length,
    mixedNoticePersistedInState: JSON.stringify(
      session.run.state.notices,
    ).includes('MIXED_FIELD_USE_ZONE_TOOL'),
    mixedNoticeVisibleFromGetNotices: noticeReadHasMixed,
  },
};
console.log(JSON.stringify(out, null, 2));
