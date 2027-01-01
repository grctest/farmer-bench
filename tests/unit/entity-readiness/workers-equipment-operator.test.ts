/** Equipment operator entity-readiness regressions (EO-01..EO-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  FATIGUE_RECOVERY_PER_NIGHT,
  operatorHoursWorkedOnDay,
  recordOperatorHoursWorked,
  updateWorkerDay,
  type WorkerState,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { ROLE_WAGE_BAND } from '../../../src/farmbench/engine/labour-management.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { crewPayRampProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  computeDetailedNav,
  computeNav,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-equipment-operator]]
const catalog = await loadCatalogBundle();

/** Tool invocation context shared by the registry-level checks. */
const context = { catalog, seed: 'workers-equipment-operator' };

/** Invokes a registered tool the same way the dispatcher does. */
function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  ctx: unknown = context,
) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, ctx as never);
}

/** Minimal hired operator with published baseline terms. */
function worker(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-1',
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    ...overrides,
  };
}

/** Starting state with one hired operator and an optional worker seam. */
function withWorker(
  overrides: Partial<WorkerState> = {},
  seam: Record<string, unknown> = {},
  wagesPayableCents = 0,
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: { workers: [worker(overrides)], wagesPayableCents },
    workerSeams: [{ workerId: 'W-1', ...seam }],
  };
}

/** A simple till order bound to the yard tractor and the named operator. */
function boundOrder(
  state: FarmState,
  operatorId: string,
  acres = 10,
): WorkOrderState {
  const field = state.fields[0];
  const machine = state.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new TypeError('missing field or machine fixture');
  }
  const plan = planOperation(
    { acres, widthM: 100, lengthM: 100 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-EO',
    operation: 'till',
    fieldId: field.id,
    acres,
    plan,
    createdTick: 0,
  });
  return activateWorkOrder(
    {
      ...proposed,
      status: 'reserved' as const,
      machineId: machine.machineId,
      operatorId,
    },
    0,
  );
}

/** Scheduler resources with no overhead holdback, so one order can dispatch. */
const RESOURCES = {
  crew: 3,
  machines: 3,
  trucks: 2,
  overheadReserveHours: 0,
};

describe('EO-01 role-to-band wage resolution', () => {
  test('operator maps to the machinery band and hires inside it', () => {
    expect(ROLE_WAGE_BAND.operator).toBe('machinery');
    const base = buildStartingState(catalog);
    const hired = invoke('hire_worker', base, {
      workerId: 'W-EO1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    const mark = invoke('open_negotiation', base, {
      profileId: 'neg-supplier-standard',
      counterpartyId: 'supplier-1',
      subjectKind: 'wage',
      subjectId: 'operator',
    });
    expect(mark.code).toBe('OK');
    expect(
      (
        mark.data as {
          session?: { fairPriceCents?: number };
          fairPriceCents?: number;
        }
      ).session?.fairPriceCents ??
        (mark.data as { fairPriceCents?: number }).fairPriceCents,
    ).toBe(1800);
  });

  test('rejects an operator below the machinery floor without moving cash', () => {
    const base = buildStartingState(catalog);
    const hired = invoke('hire_worker', base, {
      workerId: 'W-EO1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 1500,
    });
    expect(hired.code).toBe('WAGE_OUT_OF_BAND');
    expect(hired.data).toMatchObject({ wage: 1500, min: 1800, max: 3200 });
    expect(hired.state.finance.cashCents).toBe(base.finance.cashCents);
  });
});

describe('EO-02 unpaid wages in NAV obligations', () => {
  test('unpaid wages lower NAV and appear in the obligations bucket', () => {
    const base = buildStartingState(catalog);
    const unpaid: FarmState = {
      ...base,
      labour: { workers: [worker()], wagesPayableCents: 1000 },
    };
    const paid: FarmState = {
      ...base,
      labour: { workers: [worker()], wagesPayableCents: 0 },
    };
    expect(computeNav(unpaid).total).toBe(computeNav(paid).total - 1000);
    expect(computeDetailedNav(unpaid).obligations).toBe(
      computeDetailedNav(paid).obligations + 1000,
    );
  });

  test('paying the bill restores the obligations total exactly once', () => {
    const base = buildStartingState(catalog);
    const unpaid = computeDetailedNav({
      ...base,
      labour: { workers: [worker()], wagesPayableCents: 1000 },
    });
    const paid = computeDetailedNav({
      ...base,
      labour: { workers: [worker()], wagesPayableCents: 0 },
    });
    expect(unpaid.obligations - paid.obligations).toBe(1000);
    expect(unpaid.total).toBe(paid.total - 1000);
  });
});

describe('EO-03 work-order no-show attendance', () => {
  test('a guaranteed no-show pauses the order with zero progress and no wages', () => {
    const state = withWorker({}, { noShowProb: 1 });
    const result = runScheduler(
      { ...state, workOrders: [boundOrder(state, 'W-1')] },
      2,
      state.clock,
      RESOURCES,
      undefined,
      'eo-no-show',
    );
    const order = result.state.workOrders[0];
    expect(order?.status).toBe('paused_operator');
    expect(order?.pausedReason).toBe('operator_no_show');
    expect(result.progressed).toHaveLength(0);
    expect(
      result.effects.some(
        (effect) =>
          effect.type === 'emit' &&
          effect.message.includes('reassign_work_order'),
      ),
    ).toBe(true);
  });

  test('a present operator progresses and accrues pay normally', () => {
    const state = withWorker(
      {},
      { noShowProb: 0, specialty: 'machine_operator' },
    );
    const result = runScheduler(
      { ...state, workOrders: [boundOrder(state, 'W-1', 100)] },
      2,
      state.clock,
      RESOURCES,
      undefined,
      'eo-present',
    );
    expect(result.progressed).toHaveLength(1);
    expect(['active', 'complete']).toContain(
      result.state.workOrders[0]?.status ?? 'missing',
    );
    const afterDay = createLaborSystem().run(result.state, {
      completedClock: { ...state.clock, phase: 'morning' },
      seed: 'eo-present',
    });
    expect((afterDay.labour?.workers[0]?.payAccruedCents ?? 0) > 0).toBe(true);
  });
});

describe('EO-04 hired-hand exhaustion recovery', () => {
  test('rest_worker books time off without minting cash and recovers at Night', () => {
    const state = withWorker({ fatigue: 95 });
    const rested = invoke('rest_worker', state, { workerId: 'W-1' });
    expect(rested.code).toBe('OK');
    expect(
      (rested.data as { timeOffDays: number }).timeOffDays,
    ).toBeGreaterThan(0);
    expect(rested.state.finance.cashCents).toBe(state.finance.cashCents);
    const night = createLaborSystem().run(rested.state, {
      completedClock: { ...state.clock, phase: 'night' },
      seed: 'eo-rest',
    });
    expect(night.labour?.workers[0]?.fatigue).toBeLessThan(90);
  });

  test('exhaustion rejections point hired hands at rest_worker', () => {
    const state = withWorker({ fatigue: 95 });
    const assigned = invoke('assign_task', state, {
      workerId: 'W-1',
      kind: 'fence_patrol',
    });
    expect(assigned.data).toMatchObject({ enablingTool: 'rest_worker' });
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const queued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-EO',
        operation: 'till',
        fieldId: field.id,
        acres: 10,
        plan: planOperation(
          { acres: 10, widthM: 100, lengthM: 100 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        createdTick: 0,
      }),
      'test_delegation',
    );
    const delegated = invoke(
      'delegate_work_order',
      { ...state, workOrders: [queued] },
      { workOrderId: 'WO-EO', workerId: 'W-1' },
    );
    expect(delegated.data).toMatchObject({ enablingTool: 'rest_worker' });
    const proposed = createWorkOrder({
      id: 'WO-EO',
      operation: 'till',
      fieldId: field.id,
      acres: 10,
      plan: planOperation(
        { acres: 10, widthM: 100, lengthM: 100 },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
      ),
      createdTick: 0,
    });
    const activation = activateOperationWorkOrder(
      { ...state, workOrders: [proposed] },
      {
        id: 'WO-EO',
        machineId: state.machinery.machines[0]?.machineId,
        operatorId: 'W-1',
      },
      RESOURCES,
    );
    expect(activation.data).toMatchObject({ enablingTool: 'rest_worker' });
  });

  test('an exhausted pause alert offers a real reassignment tool', () => {
    const exhausted = withWorker({ fatigue: 95 });
    const replacement = worker({
      id: 'W-2',
      certifications: ['equipment_training'],
    });
    const base: FarmState = {
      ...exhausted,
      labour: {
        workers: [...(exhausted.labour?.workers ?? []), replacement],
        wagesPayableCents: 0,
      },
      workerSeams: [
        ...(exhausted.workerSeams ?? []),
        {
          workerId: 'W-2',
          specialty: 'machine_operator',
          spendLimitCents: 10_000_000,
        },
      ],
    };
    const order: WorkOrderState = {
      ...boundOrder(base, 'W-1'),
      status: 'paused_operator',
      pausedReason: 'operator_exhausted',
    };
    const paused: FarmState = { ...base, workOrders: [order] };
    const observation = buildObservation(paused, { seed: 'eo-alert' });
    const alert = observation.alerts.find(
      (candidate) =>
        candidate.kind === 'work_order' &&
        candidate.status === 'paused_operator',
    );
    expect(alert?.enablingTool).toBe('resume_work_order');
    // The advertised recovery path works with a qualified replacement.
    const resumed = invoke('resume_work_order', paused, {
      workOrderId: 'WO-EO',
      operatorId: 'W-2',
    });
    expect(resumed.code).toBe('OK');
    expect(resumed.state.workOrders[0]?.status).toBe('active');
    expect(resumed.state.workOrders[0]?.operatorId).toBe('W-2');
  });
});

describe('EO-05 fatigue and overtime cycle', () => {
  test('an 8h day is regular pay with no fatigue; 12h pays 1.5x on the excess', () => {
    const hand = worker();
    const regular = updateWorkerDay(hand, {
      hoursWorked: 8,
      overtimeAllowed: false,
      overtimeMultiplier: 1.5,
    });
    expect(regular.payAccruedCents).toBe(16_000);
    expect(regular.fatigue).toBe(0);
    const overtime = updateWorkerDay(hand, {
      hoursWorked: 12,
      overtimeAllowed: true,
      overtimeMultiplier: 1.5,
    });
    expect(overtime.payAccruedCents).toBe(28_000);
    expect(overtime.fatigue).toBeGreaterThan(0);
  });

  test('a rested Night sheds fatigue by the published amount', () => {
    expect(FATIGUE_RECOVERY_PER_NIGHT).toBeGreaterThan(0);
    const state = withWorker({ fatigue: 40 });
    const night = createLaborSystem().run(state, {
      completedClock: { ...state.clock, phase: 'night' },
      seed: 'eo-night',
    });
    expect(night.labour?.workers[0]?.fatigue).toBe(
      40 - FATIGUE_RECOVERY_PER_NIGHT,
    );
  });

  test('the qualification gate checks booked hours, not the shift string', () => {
    const state = withWorker({}, { specialty: 'machine_operator' });
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(workerAvailable(worker(), 13)).toBe(false);
    const overCap: WorkOrderState = {
      ...boundOrder(state, 'W-1'),
      lastProgressHours: 13,
    };
    expect(operatorQualifiedForOperation(state, 'W-1', 'till', overCap)).toBe(
      false,
    );
    const normal: WorkOrderState = { ...overCap, lastProgressHours: 8 };
    expect(operatorQualifiedForOperation(state, 'W-1', 'till', normal)).toBe(
      true,
    );
  });

  test('progressed orders accumulate to the absolute-day seam and the 1.5x band binds', () => {
    const state = withWorker(
      {},
      { noShowProb: 0, specialty: 'machine_operator' },
    );
    const day = absoluteRunDay(state.clock.yearIndex, state.clock.day);
    const orders = [{ ...boundOrder(state, 'W-1', 4000), id: 'WO-EO-DAY' }];
    let working: FarmState = { ...state, workOrders: orders };
    for (let tick = 0; tick < 6; tick += 1) {
      working = runScheduler(
        working,
        2,
        state.clock,
        RESOURCES,
        undefined,
        'eo-daily-hours',
      ).state;
    }
    expect(operatorHoursWorkedOnDay(working, 'W-1', day)).toBe(12);
    expect(working.workerSeams?.[0]?.hoursWorkedTodayDay).toBe(day);
    const overBand: WorkOrderState = {
      ...(orders[0] as WorkOrderState),
      lastProgressHours: 2,
    };
    expect(
      operatorQualifiedForOperation(working, 'W-1', 'till', overBand),
    ).toBe(false);
    const reset = createLaborSystem().run(working, {
      completedClock: { ...state.clock, phase: 'night' },
      seed: 'eo-daily-reset',
    });
    expect(operatorHoursWorkedOnDay(reset, 'W-1', day)).toBe(0);
    expect(operatorQualifiedForOperation(reset, 'W-1', 'till', overBand)).toBe(
      true,
    );
  });

  test('one more two-hour tick fits at 10h but a booking at 12h is refused', () => {
    const state = withWorker({}, { specialty: 'machine_operator' });
    const day = absoluteRunDay(state.clock.yearIndex, state.clock.day);
    const tenHours = recordOperatorHoursWorked(state, 'W-1', 10, day);
    expect(
      operatorQualifiedForOperation(tenHours, 'W-1', 'till', {
        ...boundOrder(tenHours, 'W-1'),
        lastProgressHours: 2,
      }),
    ).toBe(true);
    const twelveHours = recordOperatorHoursWorked(state, 'W-1', 12, day);
    const proposed = createWorkOrder({
      id: 'WO-EO-CAP',
      operation: 'till',
      fieldId: state.fields[0]?.id ?? '',
      acres: 10,
      plan: planOperation(
        { acres: 10, widthM: 100, lengthM: 100 },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
      ),
      createdTick: 0,
    });
    const activation = activateOperationWorkOrder(
      { ...twelveHours, workOrders: [proposed] },
      {
        id: 'WO-EO-CAP',
        machineId: state.machinery.machines[0]?.machineId,
        operatorId: 'W-1',
      },
      RESOURCES,
    );
    expect(activation.code).toBe('DAILY_HOURS_EXCEEDED');
    expect(activation.data).toMatchObject({
      dailyCapHours: 12,
      enablingTool: 'advance_one_day',
    });
  });
});

describe('EO-06 machine-operator specialty skill floor', () => {
  test('skill 0.65 with the published specialty clears the 0.6 machine floor', () => {
    const state = withWorker(
      { skill: 0.65 },
      { specialty: 'machine_operator' },
    );
    expect(operatorQualifiedForOperation(state, 'W-1', 'till')).toBe(true);
  });

  test('skill 0.55 and an unspecialized hand are both rejected', () => {
    const underFloor = withWorker(
      { skill: 0.55 },
      { specialty: 'machine_operator' },
    );
    expect(operatorQualifiedForOperation(underFloor, 'W-1', 'till')).toBe(
      false,
    );
    const unspecialized = withWorker({ skill: 1 });
    expect(operatorQualifiedForOperation(unspecialized, 'W-1', 'till')).toBe(
      false,
    );
    const field = unspecialized.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const proposed: WorkOrderState = {
      ...createWorkOrder({
        id: 'WO-EO',
        operation: 'till',
        fieldId: field.id,
        acres: 10,
        plan: planOperation(
          { acres: 10, widthM: 100, lengthM: 100 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        createdTick: 0,
      }),
      status: 'proposed',
    };
    const activation = activateOperationWorkOrder(
      { ...unspecialized, workOrders: [proposed] },
      {
        id: 'WO-EO',
        machineId: unspecialized.machinery.machines[0]?.machineId,
        operatorId: 'W-1',
      },
      RESOURCES,
    );
    expect(activation.code).toBe('SPECIALTY_REQUIRED');
  });
});

describe('EO-07 accrued pay readout', () => {
  test('accrued pay pays from payAccruedCents, withheld pay stays separate', () => {
    const state = withWorker({ payAccruedCents: 1000 });
    const hand = state.labour?.workers[0];
    if (hand === undefined) throw new TypeError('missing worker');
    expect(crewPayRampProjection(hand, state)).toMatchObject({
      payAccruedCents: 1000,
      withheldPayCents: 0,
    });
    const withheld = withWorker({
      payAccruedCents: 700,
      withheldPayCents: 300,
    });
    const withheldHand = withheld.labour?.workers[0];
    if (withheldHand === undefined) throw new TypeError('missing worker');
    const projected = crewPayRampProjection(withheldHand, withheld);
    expect(projected.payAccruedCents).toBe(700);
    expect(projected.withheldPayCents).toBe(300);
    const observation = buildObservation(withheld, { seed: 'eo-pay' });
    const crew = observation.readiness.crew[0];
    expect(crew?.payAccruedCents).toBe(700);
    expect(crew?.withheldPayCents).toBe(300);
  });
});

describe('EO-08 state-derived haul distance and skill', () => {
  const withPpeStock = (state: FarmState): FarmState => ({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'respirator', quantity: 1 }],
      },
    },
  });
  const processorRun = (certifications: readonly string[]) => {
    const base = withPpeStock(
      withWorker(
        { skill: 1, certifications: [...certifications] },
        { cdlExemptMiles: 0, specialty: 'machine_operator' },
      ),
    );
    const machine = base.machinery.machines.find((candidate) =>
      (candidate.equipmentId ?? '').includes('truck'),
    );
    if (machine === undefined) throw new TypeError('missing truck');
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
    );
    const order: WorkOrderState = {
      ...createWorkOrder({
        id: 'WO-HAUL',
        operation: 'haul',
        fieldId: field.id,
        acres: 10,
        plan,
        createdTick: 0,
        effectData: {
          kind: 'haul_grain',
          lotId: 'LOT-EO',
          dest: 'processor',
          bushels: 100,
        },
      }),
      status: 'proposed',
    };
    const activate = (stateOverride: FarmState = base) =>
      activateOperationWorkOrder(
        { ...stateOverride, workOrders: [order] },
        {
          id: 'WO-HAUL',
          machineId: machine.machineId,
          operatorId: 'W-1',
          distanceKm: 1,
        },
        RESOURCES,
      );
    return { base, order, activate };
  };

  test('a forged short distance cannot clear the CDL gate', () => {
    const { base, order, activate } = processorRun([]);
    expect(operatorQualifiedForOperation(base, 'W-1', 'haul', order)).toBe(
      false,
    );
    const blocked = activate();
    expect(blocked.code).toBe('INSUFFICIENT_SKILL');
    expect(blocked.data).toMatchObject({
      operatorId: 'W-1',
      operation: 'haul',
      skill: 1,
    });
    expect(blocked.state.workOrders[0]?.status).toBe('proposed');
  });

  test('an earned CDL clears the same state-derived processor run', () => {
    const { activate } = processorRun(['cdl']);
    expect(activate().code).toBe('OK');
    const unqualified = processorRun([]);
    expect(
      operatorQualifiedForOperation(
        unqualified.base,
        'W-1',
        'haul',
        unqualified.order,
      ),
    ).toBe(false);
  });
});

describe('EO-09 hire-market index schema', () => {
  test('an index call selects a market candidate without an explicit skill', () => {
    const base = buildStartingState(catalog);
    const hired = invoke('hire_worker', base, {
      workerId: 'W-MARKET',
      index: 2,
    });
    expect(hired.code).toBe('OK');
    expect(hired.data).toMatchObject({ marketIndex: 2 });
    expect(hired.data).toHaveProperty('marketSkill');
    expect(hired.data).toHaveProperty('marketReliabilityScore');
  });

  test('an out-of-range index clamps instead of crashing', () => {
    const base = buildStartingState(catalog);
    const hired = invoke('hire_worker', base, {
      workerId: 'W-MARKET',
      candidateIndex: 9999,
    });
    expect(hired.code).toBe('OK');
    const data = hired.data as { marketPoolSize: number; marketIndex: number };
    expect(data.marketIndex).toBe(data.marketPoolSize - 1);
  });
});

describe('EO-11 hired-worker state invariants', () => {
  test('a valid operator passes the invariant hub', () => {
    expect(() => assertStateInvariants(withWorker())).not.toThrow();
  });

  test('an out-of-range shift and a duplicate id fail with named errors', () => {
    const overShift = withWorker({ shiftHours: 24 });
    expect(() => assertStateInvariants(overShift)).toThrow(/labour worker/);
    const duplicate = withWorker();
    const paired = duplicate.labour?.workers[0];
    if (paired === undefined) throw new TypeError('missing worker');
    expect(() =>
      assertStateInvariants({
        ...duplicate,
        labour: {
          wagesPayableCents: 0,
          workers: [paired, paired],
        },
      }),
    ).toThrow(/labour worker/);
  });
});

describe('EO-12 crew readiness operator fields', () => {
  test('publishes specialty, wage, no-show, hours used and shift', () => {
    const order = boundOrder(withWorker(), 'W-1');
    const state = withWorker(
      { skill: 0.55 },
      { specialty: null, noShowProb: 0.15 },
    );
    const observation = buildObservation(
      { ...state, workOrders: [{ ...order, lastProgressHours: 6 }] },
      { seed: 'eo-crew' },
    );
    expect(observation.readiness.crew[0]).toMatchObject({
      specialty: null,
      hourlyWageCents: 2000,
      noShowProb: 0.15,
      hoursUsedToday: 6,
      shiftHours: 8,
    });
  });

  test('missing seams fall back to one minus reliability, never omitted', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: { workers: [worker()], wagesPayableCents: 0 },
    };
    const crew = buildObservation(state, { seed: 'eo-default' }).readiness
      .crew[0];
    expect(crew).toMatchObject({ specialty: null, hoursUsedToday: 0 });
    expect(crew?.noShowProb).toBeCloseTo(0.15);
    expect(Object.keys(crew ?? {})).toContain('hourlyWageCents');
    expect(Object.keys(crew ?? {})).toContain('shiftHours');
  });
});
