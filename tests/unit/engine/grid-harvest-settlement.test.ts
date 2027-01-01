/** Grid q_day reaches harvest settlement and the lot's NAV value (F-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyHarvestCompletion } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { gridHarvestQualityFactorFor } from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'grid-harvest-settlement-1';
const CLOCK = {
  yearIndex: 0,
  day: 280,
  phase: 'afternoon',
  ticks: 0,
} as const;

function cornCrop() {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === 'corn');
  if (crop === undefined) throw new Error('missing catalog corn');
  return crop;
}

function cornStand() {
  const crop = cornCrop();
  const gddTarget = crop.gdd.to_maturity_c_days;
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: crop.gdd.base_c,
      gddTarget,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 200,
      yieldUnit: crop.yield_ceiling?.unit.split('/')[0] ?? 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: gddTarget,
    biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 200,
  };
}

function harvestState(qDayByZone?: Record<string, number>): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = cornStand();
  const state: FarmState = {
    ...base,
    machinery: { ...base.machinery, machines: [] },
    fields: [
      {
        ...field,
        compaction: 0,
        stoneLoad: 0,
        cropStand: stand,
        zones: [
          {
            id: 'Z-01',
            acres: field.acres,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
      },
    ],
  };
  if (qDayByZone === undefined) return state;
  return {
    ...state,
    gridQuality: {
      fields: {
        [field.id]: {
          qDay: 1,
          qDayByZone,
          yearIndex: 0,
          day: 100,
          checksum: 'test',
        },
      },
    },
  };
}

function harvest(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order = {
    id: 'WO-GRID-HARVEST',
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    zoneId: 'Z-01',
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId: 'corn' },
  } as unknown as WorkOrderState;
  return applyHarvestCompletion(
    state,
    order,
    { kind: 'harvest_crop', cropId: 'corn' },
    field,
    0,
    cornCrop(),
    CLOCK,
    catalog.grainHandling,
    SEED,
  );
}

describe('grid q_day settles at harvest', () => {
  test('a lowered zone q_day lowers the harvested lot value and NAV', () => {
    const clean = harvestState({ 'Z-01': 1 });
    const stressed = harvestState({ 'Z-01': 0.5 });
    const fieldId = clean.fields[0]?.id ?? '';
    expect(gridHarvestQualityFactorFor(clean, fieldId, 'Z-01')).toBe(1);
    expect(gridHarvestQualityFactorFor(stressed, fieldId, 'Z-01')).toBeCloseTo(
      0.5,
      10,
    );

    const cleanHarvested = harvest(clean);
    const stressedHarvested = harvest(stressed);
    const cleanLot = cleanHarvested.inventory.at(-1);
    const stressedLot = stressedHarvested.inventory.at(-1);
    if (cleanLot === undefined || stressedLot === undefined) {
      throw new Error('harvest minted no lot');
    }
    expect(stressedLot.quantity).toBeLessThan(cleanLot.quantity);
    expect(stressedLot.valueCents).toBeLessThan(cleanLot.valueCents);
    expect(computeNav(stressedHarvested).inventory).toBeLessThan(
      computeNav(cleanHarvested).inventory,
    );
  });
});
