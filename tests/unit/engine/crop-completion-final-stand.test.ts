import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { CropCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const field = base.fields[0];
if (field === undefined) throw new Error('missing starting field');

function cropsWithFinalStand(
  cropId: string,
  fraction: number | null,
): CropCatalog {
  return {
    ...catalog.crops,
    crops: catalog.crops.crops.map((crop) =>
      crop.id === cropId
        ? {
            ...crop,
            planting: {
              ...crop.planting,
              typical_final_stand_fraction: fraction,
            },
          }
        : crop,
    ),
  };
}

function plantOrder(cropId: string): WorkOrderState {
  const crop = catalog.crops.crops.find((entry) => entry.id === cropId);
  const seedRate = crop?.planting.seed_rates[0];
  if (crop === undefined || seedRate === undefined) {
    throw new Error(`missing ${cropId} seed rate`);
  }
  return {
    id: `WO-FINAL-STAND-${cropId}`,
    operation: 'plant',
    fieldId: field?.id ?? '',
    acres: field?.acres ?? 0,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    effectData: {
      kind: 'plant_crop',
      cropId,
      seedUnits: seedRate.quantity * (field?.acres ?? 0),
      seedUnit: seedRate.unit,
      populationFactor: 1,
      seedQuality: 1,
      intendedPlantingDay: base.clock.day,
    },
  } as unknown as WorkOrderState;
}

function settledYield(cropId: string, fraction: number | null): number {
  const state: FarmState = applyCropWorkOrderCompletion(
    base,
    plantOrder(cropId),
    cropsWithFinalStand(cropId, fraction),
    base.clock,
    catalog.grainHandling,
    'final-stand',
  );
  const stand = state.fields[0]?.cropStand;
  if (stand === undefined) throw new Error(`no stand for ${cropId}`);
  return stand.yieldPotentialPerAcre;
}

// @lat: [[unit-engine#Engine unit tests#final-stand fraction scales yield]]
describe('final-stand fraction scales yield for every crop', () => {
  test('published fractions apply uniformly instead of canola-only', () => {
    for (const cropId of ['corn', 'canola', 'soybean']) {
      const crop = catalog.crops.crops.find((entry) => entry.id === cropId);
      const fraction = crop?.planting.typical_final_stand_fraction;
      if (fraction === null || fraction === undefined) {
        throw new Error(`missing ${cropId} final stand fraction`);
      }
      expect(settledYield(cropId, fraction), cropId).toBeCloseTo(
        settledYield(cropId, 1) * fraction,
        6,
      );
    }
  });

  test('a null fraction is treated as full stand', () => {
    const potato = catalog.crops.crops.find((entry) => entry.id === 'potato');
    expect(potato?.planting.typical_final_stand_fraction).toBeNull();
    expect(settledYield('potato', null)).toBeCloseTo(
      settledYield('potato', 1),
      6,
    );
  });
});
