/** flower-cutting-crew entity-readiness regressions (FCC-01..FCC-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  calendarDateFromRunDay,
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
import {
  postFlowerCutLabour,
  type WorkerState,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForStateRead } from '../../../src/farmbench/engine/weather.ts';
import { requiredSpecialtyForOperation } from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const crop = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
if (crop === undefined) throw new Error('missing cut_flowers catalog row');
const cutDay = runDayFromCalendarDate(6, 10);
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);
const workerId = 'W-FCC';

function makeStand(
  options: {
    readonly day?: number;
    readonly windows?: readonly FlowerCutWindow[];
  } = {},
) {
  const day = options.day ?? cutDay;
  const windows =
    options.windows ??
    ((crop.cutting?.windows ?? []) as readonly FlowerCutWindow[]);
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
      expectedCutsPerYear: 4,
      windows,
      yearIndex: 0,
      day,
    }),
  };
}

function makeWorker(id: string, overrides: Partial<WorkerState> = {}) {
  return {
    id,
    role: 'flower_cutter',
    skill: 0.7,
    hourlyWageCents: 2_000,
    shiftHours: 12,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: ['equipment_training'],
    ...overrides,
  };
}

function crewState(
  options: {
    readonly acres?: number;
    readonly skill?: number;
    readonly day?: number;
    readonly clockDay?: number;
    readonly clockPhase?: FarmState['clock']['phase'];
    readonly windows?: readonly FlowerCutWindow[];
    readonly specialty?: string;
    readonly workerPatch?: Partial<WorkerState>;
    readonly withCooler?: boolean;
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const day = options.day ?? cutDay;
  const clockDay = options.clockDay ?? day;
  const clock = {
    ...clockAtTick((clockDay - 1) * PHASES_PER_DAY),
    phase: options.clockPhase ?? ('morning' as const),
  };
  const crew = Array.from({ length: 4 }, (_, index) => {
    const id = index === 0 ? workerId : `${workerId}-${index + 1}`;
    const overrides: Partial<WorkerState> = {
      skill: options.skill ?? 0.7,
      ...(index === 0 ? options.workerPatch : {}),
    };
    return makeWorker(id, overrides);
  });
  const state: FarmState = {
    ...base,
    clock,
    fields: [
      {
        ...unzoned,
        acres: options.acres ?? 1,
        cropStand: makeStand({ day, windows: options.windows }),
        residueKgHa: 0,
      },
    ],
    labour: { workers: crew, wagesPayableCents: 0 },
    workerSeams: crew.map((worker) => ({
      workerId: worker.id,
      specialty: options.specialty ?? 'flower_cutter',
      specialtySkill: worker.skill,
      spendLimitCents: 10_000_000,
    })) as never,
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
      },
    },
  };
  return options.withCooler === false
    ? state
    : buildFlowerCoolerStructure(state, { clock: state.clock });
}

function cutOrder(state: FarmState, operatorId: string | null = workerId) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...createWorkOrder({
      id: 'WO-FCC',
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
    operatorId,
  };
}

function settle(
  state: FarmState,
  operatorId: string | null = workerId,
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return applyFlowerHarvestCompletion(
    state,
    cutOrder(state, operatorId),
    field,
    0,
    crop,
    state.clock,
  );
}

function postings(state: FarmState) {
  return state.extendedSystems?.flowerCutLabour?.postings ?? [];
}

describe('flower cutting crew entity readiness', () => {
  test('FCC-01 an ornamental harvest requires a flower_cutter and refuses a machine_operator', () => {
    expect(requiredSpecialtyForOperation('harvest', 'cut_flowers')).toBe(
      'flower_cutter',
    );
    expect(requiredSpecialtyForOperation('harvest', 'corn')).toBe(
      'machine_operator',
    );
    const cutter = crewState();
    const order = cutOrder(cutter);
    expect(
      operatorQualifiedForOperation(cutter, workerId, 'harvest', order),
    ).toBe(true);
    const operatorState = crewState({ specialty: 'machine_operator' });
    expect(
      operatorQualifiedForOperation(operatorState, workerId, 'harvest', order),
    ).toBe(false);
  });

  test('FCC-02 the per-cut posting gates specialty, skill and availability', () => {
    const base = crewState();
    const wrongSpecialty = postFlowerCutLabour(
      crewState({ specialty: 'machine_operator' }),
      { cropId: 'cut_flowers', yearIndex: 0, cut: 1, acres: 1, workerId },
    );
    expect(wrongSpecialty.posting).toBeUndefined();
    expect(wrongSpecialty.code).toBe('SPECIALTY_REQUIRED');

    const lowSkill = postFlowerCutLabour(crewState({ skill: 0.4 }), {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 1,
      workerId,
    });
    expect(lowSkill.posting).toBeUndefined();
    expect(lowSkill.code).toBe('SKILL_TOO_LOW');

    const injured = postFlowerCutLabour(
      crewState({
        workerPatch: {
          injury: { kind: 'strain', severity: 'minor', daysRemaining: 2 },
        },
      }),
      { cropId: 'cut_flowers', yearIndex: 0, cut: 1, acres: 1, workerId },
    );
    expect(injured.posting).toBeUndefined();
    expect(injured.code).toBe('OPERATOR_EXHAUSTED');
    expect(base.extendedSystems?.flowerCutLabour).toBeUndefined();
  });

  test('FCC-02 cutter skill changes the bunch lot value', () => {
    const lowSkill = settle(crewState({ skill: 0.6 }));
    const highSkill = settle(crewState({ skill: 1.0 }));
    const lowLot = lowSkill.inventory.find(
      (lot) => lot.productId === 'cut_flowers',
    );
    const highLot = highSkill.inventory.find(
      (lot) => lot.productId === 'cut_flowers',
    );
    expect(lowLot).toBeDefined();
    expect(highLot).toBeDefined();
    const lowUnit = (lowLot?.valueCents ?? 0) / (lowLot?.quantity ?? 1);
    const highUnit = (highLot?.valueCents ?? 0) / (highLot?.quantity ?? 1);
    expect(highUnit).toBeGreaterThan(lowUnit);
  });

  test('FCC-04 a hot cut day records a bounded heat exposure and notice', () => {
    const base = crewState();
    let hotDay: number | undefined;
    for (let day = 1; day <= 365 && hotDay === undefined; day += 1) {
      const weather = weatherForStateRead({
        seed: 'farmbench',
        climate: base.climate,
        yearIndex: 0,
        day,
      });
      if (weather !== undefined && weather.tMaxC > 32) hotDay = day;
    }
    expect(hotDay).toBeDefined();
    const day = hotDay ?? 1;
    const date = calendarDateFromRunDay(day);
    const windows: readonly FlowerCutWindow[] = [
      {
        start: { month: date.month, day: date.day },
        end: { month: date.month, day: date.day },
      },
    ];
    const state = crewState({ clockDay: day, day, windows });
    const settled = settle(state);
    const heatPosting = postings(settled)[0];
    expect(heatPosting?.heatExposure).toBeDefined();
    expect(heatPosting?.heatExposure?.factor).toBeGreaterThan(1);
    expect(
      settled.notices.some((notice) => notice.code === 'HEAT_EXPOSURE'),
    ).toBe(true);

    const cool = settle(crewState({ clockDay: cutDay, day: cutDay }));
    expect(postings(cool)[0]?.heatExposure).toBeUndefined();
  });

  test('FCC-05 flower_cut is assignable to a flower_cutter only', () => {
    const state = crewState();
    const tool = findTool('assign_task');
    expect(tool).toBeDefined();
    const args = {
      kind: 'flower_cut',
      workerId,
      hours: 2,
      instructionText: 'Hand cut the flowering border and bunch stems',
      stopRule: 'stop at the cooler truck',
    };
    const ok = tool?.invoke(state, args, { catalog, seed: 'fcc' });
    expect(ok?.code).toBe('OK');
    expect(
      ok?.state.taskAssignments?.some((t) => t.kind === 'flower_cut'),
    ).toBe(true);
    const wrong = tool?.invoke(
      crewState({ specialty: 'machine_operator' }),
      args,
      {
        catalog,
        seed: 'fcc',
      },
    );
    expect(wrong?.code).toBe('OPERATOR_NOT_QUALIFIED');
  });

  test('FCC-08 a flower cut does not accrue cut hours on every active tick', () => {
    const state = crewState({ clockPhase: 'morning' });
    const activeOrder = {
      ...cutOrder(state),
      status: 'active' as const,
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 0.5,
    };
    const withOrder: FarmState = { ...state, workOrders: [activeOrder] };
    const before = withOrder.labour?.workers[0]?.payAccruedCents ?? 0;
    const clock = state.clock;
    const after = createLaborSystem().run(withOrder, {
      completedClock: clock,
      seed: 'fcc',
    });
    expect(after.labour?.workers[0]?.payAccruedCents).toBe(before);
  });

  test('FCC-10 a 12 h cut settles overtime and fatigue once, then Night recovers', () => {
    // 4 acres * 12 crew h/ac / 4 crew = 12 h per hand; shift 8 h -> 4 h OT.
    const state = crewState({
      acres: 4,
      workerPatch: { shiftHours: 8 },
    });
    const posted = postFlowerCutLabour(state, {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 4,
      workerId,
    });
    expect(posted.posting?.hours).toBe(12);
    const afterPosting = posted.state;
    const workerAfterPosting = afterPosting.labour?.workers.find(
      (w) => w.id === workerId,
    );
    // 8 regular + 4 * 1.5 overtime = 14 h of wage, 20 fatigue.
    expect(workerAfterPosting?.payAccruedCents).toBe(14 * 2_000);
    expect(workerAfterPosting?.fatigue).toBe(20);

    const nightClock = { ...afterPosting.clock, phase: 'night' as const };
    const night = createLaborSystem().run(
      { ...afterPosting, clock: nightClock },
      { completedClock: nightClock, seed: 'fcc' },
    );
    const settledWorker = night.labour?.workers.find((w) => w.id === workerId);
    expect(settledWorker?.payAccruedCents).toBe(0);
    // Exactly the 14 h wage for this cutter became payable, no second
    // overtime premium.
    expect(settledWorker?.lastSettledPayCents).toBe(14 * 2_000);
    // 20 fatigue - night recovery (12 * (1 - 4/8)) = 14.
    expect(settledWorker?.fatigue).toBe(14);
  });

  test('FCC-12 a bound owner operator settles an owner cut posting', () => {
    const state = crewState();
    const settled = settle(state, 'W-owner');
    const ownerPosting = postings(settled).find(
      (posting) => posting.workerId === 'W-owner',
    );
    expect(ownerPosting).toBeDefined();
    expect(ownerPosting?.hours).toBeGreaterThan(0);
  });

  test('FCC-13 a refused per-cut posting never settles the cut', () => {
    const state = crewState();
    const noGloves: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        labourCompliance: { filings: [], ppe: [] },
      },
    };
    const refused = settle(noGloves, null);
    expect(
      refused.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(0);
    expect(
      refused.extendedSystems?.flowerCutLabour?.postings ?? [],
    ).toHaveLength(0);
    expect(
      refused.notices.some((notice) => notice.code === 'PPE_REQUIRED'),
    ).toBe(true);
  });

  test('FCC-08/FCC-04 observation publishes the crew cut qualification and posting summary', () => {
    const settled = settle(crewState());
    const observation = buildObservation(settled, { catalog });
    const crew = observation.readiness?.crew ?? [];
    const cutter = crew.find((entry) => entry.workerId === workerId);
    expect(cutter?.flowerCutQualified).toBe(true);
    expect(cutter?.qualifiedOperations).toContain('harvest');
    expect(observation.flowerEnterprise?.flowerCutLabour.postings).toBe(1);
    expect(
      observation.flowerEnterprise?.flowerCutLabour.hours ?? 0,
    ).toBeGreaterThan(0);
  });
});
