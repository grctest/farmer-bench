/** Scheduler wired into tick. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advancePhase,
  clockAtTick,
  PHASES,
} from '../../../src/farmbench/engine/clock.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSchedulerSystem,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#scheduler wired into tick]]
describe('scheduler wired into tick', () => {
  test('advances a work order and posts costs on completion', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-TILL-002',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-001',
    });
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, 'row_crop_tractor_150', 'W-001'),
      0,
    );
    const seeded: FarmState = { ...state, workOrders: [active] };
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });

    let current = seeded;
    let completed = false;
    for (let tickIndex = 0; tickIndex < 20; tickIndex += 1) {
      current = runTick(current, [scheduler], undefined, undefined, {
        allowPartialSystems: true,
      });
      if (current.workOrders[0]?.status === 'complete') {
        completed = true;
        break;
      }
    }
    expect(completed).toBe(true);
    assertLedgerBalanced(current.ledger);
    expect(
      current.notices.some((notice) => notice.code === 'WORK_ORDER_COMPLETE'),
    ).toBe(true);
    // Completion posts its cost to the ledger; engine-hour wear is charged by
    // the machinery system, not by the engine-level scheduler tick.
    expect(current.ledger.postings.length).toBeGreaterThan(
      state.ledger.postings.length,
    );
    expect(current.finance.cashCents).toBeLessThan(state.finance.cashCents);
  });

  test('night tick with no field hours does not charge work-order costs', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');

    let nightState = state;
    for (let index = 0; index < 3; index += 1) {
      nightState = {
        ...nightState,
        clock: advancePhase(nightState.clock),
      };
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-NIGHT',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
          machineId: machine.machineId,
          operatorId: 'W-owner',
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const seeded = { ...nightState, workOrders: [active] };
    const cashBefore = seeded.finance.cashCents;
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });

    const next = runTick(seeded, [scheduler], undefined, undefined, {
      allowPartialSystems: true,
    });

    expect(next.workOrders[0]?.progressPct).toBe(0);
    expect(next.finance.cashCents).toBe(cashBefore);
    assertLedgerBalanced(next.ledger);
  });

  test('dispatches the highest-priority queued work when capacity frees', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const fastPlan = { ...operationPlan, areaRateAcH: 100 };
    const first = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-FIRST',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: fastPlan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriorityQueued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-LOW',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 1,
        priority: 1,
      }),
      'phase_capacity',
    );
    const highPriorityQueued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-HIGH',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 2,
        priority: 2,
      }),
      'phase_capacity',
    );

    const result = runScheduler(
      {
        ...state,
        workOrders: [first, lowPriorityQueued, highPriorityQueued],
      },
      1,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('complete');
    expect(result.state.workOrders[1]).toMatchObject({
      id: 'WO-QUEUED-LOW',
      status: 'queued',
    });
    expect(result.state.workOrders[2]).toMatchObject({
      id: 'WO-QUEUED-HIGH',
      status: 'active',
      machineId: expect.any(String),
      operatorId: 'W-owner',
    });
    expect(result.progressed.map(({ order }) => order.id)).toEqual([
      'WO-FIRST',
    ]);
  });

  test('does not dispatch queued work without field hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const queued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-NIGHT',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 0,
      }),
      'phase_capacity',
    );

    const result = runScheduler(
      { ...state, workOrders: [queued] },
      0,
      { ...state.clock, phase: 'night' },
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('queued');
  });

  test('automatically resumes weather-paused work when resources recover', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WEATHER-RESUME',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: { ...operationPlan, areaRateAcH: 100 },
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const paused = pauseWorkOrder(
      active,
      'weather',
      'field not trafficable',
      state.clock.day,
      state.clock.yearIndex,
    );

    const result = runScheduler(
      { ...state, workOrders: [paused] },
      1,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('complete');
    expect(result.progressed.map(({ order }) => order.id)).toEqual([
      'WO-WEATHER-RESUME',
    ]);
  });
});

// @lat: [[unit-engine#Engine unit tests#scheduler wiring: slip, reserve, trucks, skills, handover, overdue]]
describe('scheduler wiring: slip, reserve, trucks, skills, handover, overdue', () => {
  test('fatigue/sleep/stress slip slows the hero schedule', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const makeActive = (id: string) =>
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id,
            operation: 'till',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: 0,
          }),
          machine.machineId,
          'W-owner',
        ),
        0,
      );
    const fresh = runScheduler(
      { ...state, workOrders: [makeActive('WO-FRESH')] },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 1 },
    );
    const tired = runScheduler(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          wellbeing: {
            fatigue: 80,
            sleepDebt: 50,
            stress: 80,
            consecutiveWorkDays: 0,
            workedHoursToday: 0,
          },
        },
        workOrders: [makeActive('WO-TIRED')],
      },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 1 },
    );
    const freshPct = fresh.state.workOrders[0]?.progressPct ?? 0;
    const tiredPct = tired.state.workOrders[0]?.progressPct ?? 0;
    expect(freshPct).toBeGreaterThan(0);
    expect(tiredPct).toBeLessThan(freshPct);
  });

  test('an explicit overhead reserve trims auto-dispatch field hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const makeSeeded = (id: string) => ({
      ...state,
      workOrders: [
        activateWorkOrder(
          reserveWorkOrder(
            createWorkOrder({
              id,
              operation: 'till',
              fieldId: field.id,
              acres: field.acres,
              plan,
              createdTick: 0,
            }),
            machine.machineId,
            'W-owner',
          ),
          0,
        ),
      ],
    });
    const full = runTick(
      makeSeeded('WO-FULL'),
      [
        createSchedulerSystem({
          resources: { crew: 1, machines: 1, trucks: 1 },
        }),
      ],
      undefined,
      undefined,
      { allowPartialSystems: true },
    );
    const reserved = runTick(
      makeSeeded('WO-RESERVED'),
      [
        createSchedulerSystem({
          resources: {
            crew: 1,
            machines: 1,
            trucks: 1,
            overheadReserveHours: 24,
          },
        }),
      ],
      undefined,
      undefined,
      { allowPartialSystems: true },
    );
    expect(full.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
    expect(reserved.workOrders[0]?.progressPct ?? 0).toBe(0);
  });

  test('hauls queue without trucks and dispatch with them', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const makeQueued = (id: string) =>
      queueWorkOrder(
        createWorkOrder({
          id,
          operation: 'haul',
          fieldId: field.id,
          acres: 10,
          plan,
          createdTick: 0,
        }),
        'test',
      );
    // Truck slots follow the serviceable fleet, not the caller's count.
    const noTruck: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === 'grain_truck_25t'
            ? { ...machine, outOfService: true }
            : machine,
        ),
      },
    };
    const stranded = runScheduler(
      { ...noTruck, workOrders: [makeQueued('WO-HAUL-0')] },
      2,
      noTruck.clock,
      { crew: 2, machines: 2, trucks: 0 },
    );
    expect(stranded.state.workOrders[0]?.status).toBe('queued');
    const hauled = runScheduler(
      { ...state, workOrders: [makeQueued('WO-HAUL-1')] },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(hauled.state.workOrders[0]?.status).toBe('active');
  });

  test('auto-dispatch holds unqualified hands back instead of progressing', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const busy = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-BUSY',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const sprayPlan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const makeSpray = (id: string) =>
      queueWorkOrder(
        createWorkOrder({
          id,
          operation: 'spray',
          fieldId: field.id,
          acres: 10,
          plan: sprayPlan,
          createdTick: 0,
        }),
        'test',
      );
    const uncertified = {
      id: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      certifications: [] as string[],
    };
    const held = runScheduler(
      {
        ...state,
        labour: { workers: [uncertified], wagesPayableCents: 0 },
        workOrders: [busy, makeSpray('WO-SPRAY-HELD')],
      },
      2,
      state.clock,
      { crew: 3, machines: 3, trucks: 2 },
    );
    expect(
      held.state.workOrders.find((order) => order.id === 'WO-SPRAY-HELD')
        ?.status,
    ).toBe('queued');
    // The applicator cert alone is not enough for dispatch either: WPS
    // handling mirrors the booking REGULATORY_BLOCK, so a spray-only
    // hand still queues.
    const sprayOnly = {
      ...uncertified,
      id: 'W-2',
      certifications: ['sprayer_applicator'],
    };
    const stillHeld = runScheduler(
      {
        ...state,
        labour: { workers: [sprayOnly], wagesPayableCents: 0 },
        workOrders: [busy, makeSpray('WO-SPRAY-WPS-HELD')],
      },
      2,
      state.clock,
      { crew: 3, machines: 3, trucks: 2 },
    );
    expect(
      stillHeld.state.workOrders.find(
        (order) => order.id === 'WO-SPRAY-WPS-HELD',
      )?.status,
    ).toBe('queued');
    const certified = {
      ...uncertified,
      id: 'W-2',
      certifications: ['sprayer_applicator', 'wps_handler'],
    };
    const dispatched = runScheduler(
      {
        ...state,
        labour: { workers: [certified], wagesPayableCents: 0 },
        workOrders: [busy, makeSpray('WO-SPRAY-GO')],
      },
      2,
      state.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
    );
    const spray = dispatched.state.workOrders.find(
      (order) => order.id === 'WO-SPRAY-GO',
    );
    expect(spray?.status).toBe('active');
    expect(spray?.operatorId).toBe('W-2');
  });

  test('a stale machine-less pause rebinds a free machine and resumes with telemetry', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-STALE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const stale = {
      ...pauseWorkOrder(
        active,
        'weather',
        'wet',
        state.clock.day,
        state.clock.yearIndex,
      ),
      machineId: null as string | null,
      stale: true,
    };
    const result = runScheduler(
      { ...state, workOrders: [stale] },
      2,
      { ...state.clock, day: state.clock.day + 10 },
      { crew: 2, machines: 2, trucks: 1 },
    );
    const resumed = result.state.workOrders.find(
      (order) => order.id === 'WO-STALE',
    );
    expect(resumed?.status).toBe('active');
    expect(resumed?.machineId).not.toBeNull();
    expect(
      (
        result.state.extendedSystems as
          | { resumeTelemetry?: { resumeCount: number } }
          | undefined
      )?.resumeTelemetry?.resumeCount,
    ).toBe(1);
  });

  test('a paused follower plant is held while the field still owes a plow pass', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const clock = clockAtTick(365 * 4 + 3);
    const plowedField = {
      ...field,
      plowRequiredNext: true,
      fieldHistory: [{ cropId: 'potato', yearIndex: 0, yieldPerAcre: 200 }],
    };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const pausedPlant = pauseWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id: 'WO-PLOW-HOLD',
            operation: 'plant',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: 0,
            effectData: {
              kind: 'plant_crop',
              cropId: 'corn',
              seedUnits: 10,
              seedUnit: 'seeds/ac',
              populationFactor: 1,
            },
          }),
          machine.machineId,
          'W-owner',
        ),
        0,
      ),
      'weather',
      'rain',
      clock.day,
      clock.yearIndex,
    );
    const seeded: FarmState = {
      ...state,
      clock,
      fields: [plowedField],
      workOrders: [pausedPlant],
    };
    const result = createSchedulerSystem({
      resources: { crew: 2, machines: 2, trucks: 1 },
    }).run(seeded, { completedClock: clock });
    const held = result.workOrders.find((order) => order.id === 'WO-PLOW-HOLD');
    expect(held?.status).toBe('paused_weather');
  });

  test('an overdue order inside the horizon gets a notice and a priority bump', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const seeded = {
      ...state,
      clock: clockOn(state.clock.yearIndex, 10, 'night'),
      workOrders: [
        queueWorkOrder(
          createWorkOrder({
            id: 'WO-DUE',
            operation: 'till',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: 0,
            dueDay: 5,
          }),
          'test',
        ),
      ],
    };
    const next = runTick(
      seeded,
      [
        createSchedulerSystem({
          resources: { crew: 2, machines: 2, trucks: 1 },
        }),
      ],
      undefined,
      undefined,
      { allowPartialSystems: true },
    );
    const due = next.workOrders.find((order) => order.id === 'WO-DUE');
    expect(due?.status).not.toBe('cancelled');
    expect(due?.priority).toBe(1);
    expect(next.notices.some((notice) => notice.code === 'OVERDUE_ORDER')).toBe(
      true,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advancePhase).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createSchedulerSystem).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(queueWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
