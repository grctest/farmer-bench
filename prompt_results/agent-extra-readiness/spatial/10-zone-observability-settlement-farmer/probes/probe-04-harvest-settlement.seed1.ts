/**
 * Probe 04 — per-zone harvest and idempotent settlement, seed 1.
 * Plants both zones, holds them mature, harvests through harvest_field, reads
 * the minted lots, then re-runs applyZoneCompletion / applyZoneDECommit on the
 * completed order to check exactly-once settlement.
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/probe-04-harvest-settlement.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyZoneCompletion,
} from '../../../../../src/farmbench/engine/scheduler/zone-commit.ts';
import { applyZoneDECommit } from '../../../../../src/farmbench/engine/crop-zone-commit.ts';
import { stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import type { WorkOrderState } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';

const seed = '1';
const run = await createRun({ seed });
const field = run.state.fields[0]!;
const zoneIds = (field.zones ?? []).map((zone) => zone.id);
const seedUnits = 33_500 * field.acres * 2;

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
const phaseStep = async () => {
  let result = await invokeTool(session, 'end_phase', {});
  let leftReflection = false;
  if (result.code === 'PHASE_NOT_ALLOWED') {
    await invokeTool(session, 'end_day', {});
    leftReflection = true;
    result = await invokeTool(session, 'end_phase', {});
  }
  return { code: result.code, leftReflection };
};

await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * field.acres,
  zones: zoneIds,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const plantOrderId = (plant.data as any)?.id;
for (let i = 0; i < 12; i += 1) {
  await phaseStep();
  if (
    session.run.state.workOrders.some(
      (order) => order.id === plantOrderId && order.status === 'complete',
    )
  ) {
    break;
  }
}

// Stage both stands as mature, then move the clock into the corn harvest window.
const afterPlant = session.run.state;
const matureFields = afterPlant.fields.map((candidate) => ({
  ...candidate,
  zones: (candidate.zones ?? []).map((zone) =>
    zone.cropStand === undefined
      ? zone
      : {
          ...zone,
          cropStand: {
            ...zone.cropStand,
            stage: 'mature' as const,
            gddAccrued: zone.cropStand.gddTarget,
            qualityAccumulator: null,
            cumulativeQuality: 0.9,
            biologicalYieldPerAcre:
              zone.cropStand.yieldPotentialPerAcre * 0.9,
          },
        },
  ),
}));
// The clock jump below skips the shock expiry tick, so drop the live shock
// ledger instead of carrying an active record past its expiry day.
const { supplyShocks: _expiredShocks, ...afterPlantWithoutShocks } = afterPlant;
staged = {
  ...afterPlantWithoutShocks,
  clock: { yearIndex: 0, day: 250, phase: 'morning', ticks: 249 * 4 },
  fields: matureFields,
};
const harvestSession = createSession(
  { ...session.run, state: staged },
  undefined,
  undefined,
  { gridSnapshots: undefined },
);
const harvestPhaseStep = async () => {
  let result = await invokeTool(harvestSession, 'end_phase', {});
  let leftReflection = false;
  if (result.code === 'PHASE_NOT_ALLOWED') {
    await invokeTool(harvestSession, 'end_day', {});
    leftReflection = true;
    result = await invokeTool(harvestSession, 'end_phase', {});
  }
  return { code: result.code, leftReflection };
};
const harvest = await invokeTool(harvestSession, 'harvest_field', {
  fieldId: field.id,
  zones: zoneIds,
  machine_id: 'combine_class7',
  operatorId: 'W-owner',
  trafficOverride: true,
  frostOverride: true,
});
const harvestOrderId =
  (harvest.data as any)?.id ?? (harvest.data as any)?.workOrderId ?? null;
let phasesRun = 0;
for (let i = 0; i < 24; i += 1) {
  await harvestPhaseStep();
  phasesRun += 1;
  if (
    harvestSession.run.state.workOrders.some(
      (order) => order.id === harvestOrderId && order.status === 'complete',
    )
  ) {
    break;
  }
}
const afterHarvest = harvestSession.run.state;
const harvestOrder = afterHarvest.workOrders.find(
  (order) => order.id === harvestOrderId,
) as WorkOrderState | undefined;

// Re-commit tests on the completed harvest order.
const clock = afterHarvest.clock;
const firstCommit = harvestOrder
  ? applyZoneCompletion(afterHarvest, harvestOrder, zoneIds[0]!, clock)
  : null;
const firstDE = harvestOrder
  ? applyZoneDECommit(afterHarvest, harvestOrder, zoneIds[0]!, clock)
  : null;

// Committable-op idempotency seam: a completed till order with zones.
const tillOrder = harvestOrder
  ? ({
      ...harvestOrder,
      id: 'WO-PROBE-TILL',
      operation: 'till',
      effectData: undefined,
      committedZones: undefined,
      zones: zoneIds.map((id) => ({ id, acres: 20 })),
      zoneProgress: Object.fromEntries(zoneIds.map((id) => [id, 100])),
      status: 'complete',
    } as WorkOrderState)
  : null;
const tillFirst = tillOrder
  ? applyZoneCompletion(afterHarvest, tillOrder, zoneIds[0]!, clock)
  : null;
const tillSecond = tillOrder && tillFirst
  ? applyZoneCompletion(tillFirst.state, tillFirst.order, zoneIds[0]!, clock)
  : null;
const tillOrderSecondCallback = tillOrder && tillFirst
  ? applyZoneCompletion(tillFirst.state, tillOrder, zoneIds[0]!, clock)
  : null;

// A second harvest booking on the now-fallow field must not mint more lots.
const repeatHarvest = await invokeTool(harvestSession, 'harvest_field', {
  fieldId: field.id,
  zones: zoneIds,
  machine_id: 'combine_class7',
  operatorId: 'W-owner',
  trafficOverride: true,
});

const lots = afterHarvest.inventory.filter(
  (lot) => String(lot.id).startsWith(`L-${field.id}-Z-`),
);
const zonesAfter = (afterHarvest.fields[0]!.zones ?? []).map((zone) => ({
  zoneId: zone.id,
  cropId: zone.cropStand?.cropId ?? null,
  standStatus: zone.standStatus ?? null,
}));

const out = {
  seed,
  fieldId: field.id,
  plant: {
    code: plant.code,
    orderId: plantOrderId,
    completed: afterPlant.workOrders.find((order) => order.id === plantOrderId)
      ?.status,
  },
  harvest: {
    code: harvest.code,
    orderId: harvestOrderId,
    phasesRun,
    status: harvestOrder?.status ?? null,
    committedZones: harvestOrder?.committedZones ?? null,
    zoneProgress: harvestOrder?.zoneProgress ?? null,
  },
  lots: lots.map((lot: any) => ({
    id: lot.id,
    productId: lot.productId,
    zoneId: lot.zoneId,
    quantity: lot.quantity,
    unit: lot.unit,
    grade: lot.grade ?? null,
    valueCents: lot.valueCents,
    harvestReport: lot.harvestReport
      ? {
          yieldPotentialPerAcre: lot.harvestReport.yieldPotentialPerAcre,
          biologicalYieldPerAcre: lot.harvestReport.biologicalYieldPerAcre,
          harvestedYieldPerAcre: lot.harvestReport.harvestedYieldPerAcre,
          cumulativeDailyQuality: lot.harvestReport.cumulativeDailyQuality,
        }
      : null,
  })),
  zonesAfter,
  idempotency: {
    applyZoneCompletionOnCommittedZone: firstCommit
      ? { committed: firstCommit.committed, event: firstCommit.event }
      : null,
    applyZoneDECommitOnHarvestedZoneUnchanged: firstDE
      ? {
          stateUnchanged:
            stateHash(firstDE) === stateHash(afterHarvest),
        }
      : null,
    tillFirst: tillFirst
      ? {
          committed: tillFirst.committed,
          residue: (tillFirst.state.fields[0] as any)?.residueKgHa ?? null,
        }
      : null,
    tillSecondSameOrderAlreadyCommitted: tillOrderSecondCallback
      ? {
          committed: tillOrderSecondCallback.committed,
          stateUnchanged:
            stateHash(tillOrderSecondCallback.state) ===
            stateHash(tillFirst!.state),
        }
      : null,
    tillSecondWithCarriedCommitBit: tillSecond
      ? {
          committed: tillSecond.committed,
          stateUnchanged:
            stateHash(tillSecond.state) === stateHash(tillFirst!.state),
        }
      : null,
    repeatedHarvestCode: repeatHarvest.code,
    lotsAfterRepeat: harvestSession.run.state.inventory.filter(
      (lot) => String(lot.id).startsWith(`L-${field.id}-Z-`),
    ).length,
  },
};
console.log(JSON.stringify(out, null, 2));
