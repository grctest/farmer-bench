/**
 * Field-shape parity for the catalog final-stand fraction: a zoned planting
 * must price the same establishment haircut the whole-field planter does.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { CropCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-FINAL-STAND';
const ACRES = 40;
const ZONE_ACRES = ACRES / 2;

function catalogCrop(cropId: string) {
  const crop = catalog.crops.crops.find((entry) => entry.id === cropId);
  if (crop === undefined) throw new Error(`missing catalog crop ${cropId}`);
  return crop;
}

function catalogWithFraction(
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

/** Opening field reshaped into two equal, neutral zones at the corn optimum day. */
function fieldState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const { cropStand: _stand, ...rest } = field;
  void _stand;
  return {
    ...base,
    clock: { ...base.clock, day: 121 },
    fields: [
      {
        ...rest,
        id: FIELD_ID,
        acres: ACRES,
        soilClass: 'B',
        soil: { ...field.soil, temperatureC: 20 },
        zones: [
          {
            id: 'Z-01',
            acres: ZONE_ACRES,
            soilClass: 'B',
            yieldPotentialPct: 100,
          },
          {
            id: 'Z-02',
            acres: ZONE_ACRES,
            soilClass: 'B',
            yieldPotentialPct: 100,
          },
        ],
        zoneSoils: { 'Z-01': field.soil, 'Z-02': field.soil },
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
    workOrders: [],
    inventory: [],
  };
}

function plantOrder(cropId: string, zoned: boolean): WorkOrderState {
  const crop = catalogCrop(cropId);
  const seedRate = crop.planting.seed_rates[0];
  if (seedRate === undefined) throw new Error(`missing ${cropId} seed rate`);
  return {
    id: `WO-FINAL-STAND-${zoned ? 'ZONE' : 'WHOLE'}-${cropId}`,
    operation: 'plant',
    fieldId: FIELD_ID,
    acres: ACRES,
    ...(zoned
      ? {
          zones: [
            { id: 'Z-01', acres: ZONE_ACRES },
            { id: 'Z-02', acres: ZONE_ACRES },
          ],
        }
      : {}),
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
      seedUnits: seedRate.quantity * ACRES,
      seedUnit: seedRate.unit,
      populationFactor: 1,
      seedQuality: 1,
      intendedPlantingDay: 121,
    },
  } as unknown as WorkOrderState;
}

function wholeStandYield(
  state: FarmState,
  cropId: string,
  crops: CropCatalog,
): number {
  const settled = applyCropWorkOrderCompletion(
    state,
    plantOrder(cropId, false),
    crops,
    state.clock,
    catalog.grainHandling,
    'final-stand-parity',
  );
  const stand = settled.fields[0]?.cropStand;
  if (stand === undefined)
    throw new Error(`no whole-field stand for ${cropId}`);
  return stand.yieldPotentialPerAcre;
}

function zonedStandYields(
  state: FarmState,
  cropId: string,
  crops: CropCatalog,
): number[] {
  const order = plantOrder(cropId, true);
  let next = state;
  for (const zoneId of ['Z-01', 'Z-02']) {
    next = applyZoneDECommit(
      next,
      order,
      zoneId,
      next.clock,
      crops,
      'final-stand-parity',
    );
  }
  const zones = next.fields[0]?.zones ?? [];
  expect(zones).toHaveLength(2);
  return zones.map((zone) => {
    const stand = zone.cropStand;
    if (stand === undefined) throw new Error(`no zone stand in ${zone.id}`);
    return stand.yieldPotentialPerAcre;
  });
}

// @lat: [[unit-engine#Engine unit tests#zoned final-stand fraction]]
describe('zoned final-stand fraction', () => {
  test('2-zone field applies the same fraction as the whole field', () => {
    const crops = catalogWithFraction('corn', 0.6);
    const fullCrops = catalogWithFraction('corn', 1);
    const state = fieldState();
    const whole = wholeStandYield(state, 'corn', crops);
    const wholeFull = wholeStandYield(state, 'corn', fullCrops);
    const zoned = zonedStandYields(state, 'corn', crops);
    const zonedFull = zonedStandYields(state, 'corn', fullCrops);
    const wholeFraction = whole / wholeFull;
    expect(wholeFraction).toBeCloseTo(0.6, 6);
    for (const [index, zoneYield] of zoned.entries()) {
      expect(zoneYield / (zonedFull[index] ?? 0)).toBeCloseTo(wholeFraction, 5);
    }
    // The planted stand keeps its population; only the ceiling is haircut.
    let next = state;
    for (const zoneId of ['Z-01', 'Z-02']) {
      next = applyZoneDECommit(
        next,
        plantOrder('corn', true),
        zoneId,
        next.clock,
        crops,
        'final-stand-parity',
      );
    }
    const zones = next.fields[0]?.zones ?? [];
    expect(zones.every((zone) => zone.cropStand?.populationFactor === 1)).toBe(
      true,
    );
  });

  test('the zoned ceiling scales by the published fraction, not a constant', () => {
    const state = fieldState();
    const withFraction = zonedStandYields(
      state,
      'corn',
      catalogWithFraction('corn', 0.6),
    );
    const fullStand = zonedStandYields(
      state,
      'corn',
      catalogWithFraction('corn', 1),
    );
    for (const [index, value] of withFraction.entries()) {
      expect(value).toBeCloseTo((fullStand[index] ?? 0) * 0.6, 2);
    }
  });

  test('a null catalog fraction leaves both paths at full stand', () => {
    const state = fieldState();
    const zonedNull = zonedStandYields(
      state,
      'corn',
      catalogWithFraction('corn', null),
    );
    const zonedFull = zonedStandYields(
      state,
      'corn',
      catalogWithFraction('corn', 1),
    );
    for (const [index, value] of zonedNull.entries()) {
      expect(value).toBeCloseTo(zonedFull[index] ?? 0, 6);
    }
    expect(
      wholeStandYield(state, 'corn', catalogWithFraction('corn', null)),
    ).toBeCloseTo(
      wholeStandYield(state, 'corn', catalogWithFraction('corn', 1)),
      6,
    );
  });
});
