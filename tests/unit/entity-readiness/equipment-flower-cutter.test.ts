/** Flower-cutter entity-readiness regressions: FC-F1..FC-F7. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../../src/farmbench/engine/flower-contract.ts';
import { bookCustomCrew } from '../../../src/farmbench/engine/harvest-logistics.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  FLOWER_CUT_HOURS_PER_ACRE,
  flowerCutBookedHours,
  flowerCutHoursForAcres,
  flowerCutPostingKey,
} from '../../../src/farmbench/engine/labor.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { handHarvestLabourRequirementForCrop } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateManualWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  queueWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);
const workerId = 'W-FC';

function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

const crop = flowerCrop();

const CREW = Array.from({ length: 4 }, (_, index) => ({
  id: index === 0 ? workerId : `${workerId}-${index + 1}`,
  role: 'flower_cutter',
  skill: 0.7,
  hourlyWageCents: 2_000,
  shiftHours: 8,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
  certifications: ['equipment_training'],
}));

function flowerStand(acres: number) {
  void acres;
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
      flowerCutting: createFlowerCuttingState({
        expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
        windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
        yearIndex: 0,
        day: cutDay,
      }),
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
  };
}

function flowerState(options?: {
  readonly crew?: boolean;
  readonly gloves?: boolean;
}): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const workers = options?.crew === false ? [] : CREW;
  return {
    ...base,
    clock: cutClock,
    fields: [
      {
        ...unzoned,
        acres: 1,
        cropStand: flowerStand(1),
        residueKgHa: 0,
      },
    ],
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: workers.map((worker) => ({
      workerId: worker.id,
      specialty: 'flower_cutter',
      specialtySkill: worker.skill,
      spendLimitCents: 10_000_000,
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
}

function withCooler(state: FarmState): FarmState {
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function withFullCooler(state: FarmState): FarmState {
  const filled = withCooler(state);
  return {
    ...filled,
    inventory: [
      ...filled.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: 'FL-FULL',
        productId: 'cut_flowers',
        quantity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
        unit: FLOWER_SALE_UNIT,
        valueCents: FLOWER_COOLER_BUILD_SPEC.capacityBunches * 650,
        grade: 'florist_a',
        storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      },
    ],
  };
}

function harvestOrder(state: FarmState, id = 'WO-FC-1') {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan: planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 4, speedKmh: 4, baseEfficiency: 0.8 },
    ),
    createdTick: state.clock.ticks,
    effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
  });
}

function completedOrder(
  state: FarmState,
  operatorId: string | null,
  id = 'WO-FC-1',
) {
  const proposed = harvestOrder(state, id);
  const queued = queueWorkOrder(proposed, 'manual');
  const active =
    operatorId === null
      ? { ...queued, status: 'active' as const, progressPct: 100 }
      : {
          ...activateManualWorkOrder(queued, operatorId, state.clock.ticks),
          progressPct: 100,
        };
  return completeWorkOrder(active);
}

function lotPosting(state: FarmState) {
  return state.extendedSystems?.flowerCutLabour?.postings ?? [];
}

describe('flower_cutter entity-readiness regressions', () => {
  test('FC-F1 the settled operator is the pre-release cutter who worked the cut', () => {
    const state = flowerState();
    const completed = completedOrder(state, workerId);
    expect(completed.operatorId).toBeNull();
    expect(completed.lastOperatorId).toBe(workerId);
    const out = applyCropWorkOrderCompletion(
      state,
      completed,
      catalog.crops,
      state.clock,
    );
    const postings = lotPosting(out);
    expect(postings).toHaveLength(1);
    expect(postings[0]?.workerId).toBe(workerId);
    expect(postings[0]?.payCents).toBeGreaterThan(0);
    expect(
      out.ledger.postings.some((posting) =>
        posting.memo.includes('Flower cut labour'),
      ),
    ).toBe(false);
  });

  test('FC-F1 negative: a non-specialist operator cannot bind a flower cut', () => {
    const state = flowerState();
    const order = harvestOrder(state);
    const machineOperator = {
      ...state,
      workerSeams: (state.workerSeams ?? []).map((seam) => ({
        ...seam,
        specialty: 'machine_operator',
      })) as never,
    };
    expect(
      operatorQualifiedForOperation(state, workerId, 'harvest', order),
    ).toBe(true);
    expect(
      operatorQualifiedForOperation(
        machineOperator,
        workerId,
        'harvest',
        order,
      ),
    ).toBe(false);
    // A flower cutter cannot claim a grain harvest.
    const cornState = flowerState();
    const cornOrder = {
      ...order,
      effectData: { kind: 'harvest_crop' as const, cropId: 'corn' },
    };
    expect(
      operatorQualifiedForOperation(cornState, workerId, 'harvest', cornOrder),
    ).toBe(false);
  });

  test('FC-F2/SL-03 cut_flowers maps to the published flower_cutter specialty', () => {
    const state = flowerState();
    const order = harvestOrder(state);
    // A machine operator is refused for a cut_flowers harvest; a flower cutter
    // passes. The crop-aware specialty requirement is the single authority.
    expect(
      operatorQualifiedForOperation(state, workerId, 'harvest', order),
    ).toBe(true);
  });

  test('FC-F3 a booked custom crew is the single labour cost for the cut', () => {
    const base = flowerState({ crew: false });
    const requirement = handHarvestLabourRequirementForCrop('cut_flowers', 1);
    if (requirement === null) throw new Error('missing crew requirement');
    const booked = bookCustomCrew(
      base,
      'crew-1',
      cutDay,
      1,
      base.clock,
      requirement,
      1,
    );
    expect(booked.ok).toBe(true);
    const out = applyCropWorkOrderCompletion(
      booked.state,
      completedOrder(booked.state, null),
      catalog.crops,
      booked.state.clock,
    );
    expect(
      out.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    expect(
      out.ledger.postings.some((posting) =>
        posting.memo.includes('Flower cut labour'),
      ),
    ).toBe(false);
    expect(lotPosting(out)).toHaveLength(0);
  });

  test('FC-F4 a full cooler refuses the cut with COOLER_FULL and mints no lot', () => {
    const base = withFullCooler(flowerState({ crew: false }));
    const out = applyCropWorkOrderCompletion(
      base,
      completedOrder(base, null),
      catalog.crops,
      base.clock,
    );
    expect(
      out.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    expect(out.notices.some((notice) => notice.code === 'COOLER_FULL')).toBe(
      true,
    );
    expect(out.fields[0]?.cropStand?.flowerCutting?.cutsThisYear).toBe(0);
  });

  test('FC-F5 the acreage rate is the single per-cut hour authority', () => {
    expect(FLOWER_CUT_HOURS_PER_ACRE['cut_flowers']).toBe(12);
    expect(flowerCutHoursForAcres('cut_flowers', 1)).toBe(12);
    expect(flowerCutBookedHours('cut_flowers', 1, 12_000)).toBe(
      flowerCutHoursForAcres('cut_flowers', 1),
    );
    expect(flowerCutBookedHours('cut_flowers', 4, 12_000)).toBe(
      flowerCutHoursForAcres('cut_flowers', 4),
    );
    const state = flowerState();
    const out = applyCropWorkOrderCompletion(
      state,
      completedOrder(state, workerId),
      catalog.crops,
      state.clock,
    );
    const posting = lotPosting(out)[0];
    expect(posting?.hours).toBe(flowerCutHoursForAcres('cut_flowers', 1) / 4);
    expect(posting?.key).toBe(
      flowerCutPostingKey(
        'cut_flowers',
        state.clock.yearIndex,
        1,
        state.fields[0]?.id ?? '',
      ),
    );
  });

  test('FC-F6 the primary observation publishes per-cut labour and the next tool', () => {
    const state = withCooler(flowerState());
    const observation = buildObservation(state, { catalog });
    const field = observation.fields.find(
      (entry) => entry.id === state.fields[0]?.id,
    );
    expect(field?.flowerCutting?.enablingTool).toBe('harvest_field');
    expect(field?.flowerCutting?.perCutLabour?.crewSize).toBe(4);
    expect(field?.flowerCutting?.perCutLabour?.crewHours).toBe(
      FLOWER_CUT_HOURS_PER_ACRE['cut_flowers'] ?? 12,
    );
    expect(field?.flowerCutting?.perCutLabour?.perHandHours).toBe(3);
    expect(field?.flowerCutting?.perCutLabour?.enablingTool).toBe(
      'manage_harvest',
    );
  });

  test('FC-F7 an owner-only farm with a booked custom crew settles the cut once', () => {
    const base = flowerState({ crew: false });
    const before = base.finance.cashCents;
    const requirement = handHarvestLabourRequirementForCrop('cut_flowers', 1);
    if (requirement === null) throw new Error('missing crew requirement');
    const booked = bookCustomCrew(
      base,
      'crew-owner',
      cutDay,
      1,
      base.clock,
      requirement,
      1,
    );
    expect(booked.ok).toBe(true);
    const cost = Math.max(
      booked.state.finance.cashCents - base.finance.cashCents,
      0,
    );
    const out = applyCropWorkOrderCompletion(
      booked.state,
      completedOrder(booked.state, null),
      catalog.crops,
      booked.state.clock,
    );
    expect(
      out.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    // Only the booked crew debit is present; no completion labour ledger line.
    expect(
      out.ledger.postings.filter(
        (posting) =>
          posting.memo.includes('Flower cut labour') ||
          posting.entries.some(
            (entry) => entry.accountId === 'contractor_expense',
          ),
      ),
    ).toHaveLength(1);
    expect(before).toBeGreaterThan(cost);
    expect(lotPosting(out)).toHaveLength(0);
  });

  test('FC-F7 an owner-only farm with no PPE refuses the cut with PPE_REQUIRED', () => {
    const state = flowerState({ crew: false, gloves: false });
    const out = applyCropWorkOrderCompletion(
      state,
      completedOrder(state, 'W-owner'),
      catalog.crops,
      state.clock,
    );
    expect(
      out.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(0);
    expect(out.notices.some((notice) => notice.code === 'PPE_REQUIRED')).toBe(
      true,
    );
    expect(out.fields[0]?.cropStand?.flowerCutting?.cutsThisYear).toBe(0);
  });
});
