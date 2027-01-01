/**
 * Seed-1 observation probe for the zone-commit readout: after a zone commit,
 * get_observation's field projection exposes residueKgHa, phosphorusStratification
 * and soilMemoryMultiplier, and the work-order view exposes committedZones.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  planMultiZoneOperation,
  planOperation,
} from '../../../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { applyZoneCompletion } from '../../../../../src/farmbench/engine/scheduler/zone-commit.ts';

const catalog = await loadCatalogBundle();
const starting = buildStartingState(catalog);
const base = {
  ...starting,
  fields: starting.fields.map((entry) =>
    entry.id === 'F-001' ? { ...entry, residueKgHa: 1000 } : entry,
  ),
};
const fieldMeta = { acres: 40, widthM: 200, lengthM: 809 };
const implement = { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 };
const legacyPlan = planOperation(fieldMeta, implement);
const zoneAcres = [20, 20];
const multi = planMultiZoneOperation(fieldMeta, zoneAcres, implement);
const plan = {
  ...legacyPlan,
  distanceKm: multi.distanceKm,
  timeHours: multi.timeHours,
};
const order = activateWorkOrder(
  reserveWorkOrder(
    createWorkOrder({
      id: 'WO-OBS-PROBE',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      zones: zoneAcres.map((acres, index) => ({
        id: `Z-0${index + 1}`,
        acres,
      })),
      cellM: 10,
    }),
    'row_crop_tractor_150',
    'W-owner',
  ),
  0,
);
const half = advanceWorkOrder(order, 20 / order.areaRateAcH, 1);
const first = applyZoneCompletion(base, half, 'Z-01', base.clock);
const state = { ...first.state, workOrders: [first.order] };
const observation = buildObservation(state, { catalog, seed: '1' });
const field = observation.fields.find((entry) => entry.id === 'F-001');
const observedOrder = observation.workOrders.find(
  (entry) => entry.id === 'WO-OBS-PROBE',
);

console.log(
  JSON.stringify(
    {
      field: {
        residueKgHa: field?.residueKgHa,
        phosphorusStratification: field?.phosphorusStratification,
        soilMemoryMultiplier: field?.soilMemoryMultiplier,
      },
      workOrder: {
        committedZones: observedOrder?.committedZones ?? null,
        zoneProgress: observedOrder?.zoneProgress ?? null,
      },
    },
    null,
    2,
  ),
);
