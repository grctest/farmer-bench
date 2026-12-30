/** Scripted capacity gate: scheduled work respects machine and labour capacity. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import {
  crewHoursAfterReserves,
  parlorHoursForState,
  phaseCapacity,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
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
  queueWorkOrder,
  reserveWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#scripted capacity gate]]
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
    let current: FarmState = { ...state, workOrders: [active] };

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

    const secondField = {
      ...field,
      id: 'F-002',
      gridRef: buildGridRefForField({
        fieldId: 'F-002',
        widthM: field.widthM,
        lengthM: field.lengthM,
      }),
    };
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

  test('weather-paused work retains its machine while other work advances', () => {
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
          trafficOverride: true,
        }),
        secondMachine.machineId,
        'W-owner',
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
    expect(result.progressed.map(({ order }) => order.id)).toEqual(['WO-DRY']);
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-DRY')
        ?.progressPct ?? 0,
    ).toBeGreaterThan(0);
  });

  test('a pausing active order releases its slot and operator to the next order', () => {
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
    const wetField = { ...field, trafficable: false };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const makeActive = (
      id: string,
      machineId: string,
      priority: number,
      trafficOverride = false,
    ) =>
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id,
            operation: 'till',
            fieldId: wetField.id,
            acres: field.acres,
            plan,
            priority,
            createdTick: 0,
            ...(trafficOverride ? { trafficOverride: true } : {}),
          }),
          machineId,
          'W-owner',
        ),
        0,
      );
    const hand = {
      id: 'W-HAND',
      role: 'operator',
      skill: 0.8,
      hourlyWageCents: 1800,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const result = runScheduler(
      {
        ...state,
        fields: [wetField],
        labour: {
          workers: [...(state.labour?.workers ?? []), hand],
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        },
        workOrders: [
          makeActive('WO-WET', firstMachine.machineId, 10),
          makeActive('WO-DRY', secondMachine.machineId, 0, true),
        ],
      },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((order) => order.id === 'WO-WET'),
    ).toMatchObject({ status: 'paused_weather' });
    expect(result.progressed.map(({ order }) => order.id)).toEqual(['WO-DRY']);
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

describe('parlor crew hours', () => {
  function parlor(): MachineState {
    return {
      machineId: 'M-PARLOR-CAP',
      equipmentId: 'milking_parlor',
      condition: 100,
      engineHours: 0,
      lastServiceEngineHours: 0,
      resaleValueCents: 9_000_000,
      fullConditionValueCents: 9_000_000,
      purchaseCostCents: 9_000_000,
      parlorStalls: 6,
    };
  }

  function dairyHerd(): HerdState {
    return {
      id: 'H-CAP',
      speciesId: 'dairy_cow',
      head: 18,
      valueCents: 2_000_000,
      feedReserveKg: 1_000,
      feedReserveValueCents: 30_000,
      waterReserveL: 1_000,
      healthPct: 100,
      productUnits: 0,
      manureKg: 0,
      lactationDay: 150,
      scc: 100,
      mastitis: 0,
      milkingsPerDay: 2,
      housing: 'confined',
    };
  }

  test('the daily parlor requirement is apportioned by phase window', () => {
    const base = buildStartingState(catalog);
    const withParlor: FarmState = {
      ...base,
      machinery: { machines: [...base.machinery.machines, parlor()] },
      livestock: [...base.livestock, dairyHerd()],
    };
    const daily = parlorHoursForState(withParlor);
    expect(daily).toBeGreaterThan(0);
    const resources = { crew: 2, machines: 2, trucks: 0 };
    let charged = 0;
    for (const phase of ['morning', 'afternoon', 'evening', 'night'] as const) {
      const capacity = phaseCapacity({ ...base.clock, phase }, resources);
      const plain = crewHoursAfterReserves(base, capacity, 0);
      const reserved = crewHoursAfterReserves(withParlor, capacity, 0);
      const charge = plain - reserved;
      expect(charge).toBeCloseTo((daily * capacity.windowHours) / 24, 2);
      expect(charge).toBeLessThan(daily);
      charged += charge;
    }
    expect(charged).toBeCloseTo(daily, 2);
  });
});

// @lat: [[unit-engine#Engine unit tests#scheduler activation and status gates]]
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
        workerSeams: [
          ...(state.workerSeams ?? []),
          { workerId: worker.id, specialty: 'spray_hand' },
        ],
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
        workerSeams: [
          ...(state.workerSeams ?? []),
          { workerId: worker.id, specialty: 'spray_hand' },
        ],
        extendedSystems: {
          ...state.extendedSystems,
          labourCompliance: {
            filings: state.extendedSystems?.labourCompliance?.filings ?? [],
            ppe: [
              ...(state.extendedSystems?.labourCompliance?.ppe ?? []),
              { ppeId: 'applicator_respirator', quantity: 1 },
            ],
          },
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

  test('planting activation enforces the SKU-licence block', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const plant = (id: string) =>
      createWorkOrder({
        id,
        operation: 'plant',
        fieldId: field.id,
        acres: 10,
        plan: planOperation(
          { acres: 10, widthM: 100, lengthM: 100 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        createdTick: 0,
      });
    const args = (id: string, extra: Record<string, unknown> = {}) => ({
      id,
      machineId: machine.machineId,
      operatorId: 'W-owner',
      ...extra,
    });
    // Flag form (chunk 25 contract side): saved trait seed refuses like
    // the specialty settlement, mirroring the NOT_CERTIFIED refusal shape.
    for (const flag of ['usedSavedTraitSeed', 'savedTraitSeed'] as const) {
      const blocked = activateOperationWorkOrder(
        { ...state, workOrders: [plant(`WO-SAVED-${flag}`)] },
        args(`WO-SAVED-${flag}`, { [flag]: true }),
        { crew: 2, machines: 2, trucks: 1 },
      );
      expect(blocked.code).toBe('PLANTING_BLOCKED');
      expect(blocked.data).toMatchObject({
        id: `WO-SAVED-${flag}`,
        reason: 'saving patented trait seed is a licence breach',
      });
    }
    // Untouched planting still activates.
    const clean = activateOperationWorkOrder(
      { ...state, workOrders: [plant('WO-PLANT-OK')] },
      args('WO-PLANT-OK'),
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(clean.code).toBe('OK');
    // Named-lot form: a lot whose trait licence lapsed refuses with the
    // same LICENSE_REQUIRED code as planting creation.
    const lapsedLot = {
      id: 'SEED-LAPSED',
      productId: 'seed-corn',
      quantity: 100,
      unit: 'seeds/ac',
      valueCents: 5000,
      seedLot: { lotKey: 'LAPSED-1', traitLicensed: false as const },
    };
    const lapsedOrder = {
      ...plant('WO-PLANT-LAPSED'),
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        seedLotId: 'SEED-LAPSED',
      },
    };
    const lapsed = activateOperationWorkOrder(
      {
        ...state,
        inventory: [...state.inventory, lapsedLot],
        workOrders: [lapsedOrder],
      },
      args('WO-PLANT-LAPSED'),
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(lapsed.code).toBe('LICENSE_REQUIRED');
    expect(lapsed.data).toMatchObject({ seedLotId: 'SEED-LAPSED' });
    // A licensed lot activates.
    const licensedLot = {
      ...lapsedLot,
      id: 'SEED-LICENSED',
      seedLot: { lotKey: 'OK-1', traitLicensed: true as const },
    };
    const licensedOrder = {
      ...lapsedOrder,
      id: 'WO-PLANT-LICENSED',
      effectData: { ...lapsedOrder.effectData, seedLotId: 'SEED-LICENSED' },
    };
    const licensed = activateOperationWorkOrder(
      {
        ...state,
        inventory: [...state.inventory, licensedLot],
        workOrders: [licensedOrder],
      },
      args('WO-PLANT-LICENSED'),
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(licensed.code).toBe('OK');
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
            0,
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
        predictedClearTick: 0,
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

function forcedTillOrder(
  state: FarmState,
  id: string,
  fieldId: string,
  machineId: string,
  effectData?: WorkOrderEffectData,
): WorkOrderState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) throw new Error('missing field for forced order');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'till',
        fieldId,
        acres: field.acres,
        plan: { ...plan, areaRateAcH: 0.01 },
        createdTick: 0,
        machineId,
        operatorId: 'W-owner',
        ...(effectData === undefined ? {} : { effectData }),
      }),
      machineId,
      'W-owner',
    ),
    0,
  );
}

function workOrderCostDebits(
  state: FarmState,
  orderId: string,
): { fuel: number; repairs: number } {
  const posting = state.ledger.postings.find(
    (candidate) => candidate.memo === `${orderId} costs`,
  );
  if (posting === undefined) throw new Error(`missing cost posting ${orderId}`);
  const sum = (accountId: string) =>
    posting.entries
      .filter(
        (entry) => entry.accountId === accountId && entry.direction === 'debit',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
  return { fuel: sum('fuel'), repairs: sum('repairs') };
}

describe('trafficability override', () => {
  test('an override forces work on an untrafficable field with higher posted fuel and wear than a trafficable baseline', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const wetField = { ...field, trafficable: false };
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });
    const forced = scheduler.run(
      {
        ...state,
        fields: [wetField],
        workOrders: [
          forcedTillOrder(state, 'WO-FORCED', wetField.id, machine.machineId, {
            kind: 'terminate_crop',
            trafficOverride: true,
          }),
        ],
      },
      { completedClock: state.clock },
    );
    const baseline = scheduler.run(
      {
        ...state,
        workOrders: [
          forcedTillOrder(state, 'WO-BASE', field.id, machine.machineId, {
            kind: 'terminate_crop',
          }),
        ],
      },
      { completedClock: state.clock },
    );

    expect(forced.workOrders[0]?.status).toBe('active');
    expect(forced.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
    expect(baseline.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
    const forcedCost = workOrderCostDebits(forced, 'WO-FORCED');
    const baselineCost = workOrderCostDebits(baseline, 'WO-BASE');
    expect(forcedCost.fuel).toBeGreaterThan(baselineCost.fuel);
    expect(forcedCost.repairs).toBeGreaterThan(baselineCost.repairs);
  });

  test('without an override an untrafficable field still pauses active work and holds queued work', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const wetField = { ...field, trafficable: false };
    const active = forcedTillOrder(
      state,
      'WO-PAUSE',
      wetField.id,
      machine.machineId,
    );
    const queued = queueWorkOrder(
      forcedTillOrder(state, 'WO-HOLD', wetField.id, machine.machineId),
      'test',
    );
    const result = runScheduler(
      { ...state, fields: [wetField], workOrders: [active, queued] },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((order) => order.id === 'WO-PAUSE'),
    ).toMatchObject({
      status: 'paused_weather',
      pausedReason: 'field not trafficable',
    });
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-HOLD')?.status,
    ).toBe('queued');
    expect(result.progressed).toHaveLength(0);
  });

  test('a queued override order dispatches and progresses on an untrafficable field', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const wetField = { ...field, trafficable: false };
    const queued = queueWorkOrder(
      forcedTillOrder(
        state,
        'WO-QUEUE-OVERRIDE',
        wetField.id,
        machine.machineId,
        {
          kind: 'terminate_crop',
          trafficOverride: true,
        },
      ),
      'test',
    );
    const resources = { crew: 2, machines: 2, trucks: 0 };
    const dispatched = runScheduler(
      { ...state, fields: [wetField], workOrders: [queued] },
      2,
      state.clock,
      resources,
    );
    expect(dispatched.state.workOrders[0]?.status).toBe('active');
    const progressed = runScheduler(
      dispatched.state,
      2,
      state.clock,
      resources,
    );
    expect(progressed.state.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
  });

  test('a weather-paused override order resumes and progresses on an untrafficable field', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const wetField = { ...field, trafficable: false };
    const paused = pauseWorkOrder(
      forcedTillOrder(
        state,
        'WO-RESUME-OVERRIDE',
        wetField.id,
        machine.machineId,
        {
          kind: 'terminate_crop',
          trafficOverride: true,
        },
      ),
      'weather',
      'field not trafficable',
      state.clock.day,
      state.clock.yearIndex,
    );
    const result = runScheduler(
      { ...state, fields: [wetField], workOrders: [paused] },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('active');
    expect(result.state.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
  });
});

describe('outdoor work-window gate', () => {
  test('a traffic override does not bypass smoke or lightning gates on resume', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const wetField = { ...field, trafficable: false };
    const lightning: FarmState = {
      ...state,
      fields: [wetField],
      extendedSystems: {
        ...state.extendedSystems,
        workWindow: {
          today: {
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            smokeIndex: 0,
            lightningWindow: true,
            restartDelayHours: 2,
          },
        },
      },
    };
    const paused = pauseWorkOrder(
      forcedTillOrder(state, 'WO-LIGHTNING', wetField.id, machine.machineId, {
        kind: 'terminate_crop',
        trafficOverride: true,
      }),
      'weather',
      'rest',
      state.clock.day,
      state.clock.yearIndex,
    );
    const result = runScheduler(
      { ...lightning, workOrders: [paused] },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 0 },
    );
    expect(result.state.workOrders[0]?.status).toBe('paused_weather');
  });

  test('resume holds through resumeAfterTick and clears it only when the window reopens', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const base = forcedTillOrder(
      state,
      'WO-RESTART',
      field.id,
      machine.machineId,
    );
    const paused = pauseWorkOrder(
      base,
      'weather',
      'rest',
      state.clock.day,
      state.clock.yearIndex,
    );
    const held = { ...paused, resumeAfterTick: 5 } as WorkOrderState;
    const resources = { crew: 2, machines: 2, trucks: 0 };
    const heldResult = runScheduler(
      { ...state, workOrders: [held] },
      2,
      { ...state.clock, ticks: 0 },
      resources,
    );
    expect(heldResult.state.workOrders[0]?.status).toBe('paused_weather');
    expect(
      (
        heldResult.state.workOrders[0] as WorkOrderState & {
          resumeAfterTick?: number;
        }
      ).resumeAfterTick,
    ).toBe(5);

    const resumed = runScheduler(
      heldResult.state,
      2,
      { ...state.clock, ticks: 5 },
      resources,
    );
    expect(resumed.state.workOrders[0]?.status).toBe('active');
    expect(
      (
        resumed.state.workOrders[0] as WorkOrderState & {
          resumeAfterTick?: number;
        }
      ).resumeAfterTick,
    ).toBeUndefined();
  });

  test('an active order pauses when the work window closes', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const active = forcedTillOrder(
      state,
      'WO-CLOSED-ACTIVE',
      field.id,
      machine.machineId,
    );
    const closed: FarmState = {
      ...state,
      workOrders: [active],
      extendedSystems: {
        ...state.extendedSystems,
        workWindow: {
          today: {
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            smokeIndex: 80,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const result = runScheduler(closed, 2, state.clock, {
      crew: 2,
      machines: 2,
      trucks: 0,
    });
    expect(result.state.workOrders[0]?.status).toBe('paused_weather');
    expect(result.state.workOrders[0]?.progressPct ?? 0).toBe(0);
  });

  test('a queued order does not auto-dispatch while the window is closed', () => {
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
    const queued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-CLOSED-QUEUED',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: { ...plan, areaRateAcH: 0.01 },
        createdTick: 0,
        machineId: machine.machineId,
        operatorId: 'W-owner',
      }),
      'phase_capacity',
    );
    const closed: FarmState = {
      ...state,
      workOrders: [queued],
      extendedSystems: {
        ...state.extendedSystems,
        workWindow: {
          today: {
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            smokeIndex: 80,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const result = runScheduler(closed, 2, state.clock, {
      crew: 2,
      machines: 2,
      trucks: 0,
    });
    expect(result.state.workOrders[0]?.status).toBe('queued');
    expect(result.state.workOrders[0]?.progressPct ?? 0).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateOperationWorkOrder).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advancePhase).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(operatorQualifiedForOperation).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(phaseCapacity).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(postWorkOrderCosts).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
expectTypeOf(schedulerToolEntries).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
