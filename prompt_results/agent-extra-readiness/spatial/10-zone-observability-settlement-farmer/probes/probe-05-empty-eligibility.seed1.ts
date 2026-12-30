/**
 * Probe 05 — all-zones-ineligible fanout edge, seed 1.
 * Checks what whole-field plant_field / harvest_field do when no zone is
 * eligible (all occupied for plant; all fallow for harvest).
 * Run: bun prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer/probes/probe-05-empty-eligibility.seed1.ts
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
const zoneIds = (field.zones ?? []).map((zone) => zone.id);
const plantedZones = (field.zones ?? []).reduce(
  (zones, zone) =>
    plantZone(zones, {
      fieldId: field.id,
      zoneId: zone.id,
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zone.acres,
      soilTempC: 20,
      catalogMaxYield: 220,
      referencePriceCentsPerUnit: 450,
    }),
  field.zones ?? [],
);
const seedUnits = 33_500 * field.acres * 2;
const occupiedState: FarmState = {
  ...run.state,
  clock: { yearIndex: 0, day: 125, phase: 'morning', ticks: 124 * 4 },
  fields: [{ ...field, zones: plantedZones }],
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-PROBE-SEED-CORN',
      productId: 'seed-corn',
      quantity: seedUnits,
      unit: 'seeds',
      valueCents: 33_500 * field.acres,
    },
  ],
};
const occupiedSession = createSession({ ...run, state: occupiedState });
await invokeTool(occupiedSession, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const seedBefore = occupiedSession.run.state.inventory.find(
  (lot) => lot.id === 'L-PROBE-SEED-CORN',
)?.quantity;
const occupiedPlant = await invokeTool(occupiedSession, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seed_units: 33_500 * field.acres,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const seedAfter = occupiedSession.run.state.inventory.find(
  (lot) => lot.id === 'L-PROBE-SEED-CORN',
)?.quantity;
const occupiedOrder = occupiedSession.run.state.workOrders.at(-1);
for (let i = 0; i < 8; i += 1) {
  const step = await invokeTool(occupiedSession, 'end_phase', {});
  if (step.code === 'PHASE_NOT_ALLOWED') {
    await invokeTool(occupiedSession, 'end_day', {});
  }
  if (
    occupiedSession.run.state.workOrders.some(
      (order) => order.id === occupiedOrder?.id && order.status === 'complete',
    )
  ) {
    break;
  }
}
const occupiedOrderAfter = occupiedSession.run.state.workOrders.find(
  (order) => order.id === occupiedOrder?.id,
);
const standsAfterOccupiedOrder = (
  occupiedSession.run.state.fields[0]!.zones ?? []
).map((zone) => ({
  zoneId: zone.id,
  cropId: zone.cropStand?.cropId ?? null,
  standStatus: zone.standStatus ?? null,
}));

const fallowSession = createSession(run);
await invokeTool(fallowSession, 'configure_machine', {
  machineId: 'combine_class7',
  attachmentId: 'corn_header_8row',
  operation: 'harvest',
});
const fallowHarvest = await invokeTool(fallowSession, 'harvest_field', {
  fieldId: field.id,
  machine_id: 'combine_class7',
  operatorId: 'W-owner',
  trafficOverride: true,
  frostOverride: true,
});
const fallowOrder = fallowSession.run.state.workOrders.at(-1);

console.log(
  JSON.stringify(
    {
      seed,
      fieldId: field.id,
      zoneIds,
      allZonesOccupiedPlant: {
        code: occupiedPlant.code,
        zoneResults: (occupiedPlant.data as any)?.zoneResults ?? null,
        notices: (occupiedPlant.data as any)?.notices ?? null,
        booked: occupiedOrder
          ? {
              id: occupiedOrder.id,
              status: occupiedOrder.status,
              zones: occupiedOrder.zones ?? null,
            }
          : null,
        seedBefore,
        seedAfter,
        afterCompletion: {
          orderStatus: occupiedOrderAfter?.status ?? null,
          committedZones: occupiedOrderAfter?.committedZones ?? null,
          stands: standsAfterOccupiedOrder,
          seedRemaining: occupiedSession.run.state.inventory.find(
            (lot) => lot.id === 'L-PROBE-SEED-CORN',
          )?.quantity,
        },
      },
      allZonesFallowHarvest: {
        code: fallowHarvest.code,
        zoneResults: (fallowHarvest.data as any)?.zoneResults ?? null,
        notices: (fallowHarvest.data as any)?.notices ?? null,
        booked: fallowOrder
          ? {
              id: fallowOrder.id,
              status: fallowOrder.status,
              zones: fallowOrder.zones ?? null,
            }
          : null,
      },
    },
    null,
    2,
  ),
);
