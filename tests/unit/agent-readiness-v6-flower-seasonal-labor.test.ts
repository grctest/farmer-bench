/** Regression coverage for the agent-readiness v6 flower seasonal-labor findings (SL-01..SL-17). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  runDayFromCalendarDate as dayForDate,
  runDayFromCalendarDate,
} from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { applyFlowerHarvestCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { consumeDeliveryBookings } from '../../src/farmbench/engine/direct-channels.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
} from '../../src/farmbench/engine/flower-contract.ts';
import { flowerEnterpriseBudget } from '../../src/farmbench/engine/flower-enterprise.ts';
import {
  FLOWER_CUT_CREW_SIZE,
  flowerCutHoursForAcres,
  postFlowerCutLabour,
} from '../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../src/farmbench/engine/labor-system.ts';
import {
  isPeakHirePhase,
  seasonalCrewDemand,
} from '../../src/farmbench/engine/labour-management.ts';
import { onboardingPhaseForDay } from '../../src/farmbench/engine/labour-ramp.ts';
import {
  applyDeliveryWindowMisses,
  DELIVERY_MISS_PENALTY_CENTS_PER_BU,
  DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH,
} from '../../src/farmbench/engine/market-system.ts';
import {
  crewPayRampProjection,
  domainObservationAlerts,
} from '../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { safetyHazardRate } from '../../src/farmbench/engine/safety.ts';
import { safetyIncidentRate } from '../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { handHarvestCrewCovers } from '../../src/farmbench/tools/harvest-gates.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const cutClock = clockAtTick((cutDay - 1) * 4);
const workerId = 'W-SL';

function flowerCrop() {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerStand(day = cutDay) {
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
      expectedCutsPerYear: flowerCrop().cutting?.expected_cuts_per_year ?? 4,
      windows: flowerCrop().cutting?.windows ?? [],
      yearIndex: 0,
      day,
    }),
  };
}

function crewState(
  acres: number,
  options?: {
    readonly crew?: number;
    readonly skill?: number;
    readonly specialty?: string;
    readonly hiredDay?: number;
    readonly performanceScore?: number;
    readonly withCooler?: boolean;
  },
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const crewCount = options?.crew ?? 4;
  const workers = Array.from({ length: crewCount }, (_, index) => ({
    id: index === 0 ? workerId : `${workerId}-${index + 1}`,
    role: 'flower_cutter',
    skill: options?.skill ?? 0.7,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: ['equipment_training'],
    ...(options?.hiredDay === undefined
      ? {}
      : { hiredDay: options.hiredDay, hiredYearIndex: 0 }),
  }));
  const state: FarmState = {
    ...base,
    clock: cutClock,
    fields: [
      {
        ...unzoned,
        acres,
        cropStand: flowerStand(),
        residueKgHa: 0,
      },
    ],
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: workers.map((worker) => ({
      workerId: worker.id,
      specialty: options?.specialty ?? 'flower_cutter',
      specialtySkill: worker.skill,
      spendLimitCents: 10_000_000,
      ...(options?.performanceScore === undefined
        ? {}
        : { performanceScore: options.performanceScore }),
    })) as never,
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
      },
    },
  };
  return options?.withCooler === false ? state : requireCooler(state);
}

function requireCooler(state: FarmState): FarmState {
  const tool = findTool('build_structure');
  if (tool === undefined) throw new Error('missing build_structure');
  const built = tool.invoke(
    state,
    { structureKind: 'flower_cooler' },
    { catalog },
  );
  return built.state;
}

function cutOrder(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-SL-CUT',
    operation: 'harvest' as const,
    fieldId: field.id,
    acres: field.acres,
    zones: undefined,
    machineId: null,
    operatorId: workerId,
    status: 'complete' as const,
    effectData: { kind: 'harvest_crop' as const, cropId: 'cut_flowers' },
  } as unknown as Parameters<typeof applyFlowerHarvestCompletion>[1];
}

describe('SL-01 flower cut settles at field scale', () => {
  // @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
  test('a 20-acre cut with a 4-hand crew settles and books a 60 h per-hand share', () => {
    expect(FLOWER_CUT_CREW_SIZE['cut_flowers']).toBe(4);
    expect(flowerCutHoursForAcres('cut_flowers', 20)).toBe(240);
    const state = crewState(20);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const settled = applyFlowerHarvestCompletion(
      state,
      cutOrder(state),
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    const postings = settled.extendedSystems?.flowerCutLabour?.postings ?? [];
    expect(postings).toHaveLength(1);
    expect(postings[0]?.hours).toBe(60);
    const cutLots = settled.inventory.filter(
      (lot) => lot.productId === 'cut_flowers',
    );
    expect(cutLots.length).toBeGreaterThan(0);
    for (const lot of cutLots) {
      expect(lot.quantity).toBeLessThanOrEqual(2_400);
    }
    expect(
      cutLots.reduce((total, lot) => total + lot.quantity, 0),
    ).toBeGreaterThan(0);
    expect(settled.fields[0]?.cropStand?.flowerCutting?.cutsThisYear).toBe(1);
  });

  test('a single hand cannot cover the crew share and the cut is refused', () => {
    const state = crewState(20, { crew: 1 });
    const refused = postFlowerCutLabour(state, {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 20,
      workerId,
    });
    expect(refused.posting).toBeUndefined();
    expect(refused.code).toBe('OPERATOR_EXHAUSTED');
  });
});

describe('SL-02 hired crew gates the hand harvest', () => {
  test('four employed qualified cutters satisfy the crew gate without a contractor', () => {
    const withCrew = crewState(20);
    expect(handHarvestCrewCovers(withCrew, 'cut_flowers', cutDay, 4, 20)).toBe(
      true,
    );
    const noCrew = crewState(20, { crew: 0 });
    expect(handHarvestCrewCovers(noCrew, 'cut_flowers', cutDay, 4, 20)).toBe(
      false,
    );
  });
});

describe('SL-03 flower_cutter specialty binds flower harvests', () => {
  function harvestOrder(cropId: string) {
    const state = crewState(1);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...createWorkOrder({
        id: 'WO-SL-SPEC',
        operation: 'harvest',
        fieldId: field.id,
        acres: 1,
        plan: planOperation(
          { acres: 1, widthM: field.widthM, lengthM: field.lengthM },
          { implementWidthM: 12, speedKmh: 10, baseEfficiency: 0.95 },
        ),
        createdTick: state.clock.ticks,
        effectData: { kind: 'harvest_crop', cropId },
      }),
      operatorId: workerId,
    };
  }

  test('flower_cutter binds a cut_flowers harvest and machine_operator does not', () => {
    const state = crewState(1);
    expect(
      operatorQualifiedForOperation(
        state,
        workerId,
        'harvest',
        harvestOrder('cut_flowers'),
      ),
    ).toBe(true);
    const machineOperator = crewState(1, { specialty: 'machine_operator' });
    expect(
      operatorQualifiedForOperation(
        machineOperator,
        workerId,
        'harvest',
        harvestOrder('cut_flowers'),
      ),
    ).toBe(false);
  });

  test('flower_cutter is refused on a non-flower harvest and the duty is rosterable', () => {
    const state = crewState(1);
    expect(
      operatorQualifiedForOperation(
        state,
        workerId,
        'harvest',
        harvestOrder('corn'),
      ),
    ).toBe(false);
    const tool = findTool('manage_workforce');
    if (tool === undefined) throw new Error('missing manage_workforce');
    const roster = tool.invoke(
      state,
      {
        action: 'roster',
        task: 'flower_cut',
        assignees: [workerId],
        intervalDays: 1,
      },
      { catalog },
    );
    expect(roster.code).toBe('OK');
  });
});

describe('SL-05/SL-16 delivery commitments and miss penalty', () => {
  test('schedule_delivery books a florist bunch slot and consume removes it', () => {
    const state = crewState(1);
    const morning: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'M' },
    };
    const tool = findTool('schedule_delivery');
    if (tool === undefined) throw new Error('missing schedule_delivery');
    const booked = tool.invoke(
      morning,
      { dest: 'florist_direct', deliveryDay: morning.clock.day, bushels: 50 },
      { catalog },
    );
    expect(booked.code).toBe('OK');
    const item = (booked.data as Record<string, unknown>) ?? {};
    expect(item['unit']).toBe('bunch');
    const scheduled = booked.state.scheduled.filter(
      (entry) => entry.productId === 'florist_direct',
    );
    expect(scheduled).toHaveLength(1);
    const nextDay: FarmState = {
      ...booked.state,
      clock: {
        ...booked.state.clock,
        day: booked.state.clock.day + 1,
      },
    };
    const missed = applyDeliveryWindowMisses(nextDay, nextDay.clock);
    expect(
      missed.notices.some((notice) => notice.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(true);
    // A same-day sale consumes the booking: the next Night must not treat the
    // fulfilled commitment as a missed window.
    const consumed = consumeDeliveryBookings(booked.state, 'florist_direct');
    expect(consumed.consumedIds).toHaveLength(1);
    const fulfilledNextDay: FarmState = {
      ...consumed.state,
      clock: {
        ...consumed.state.clock,
        day: consumed.state.clock.day + 1,
      },
    };
    const noMiss = applyDeliveryWindowMisses(
      fulfilledNextDay,
      fulfilledNextDay.clock,
    );
    expect(
      noMiss.notices.some((notice) => notice.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(false);
  });

  test('a bunch miss reports its unit and charges the per-bunch rate', () => {
    const state = crewState(1);
    const day = state.clock.day;
    const withBooking: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-SL-BUNCH',
          dueDay: day,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'florist_direct',
          quantity: 50,
          unit: 'bunch',
        },
        {
          id: 'DELIVERY-SL-GRAIN',
          dueDay: day,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const nextDay: FarmState = {
      ...withBooking,
      clock: { ...withBooking.clock, day: day + 1 },
    };
    const missed = applyDeliveryWindowMisses(nextDay, nextDay.clock);
    const bunchNotice = missed.notices.find(
      (notice) =>
        notice.code === 'DELIVERY_WINDOW_MISSED' &&
        notice.id.includes('DELIVERY-SL-BUNCH'),
    );
    const buNotice = missed.notices.find(
      (notice) =>
        notice.code === 'DELIVERY_WINDOW_MISSED' &&
        notice.id.includes('DELIVERY-SL-GRAIN'),
    );
    expect(bunchNotice).toBeDefined();
    expect((bunchNotice as Record<string, unknown>)['unit']).toBe('bunch');
    expect((bunchNotice as Record<string, unknown>)['penaltyCents']).toBe(
      50 * DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH,
    );
    expect((buNotice as Record<string, unknown>)['unit']).toBe('bu');
    expect((buNotice as Record<string, unknown>)['penaltyCents']).toBe(
      100 * DELIVERY_MISS_PENALTY_CENTS_PER_BU,
    );
  });
});

describe('SL-07 skill/ramp reach the flower cut', () => {
  test('a trained cutter grades a higher bunch value than a fresh cutter', () => {
    const trained = crewState(1, { skill: 0.9 });
    const trainedField = trained.fields[0];
    if (trainedField === undefined) throw new Error('missing field');
    const trainedSettled = applyFlowerHarvestCompletion(
      trained,
      cutOrder(trained),
      trainedField,
      0,
      flowerCrop(),
      trained.clock,
    );
    const fresh = crewState(1, { skill: 0.6 });
    const freshField = fresh.fields[0];
    if (freshField === undefined) throw new Error('missing field');
    const freshSettled = applyFlowerHarvestCompletion(
      fresh,
      cutOrder(fresh),
      freshField,
      0,
      flowerCrop(),
      fresh.clock,
    );
    const trainedLot = trainedSettled.inventory.find(
      (lot) => lot.productId === 'cut_flowers',
    );
    const freshLot = freshSettled.inventory.find(
      (lot) => lot.productId === 'cut_flowers',
    );
    expect(
      (trainedLot?.valueCents ?? 0) / (trainedLot?.quantity ?? 1),
    ).toBeGreaterThan((freshLot?.valueCents ?? 0) / (freshLot?.quantity ?? 1));
  });

  test('a ramped cutter books the onboarding hours multiplier', () => {
    const fresh = crewState(1, { hiredDay: cutDay });
    const posted = postFlowerCutLabour(fresh, {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 1,
      workerId,
    });
    expect(posted.posting?.hours).toBeGreaterThan(3);
  });
});

describe('SL-09 per-bunch cost basis', () => {
  test('a cut posting stores bunches and cost per bunch and the budget reads it', () => {
    const state = crewState(20);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const settled = applyFlowerHarvestCompletion(
      state,
      cutOrder(state),
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    const posting = settled.extendedSystems?.flowerCutLabour?.postings[0];
    expect(posting?.bunches).toBeGreaterThan(0);
    expect(posting?.costPerBunchCents).toBe(
      Math.round((posting?.payCents ?? 0) / (posting?.bunches ?? 1)),
    );
    const budget = flowerEnterpriseBudget(settled, 'cut_flowers');
    expect(budget?.costPerBunchCents).toBe(posting?.costPerBunchCents);
  });
});

describe('SL-11 peak hire window covers the flower cut calendar', () => {
  test('a June cut day is a peak flower_cut onboarding phase', () => {
    const juneDay = dayForDate(6, 10);
    expect(onboardingPhaseForDay(juneDay)).toBe('flower_cut');
    expect(isPeakHirePhase('flower_cut')).toBe(true);
    expect(seasonalCrewDemand('flower_cut', 10)).toBe(12.5);
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: juneDay },
    };
    const tool = findTool('get_hire_market');
    if (tool === undefined) throw new Error('missing get_hire_market');
    const market = tool.invoke(state, {}, { catalog, seed: 'sl-11' });
    expect(market.code).toBe('OK');
    const data = market.data as Record<string, unknown>;
    expect(data['seasonPhase']).toBe('flower_cut');
    expect(typeof data['seasonalCrewDemand']).toBe('number');
  });
});

describe('SL-12 short cutting crew is an observation alert', () => {
  test('a queued hand-harvest order names manage_harvest until the crew is covered', () => {
    const state = crewState(1, { crew: 0 });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = createWorkOrder({
      id: 'WO-SL-ALERT',
      operation: 'harvest',
      fieldId: field.id,
      acres: 1,
      plan: planOperation(
        { acres: 1, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 12, speedKmh: 10, baseEfficiency: 0.95 },
      ),
      createdTick: state.clock.ticks,
      effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
    });
    const queued: FarmState = {
      ...state,
      workOrders: [...state.workOrders, order],
    };
    const alerts = domainObservationAlerts(queued);
    const gap = alerts.find(
      (alert) => alert.id === `harvest:hand-crew:${order.id}`,
    );
    expect(gap).toBeDefined();
    expect(gap?.enablingTool).toBe('manage_harvest');
    const covered = crewState(1);
    const coveredField = covered.fields[0];
    if (coveredField === undefined) throw new Error('missing field');
    const coveredState: FarmState = {
      ...covered,
      workOrders: [...covered.workOrders, order],
    };
    const cleared = domainObservationAlerts(coveredState).find(
      (alert) => alert.id === `harvest:hand-crew:${order.id}`,
    );
    expect(cleared).toBeUndefined();
  });
});

describe('SL-13 ramp readout uses the onboarding phase', () => {
  test('a harvest-window day reports the 16-day ramp, not 14', () => {
    const base = buildStartingState(catalog);
    const worker = {
      id: 'W-RAMP',
      role: 'flower_cutter',
      skill: 0.6,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      hiredDay: 250,
      hiredYearIndex: 0,
    };
    const harvestState: FarmState = {
      ...base,
      clock: { ...base.clock, day: 250, yearIndex: 0 },
    };
    const projection = crewPayRampProjection(worker, harvestState);
    expect(projection.rampDaysRemaining).toBe(16);
    const offPeak: FarmState = {
      ...base,
      clock: { ...base.clock, day: 180, yearIndex: 0 },
    };
    const offProjection = crewPayRampProjection(
      { ...worker, hiredDay: 180 },
      offPeak,
    );
    expect(offProjection.rampDaysRemaining).toBe(14);
  });
});

describe('SL-14 safety hazard helper is live', () => {
  test('incident rate agrees with the hazard rate and certified stays halved', () => {
    expect(safetyHazardRate(true, 0.02)).toBe(0.01);
    expect(safetyIncidentRate(true, 0.02, 0, 1)).toBe(
      safetyHazardRate(true, 0.02),
    );
    expect(safetyIncidentRate(false, 0.02, 0, 1)).toBe(
      safetyHazardRate(false, 0.02),
    );
    expect(safetyIncidentRate(true, 0.02, 0, 1)).toBeLessThan(
      safetyIncidentRate(false, 0.02, 0, 1),
    );
  });
});

describe('SL-17 payroll telemetry has no tautological deposit', () => {
  test('labour management telemetry never publishes payrollDepositCents', () => {
    const base = buildStartingState(catalog);
    const withWorker = {
      ...base,
      labour: {
        workers: [
          {
            id: 'W-PAY',
            role: 'field',
            skill: 0.7,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    let state = withWorker;
    for (let night = 0; night < 2; night += 1) {
      const clock = { ...state.clock, phase: 'night' as const };
      state = createLaborSystem().run(
        { ...state, clock },
        { completedClock: clock, seed: 'sl-17' },
      );
    }
    const management = state.extendedSystems?.labourManagement;
    if (management !== undefined) {
      expect('payrollDepositCents' in management).toBe(false);
    }
  });
});
