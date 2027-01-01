/**
 * Verification probe (post-fix) — mixed-field notice persistence + per-zone
 * stand observability, seed 1, realism_v1.
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/verify-impl-mixed-notice-observability.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const field = run.state.fields[0]!;
const zones = field.zones!;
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
await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * 20,
  zoneId: 'Z-01',
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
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
// Z-01 occupied, Z-02 free: whole-field plant fans out to Z-02 and must
// persist the mixed-field notice to state.notices.
const wholePlant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * 20,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const mixedPlant = wholePlant;
const notices = await invokeTool(session, 'get_notices', {});
const status = await invokeTool(session, 'get_field_status', {
  field_ids: [field.id],
});
const detail = await invokeTool(session, 'get_zone_detail', {
  fieldId: field.id,
  zoneId: 'Z-01',
});
const stateNotice = session.run.state.notices.find(
  (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
);
const statusZone = ((status.data as any).fields?.[0]?.zones ?? []).find(
  (zone: any) => zone.zoneId === 'Z-01',
);
const detailData = detail.data as any;
console.log(
  JSON.stringify(
    {
      seed,
      wholePlantCode: wholePlant.code,
      mixedPlantCode: mixedPlant.code,
      mixedPlantZoneResults: (mixedPlant.data as any)?.zoneResults ?? null,
      stateNotice: stateNotice ?? null,
      getNoticesHasMixed: JSON.stringify(notices.data).includes(
        'MIXED_FIELD_USE_ZONE_TOOL',
      ),
      fieldStatusZone: {
        standStatus: statusZone?.standStatus ?? null,
        plantingDay: statusZone?.plantingDay ?? null,
        plantingYear: statusZone?.plantingYear ?? null,
        gddAccrued: statusZone?.gddAccrued ?? null,
        gddTarget: statusZone?.gddTarget ?? null,
        cumulativeQuality: statusZone?.cumulativeQuality ?? null,
      },
      zoneDetail: {
        standStatus: detailData?.standStatus ?? null,
        plantingDay: detailData?.plantingDay ?? null,
        plantingYear: detailData?.plantingYear ?? null,
        gddAccrued: detailData?.gddAccrued ?? null,
        gddTarget: detailData?.gddTarget ?? null,
        cumulativeQuality: detailData?.cumulativeQuality ?? null,
      },
    },
    null,
    2,
  ),
);
