/** Scripted capacity gate: scheduled work respects machine and labour capacity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { phaseCapacity } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  createSchedulerSystem,
  operatorQualifiedForOperation,
  postWorkOrderCosts,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();

describe('scripted capacity gate', () => {
  test('a tillage work order consumes capacity and posts balanced fuel costs', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );

    const proposed = createWorkOrder({
      id: 'WO-TILL-001',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-001',
    });
    const reserved = reserveWorkOrder(proposed, 'chisel_plow_12ft', 'W-001');
    const active = activateWorkOrder(reserved, 0);
    let current = { ...state, workOrders: [active] };

    const before = stateHash(current);
    let progressed = false;
    for (let day = 0; day < 5; day += 1) {
      const capacity = phaseCapacity(current.clock, {
        crew: 1,
        machines: 1,
        trucks: 0,
      });
      const result = runScheduler(current, capacity.fieldHours);
      current = {
        ...result.state,
        clock: advancePhase(result.state.clock),
      };
      if (current.workOrders[0]?.status === 'complete') {
        progressed = true;
        current = postWorkOrderCosts(
          current,
          current.workOrders[0],
          plan.timeHours * 12,
          plan.timeHours,
        );
        break;
      }
    }

    expect(progressed).toBe(true);
    expect(current.workOrders[0]?.status).toBe('complete');
    expect(current.workOrders[0]?.progressPct).toBe(100);
    assertLedgerBalanced(current.ledger);
    expect(stateHash(current)).not.toBe(before);
  });

  test('phase capacity queues lower-priority active work instead of double-booking', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const firstMachine = state.machinery.machines[0];
    const secondMachine = state.machinery.machines[1];
    if (
      field === undefined ||
      firstMachine === undefined ||
      secondMachine === undefined
    ) {
      throw new Error('starting farm is missing scheduler fixtures');
    }

    const secondField = { ...field, id: 'F-002' };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const highPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-HIGH',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 10,
          createdTick: 0,
        }),
        firstMachine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-LOW',
          operation: 'till',
          fieldId: secondField.id,
          acres: secondField.acres,
          plan,
          priority: 0,
          createdTick: 0,
        }),
        secondMachine.machineId,
        'W-002',
      ),
      0,
    );
    const seeded = {
      ...state,
      fields: [field, secondField],
      workOrders: [lowPriority, highPriority],
    };

    const result = runScheduler(seeded, 2, state.clock, {
      crew: 1,
      machines: 1,
      trucks: 0,
    });

    expect(result.progressed.map(({ order }) => order.id)).toEqual(['WO-HIGH']);
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-HIGH')
        ?.progressPct,
    ).toBeGreaterThan(0);
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-LOW'),
    ).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      pausedReason: 'phase_capacity',
    });
  });

  test('weather-paused work retains its machine slot before other work advances', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const firstMachine = state.machinery.machines[0];
    const secondMachine = state.machinery.machines[1];
    if (
      field === undefined ||
      firstMachine === undefined ||
      secondMachine === undefined
    ) {
      throw new Error('starting farm is missing scheduler fixtures');
    }

    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const highPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WET',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 10,
          createdTick: 0,
        }),
        firstMachine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-DRY',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 0,
          createdTick: 0,
        }),
        secondMachine.machineId,
        'W-002',
      ),
      0,
    );
    const wetField = { ...field, trafficable: false };

    const result = runScheduler(
      { ...state, fields: [wetField], workOrders: [lowPriority, highPriority] },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((order) => order.id === 'WO-WET'),
    ).toMatchObject({
      status: 'paused_weather',
      machineId: firstMachine.machineId,
      operatorId: null,
    });
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-DRY'),
    ).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      pausedReason: 'phase_capacity',
    });
    expect(result.progressed).toHaveLength(0);
  });

  test('active work pauses when its assigned machine is no longer available', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-SOLD-MACHINE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        'M-SOLD',
        'W-001',
      ),
      0,
    );

    const result = runScheduler(
      { ...state, workOrders: [active] },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.progressed).toHaveLength(0);
    expect(result.state.workOrders[0]).toMatchObject({
      status: 'paused_operator',
      pausedReason: 'assigned machine unavailable',
    });
  });

  test('worn machines progress more slowly without reducing operating hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing scheduler fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WORN-MACHINE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-001',
      ),
      0,
    );
    const resources = { crew: 1, machines: 1, trucks: 0 };
    const runAtCondition = (condition: number) =>
      runScheduler(
        {
          ...state,
          machinery: {
            machines: state.machinery.machines.map((candidate) =>
              candidate.machineId === machine.machineId
                ? { ...candidate, condition }
                : candidate,
            ),
          },
          workOrders: [active],
        },
        2,
        state.clock,
        resources,
      );

    const normal = runAtCondition(70);
    const worn = runAtCondition(40);

    expect(worn.progressed[0]?.order.progressPct).toBeLessThan(
      normal.progressed[0]?.order.progressPct ?? 0,
    );
    expect(worn.progressed[0]?.hours).toBe(2);
    expect(worn.progressed[0]?.order.lastProgressHours).toBe(2);
  });
});

describe('scheduler activation and status gates', () => {
  test('spray activation needs WPS handling on top of the applicator cert', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const spray = (id: string) =>
      createWorkOrder({
        id,
        operation: 'spray',
        fieldId: field.id,
        acres: 10,
        plan,
        createdTick: 0,
      });
    const worker = {
      id: 'W-S',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      certifications: ['sprayer_applicator'],
    };
    const withoutWps = activateOperationWorkOrder(
      {
        ...state,
        labour: { workers: [worker], wagesPayableCents: 0 },
        workOrders: [spray('WO-SPRAY-WPS')],
      },
      {
        id: 'WO-SPRAY-WPS',
        machineId: machine.machineId,
        operatorId: 'W-S',
      },
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(withoutWps.code).toBe('REGULATORY_BLOCK');
    const withWps = activateOperationWorkOrder(
      {
        ...state,
        labour: {
          workers: [
            {
              ...worker,
              certifications: ['sprayer_applicator', 'wps_handler'],
            },
          ],
          wagesPayableCents: 0,
        },
        workOrders: [spray('WO-SPRAY-OK')],
      },
      {
        id: 'WO-SPRAY-OK',
        machineId: machine.machineId,
        operatorId: 'W-S',
      },
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(withWps.code).toBe('OK');
  });

  test('an injured owner cannot be booked, dispatched, or resumed', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const injured = {
      ...state,
      workOrders: [
        createWorkOrder({
          id: 'WO-INJ',
          operation: 'till',
          fieldId: field.id,
          acres: 10,
          plan,
          createdTick: 0,
        }),
      ],
      extendedSystems: {
        ...state.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 1,
          disabilityEnrolled: false,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
        },
      },
    };
    const blocked = activateOperationWorkOrder(
      injured,
      {
        id: 'WO-INJ',
        machineId: machine.machineId,
        operatorId: 'W-owner',
      },
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(blocked.code).toBe('OPERATOR_EXHAUSTED');
    expect(blocked.data).toMatchObject({
      operatorId: 'W-owner',
      reason: 'owner_unavailable',
    });
    // Auto-dispatch and resume treat an injured owner as unqualified too.
    expect(operatorQualifiedForOperation(injured, 'W-owner', 'till')).toBe(
      false,
    );
    expect(operatorQualifiedForOperation(state, 'W-owner', 'till')).toBe(true);
    expect(operatorQualifiedForOperation(state, 'W-missing', 'till')).toBe(
      false,
    );
  });

  test('the capacity readout carries paused orders, telemetry, and live owner status', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const entry = schedulerToolEntries.find(
      (candidate) => candidate.tool.name === 'get_action_capacity',
    );
    if (entry === undefined) throw new Error('missing get_action_capacity');
    const tired = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          fatigue: 60,
          sleepDebt: 0,
          stress: 40,
          health: 100,
          consecutiveWorkDays: 0,
          workedHoursToday: 0,
        },
      },
      workOrders: [
        {
          ...pauseWorkOrder(
            activateWorkOrder(
              reserveWorkOrder(
                createWorkOrder({
                  id: 'WO-PAUSED',
                  operation: 'till',
                  fieldId: field.id,
                  acres: 10,
                  plan,
                  createdTick: 0,
                }),
                'M-x',
                'W-owner',
              ),
              0,
            ),
            'weather',
            'wet',
            3,
          ),
        },
      ],
    };
    const readout = entry.tool.invoke(tired, {}, undefined);
    expect(readout.code).toBe('OK');
    const data = readout.data as {
      pausedOrders: {
        id: string;
        status: string;
        pausedDay: number | null;
        predictedClearTick: number | null;
      }[];
      resumeTelemetry: {
        resumeCount: number;
        idleWhilePausedHours: number;
        priorityOverrides: number;
      };
      ownerStatus: { fatigue: number; stress: number; unavailable: boolean };
    };
    expect(data.pausedOrders).toEqual([
      {
        id: 'WO-PAUSED',
        status: 'paused_weather',
        pausedDay: 3,
        predictedClearTick: null,
      },
    ]);
    expect(data.resumeTelemetry).toEqual({
      resumeCount: 0,
      idleWhilePausedHours: 0,
      priorityOverrides: 0,
    });
    // Live values, not the hardcoded 0/0 the observation used to return.
    expect(data.ownerStatus.fatigue).toBe(60);
    expect(data.ownerStatus.stress).toBe(40);
    expect(data.ownerStatus.unavailable).toBe(false);
  });
});
