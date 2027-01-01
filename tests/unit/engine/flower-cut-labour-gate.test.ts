/** Flower-cut settlement: the crew/PPE gate refuses non-destructively. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyFlowerHarvestCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../../src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { flowerCutPostingKey } from '../../../src/farmbench/engine/labor.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#flower-cut-labour-gate]]
const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const workerId = 'W-CUT-GATE';
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);

function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerStand(day: number) {
  const crop = flowerCrop();
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 6_000,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
      yearIndex: 0,
      day,
    }),
  };
}

const WORKER = {
  id: workerId,
  role: 'flower_cutter',
  skill: 0.7,
  hourlyWageCents: 2_000,
  shiftHours: 12,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
};

const CREW = Array.from({ length: 4 }, (_, index) => ({
  ...WORKER,
  id: index === 0 ? workerId : `${workerId}-${index + 1}`,
}));

function cutState(options?: {
  readonly worker?: boolean;
  readonly gloves?: boolean;
  readonly shiftHours?: number;
  readonly workedToday?: number;
}): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const workers =
    options?.worker === false
      ? []
      : CREW.map((worker) => ({
          ...worker,
          ...(options?.shiftHours === undefined
            ? {}
            : { shiftHours: options.shiftHours }),
        }));
  const state: FarmState = {
    ...base,
    clock: cutClock,
    fields: [
      {
        ...unzoned,
        acres: 1,
        cropStand: flowerStand(cutDay),
        residueKgHa: 0,
      },
    ],
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: workers.map((worker) => ({
      workerId: worker.id,
      specialty: 'flower_cutter',
      specialtySkill: worker.skill,
      ...(options?.workedToday === undefined
        ? {}
        : {
            hoursWorkedToday: options.workedToday,
            hoursWorkedTodayDay:
              cutClock.yearIndex * 365 + cutClock.day - 1,
          }),
    })) as never,
    extendedSystems: {
      ...base.extendedSystems,
      ...(options?.gloves === false
        ? {}
        : {
            labourCompliance: {
              filings: [],
              ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
            },
          }),
    },
  };
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function cutOrder(state: FarmState, id = 'WO-CUT-GATE') {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...createWorkOrder({
      id,
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      plan: planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 12, speedKmh: 10, baseEfficiency: 0.95 },
      ),
      createdTick: state.clock.ticks,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'cut_flowers',
        headerId: 'flower_cutter',
      },
    }),
    operatorId: workerId,
  };
}

function settle(state: FarmState, id = 'WO-CUT-GATE'): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return applyFlowerHarvestCompletion(
    state,
    cutOrder(state, id),
    field,
    0,
    flowerCrop(),
    state.clock,
  );
}

function cutsThisYear(state: FarmState): number | undefined {
  return state.fields[0]?.cropStand?.flowerCutting?.cutsThisYear;
}

function cutPostings(state: FarmState) {
  return state.extendedSystems?.flowerCutLabour?.postings ?? [];
}

describe('flower-cut labour gate', () => {
  test('no employed worker refuses the cut and leaves the field intact', () => {
    const state = cutState({ worker: false });
    const refused = settle(state);
    expect(cutsThisYear(refused)).toBe(cutsThisYear(state));
    expect(refused.fields[0]?.cropStand).toEqual(state.fields[0]?.cropStand);
    expect(
      refused.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(0);
    expect(cutPostings(refused)).toHaveLength(0);
    const notice = refused.notices.find(
      (item) => item.code === 'WORKER_NOT_EMPLOYED',
    );
    expect(notice?.enablingTool).toBe('hire_worker');
    expect(notice?.message).toContain('employed worker');
  });

  test('missing cut gloves refuses the cut and leaves the field intact', () => {
    const state = cutState({ gloves: false });
    const refused = settle(state);
    expect(cutsThisYear(refused)).toBe(cutsThisYear(state));
    expect(
      refused.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(0);
    expect(cutPostings(refused)).toHaveLength(0);
    const notice = refused.notices.find((item) => item.code === 'PPE_REQUIRED');
    expect(notice?.enablingTool).toBe('buy_ppe');
    expect(notice?.message).toContain('cut_gloves');
  });

  test('a hand already at its daily shift cap refuses with a hire_worker notice', () => {
    const state = cutState({ shiftHours: 1, workedToday: 1.5 });
    const refused = settle(state);
    expect(cutsThisYear(refused)).toBe(cutsThisYear(state));
    expect(cutPostings(refused)).toHaveLength(0);
    const notice = refused.notices.find(
      (item) => item.code === 'OPERATOR_EXHAUSTED',
    );
    expect(notice?.enablingTool).toBe('hire_worker');
  });

  test('a valid crew mints one lot and advances the counter once', () => {
    const state = cutState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const settled = settle(state);
    const lots = settled.inventory.filter(
      (lot) => lot.productId === 'cut_flowers',
    );
    expect(lots).toHaveLength(1);
    expect(cutsThisYear(settled)).toBe((cutsThisYear(state) ?? 0) + 1);
    const postings = cutPostings(settled);
    expect(postings).toHaveLength(1);
    expect(postings[0]?.key).toBe(
      flowerCutPostingKey('cut_flowers', state.clock.yearIndex, 1, field.id),
    );
    // Replaying from the same input state dedupes on the field-scoped key
    // instead of minting a second lot or a second posting.
    const replay = settle(state);
    expect(
      replay.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    expect(cutPostings(replay)).toHaveLength(1);
    expect(cutsThisYear(replay)).toBe(cutsThisYear(settled));
  });
});
