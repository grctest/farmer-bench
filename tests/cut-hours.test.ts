import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../src/farmbench/core/calendar.ts';
import { applyFlowerHarvestCompletion } from '../src/farmbench/engine/crop-completion.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
} from '../src/farmbench/engine/flower-contract.ts';
import {
  FLOWER_CUT_HOURS_PER_ACRE,
  flowerCutHoursForAcres,
  flowerCutHoursValueFactor,
  flowerCutLabourPosting,
  flowerCutPostingKey,
  postFlowerCutLabour,
} from '../src/farmbench/engine/labor.ts';
import { buildFlowerCoolerStructure } from '../src/farmbench/engine/infrastructure-assets.ts';
import type { CropStand } from '../src/farmbench/engine/phenology.ts';
import { planOperation } from '../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}
const crop = flowerCrop();
const cutDay = runDayFromCalendarDate(6, 10);
const workerId = 'W-CUT';
const WORKER = {
  id: workerId,
  role: 'flower_cutter',
  skill: 0.7,
  hourlyWageCents: 2_000,
  shiftHours: 8,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
};

const CREW = Array.from({ length: 4 }, (_, index) => ({
  ...WORKER,
  id: index === 0 ? workerId : `${workerId}-${index + 1}`,
}));

function flowerState(acres: number): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const stand: CropStand = {
    cropId: 'cut_flowers',
    baseTempC: 5,
    upperTempC: 30,
    gddTarget: 650,
    plantingDay: 1,
    plantingYear: state.clock.yearIndex,
    stage: 'flowering',
    gddAccrued: 650,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1, 1, 1, 1, 1, 1],
    yieldPotentialPerAcre: 6_000,
    biologicalYieldPerAcre: 6_000,
    yieldUnit: FLOWER_SALE_UNIT,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: crop.cutting?.windows ?? [],
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    }),
  };
  return buildFlowerCoolerStructure(
    {
      ...state,
      clock: { ...state.clock, day: cutDay },
      fields: state.fields.map((item, index) =>
        index === 0
          ? { ...item, acres, cropStand: stand, residueKgHa: 0 }
          : item,
      ),
      labour: { workers: CREW, wagesPayableCents: 0 },
      workerSeams: CREW.map((worker) => ({
        workerId: worker.id,
        specialty: 'flower_cutter',
        specialtySkill: worker.skill,
      })) as never,
      extendedSystems: {
        ...state.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      },
    },
    { clock: { ...state.clock, day: cutDay } },
  );
}

function harvest(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const order = createWorkOrder({
    id: 'WO-CUT-1',
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan: planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 4, speedKmh: 4, baseEfficiency: 0.8 },
    ),
    createdTick: cutDay,
    effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
  });
  return applyFlowerHarvestCompletion(
    state,
    { ...order, operatorId: workerId },
    field,
    0,
    crop,
    state.clock,
  );
}

describe('flower-cut booked-hours authority', () => {
  // @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
  test('cut hours stay pinned to the published per-acre rate and per-hand share', () => {
    expect(FLOWER_CUT_HOURS_PER_ACRE['cut_flowers']).toBe(12);
    expect(flowerCutHoursForAcres('cut_flowers', 1)).toBe(12);
    expect(flowerCutHoursForAcres('cut_flowers', 4)).toBe(48);
    expect(flowerCutHoursForAcres('corn', 1)).toBe(0);
    expect(flowerCutHoursForAcres('cut_flowers', 0)).toBe(0);
    const posted = postFlowerCutLabour(flowerState(1), {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 1,
      workerId,
    });
    // One acre is 12 crew-hours across the 4-hand crew: 3 h per hand.
    expect(posted.posting?.hours).toBe(3);
    expect(posted.posting?.key).toBe(flowerCutPostingKey('cut_flowers', 0, 1));
  });

  test('the value factor is derived only from booked hours and is bounded', () => {
    expect(flowerCutHoursValueFactor(0)).toBe(1);
    expect(flowerCutHoursValueFactor(Number.NaN)).toBe(1);
    expect(flowerCutHoursValueFactor(12)).toBeLessThan(1);
    expect(flowerCutHoursValueFactor(24)).toBeLessThan(
      flowerCutHoursValueFactor(12),
    );
    expect(flowerCutHoursValueFactor(24)).toBeGreaterThanOrEqual(0.5);
  });

  test('lot value and cut hours read the same booked-hours posting', () => {
    const state = flowerState(1);
    const fieldId = state.fields[0]?.id ?? '';
    const key = flowerCutPostingKey(
      'cut_flowers',
      state.clock.yearIndex,
      1,
      fieldId,
    );
    const fresh = harvest(state);
    const freshLot = fresh.inventory.find((item) => item.id === 'FL-WO-CUT-1');
    expect(flowerCutLabourPosting(fresh, key)?.hours).toBe(
      flowerCutHoursForAcres('cut_flowers', 1) / 4,
    );

    const replayed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        flowerCutLabour: {
          postings: [
            {
              key,
              cropId: 'cut_flowers',
              yearIndex: state.clock.yearIndex,
              cut: 1,
              workerId,
              hours: 6,
              payCents: 12_000,
            },
          ],
        },
      },
    };
    const settled = harvest(replayed);
    const lot = settled.inventory.find((item) => item.id === 'FL-WO-CUT-1');
    expect(lot).toBeDefined();
    expect(flowerCutLabourPosting(settled, key)?.hours).toBe(6);
    const replayedUnit = (lot?.valueCents ?? 0) / (lot?.quantity ?? 1);
    const freshUnit = (freshLot?.valueCents ?? 0) / (freshLot?.quantity ?? 1);
    expect(
      Math.abs(
        replayedUnit -
          (freshUnit * flowerCutHoursValueFactor(6)) /
            flowerCutHoursValueFactor(3),
      ),
    ).toBeLessThan(2);
    expect(replayedUnit).not.toBe(freshUnit);
  });
});
