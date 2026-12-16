/** Wave B regressions: state-derived capacity, honest work orders, specialist harvest. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#wave-b-capacity-workorders]]
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

async function newSession(seed: string) {
  return createSession(await createRun({ seed }));
}

describe('Wave B: capacity derives from state', () => {
  test('get_action_capacity matches the fleet and crew the scheduler can bind', async () => {
    const session = await newSession('wave-b-capacity');
    const base = session.run.state;
    const extra: MachineState = {
      ...(base.machinery.machines[0] as MachineState),
      machineId: 'M-WAVE-B-EXTRA',
      equipmentId: 'utility_tractor_75',
    };
    session.run = {
      ...session.run,
      state: {
        ...base,
        machinery: { machines: [...base.machinery.machines, extra] },
      },
    };

    const capacity = await invokeTool(session, 'get_action_capacity', {});
    expect(capacity.code).toBe('OK');
    const data = dataOf(capacity);
    expect(data['machines']).toBe(base.machinery.machines.length + 1);
    expect(data['boundMachines']).toBe(0);
    expect(data['schedulableMachines']).toBe(
      base.machinery.machines.length + 1,
    );
    expect(data['crew']).toBe(1);

    const withHand = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...withHand,
        labour: {
          workers: [
            ...(withHand.labour?.workers ?? []),
            {
              id: 'W-WAVE-B-HIRE',
              role: 'operator',
              skill: 1,
              hourlyWageCents: 2000,
              shiftHours: 8,
              fatigue: 0,
              payAccruedCents: 0,
              employed: true,
            },
            {
              id: 'W-WAVE-B-HIRE-2',
              role: 'operator',
              skill: 1,
              hourlyWageCents: 2000,
              shiftHours: 8,
              fatigue: 0,
              payAccruedCents: 0,
              employed: true,
            },
          ],
          wagesPayableCents: withHand.labour?.wagesPayableCents ?? 0,
        },
      },
    };
    const after = await invokeTool(
      session,
      'get_action_capacity',
      {},
      'after-extra-hand',
    );
    expect(dataOf(after)['crew']).toBe(3);
    expect(dataOf(after)['crew']).toBeGreaterThan(data['crew'] as number);
    expect(dataOf(after)['schedulableCrew']).toBeGreaterThanOrEqual(2);
  });

  test('the scheduler binds two orders when two machines and two operators exist', async () => {
    const plan = planOperation(
      { acres: 10, widthM: 30, lengthM: 150 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const base = (await createRun({ seed: 'wave-b-two-machines' })).state;
    const tractor = base.machinery.machines.find(
      (machine) => machine.machineId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const firstMachine: MachineState = {
      ...tractor,
      attachmentId: 'chisel_plow_12ft',
      configure: { ...tractor.configure, attachmentId: 'chisel_plow_12ft' },
    };
    const secondMachine: MachineState = {
      ...firstMachine,
      machineId: 'M-WAVE-B-2',
    };
    const makeOrder = (
      id: string,
      fieldId: string,
      machineId: string,
      operatorId: string,
    ) => ({
      ...createWorkOrder({
        id,
        operation: 'till' as const,
        fieldId,
        acres: 10,
        plan,
        createdTick: base.clock.ticks,
      }),
      status: 'active' as const,
      machineId,
      operatorId,
    });
    const state: FarmState = {
      ...base,
      machinery: { machines: [firstMachine, secondMachine] },
      labour: {
        workers: [
          {
            id: 'W-WAVE-B-2',
            role: 'operator',
            employed: true,
            skill: 1,
            shiftHours: 8,
            fatigue: 0,
            hourlyWageCents: 2000,
            payAccruedCents: 0,
            certifications: [],
          },
        ],
        wagesPayableCents: 0,
      },
      workerSeams: [
        ...(base.workerSeams ?? []),
        { workerId: 'W-WAVE-B-2', specialty: 'machine_operator' },
      ],
      workOrders: [
        makeOrder(
          'WO-W1',
          base.fields[0]?.id ?? 'F-001',
          firstMachine.machineId,
          'W-owner',
        ),
        makeOrder(
          'WO-W2',
          base.fields[0]?.id ?? 'F-001',
          secondMachine.machineId,
          'W-WAVE-B-2',
        ),
      ],
    };
    const result = runScheduler(
      state,
      1,
      state.clock,
      DEFAULT_CAPACITY_RESOURCES,
    );
    expect(result.progressed).toHaveLength(2);
    expect(
      result.state.workOrders.filter((order) => order.status === 'queued'),
    ).toHaveLength(0);
  });
});

describe('Wave B: repaired-machine recovery', () => {
  test('a machine-breakdown operator pause resumes once the machine is serviced', async () => {
    const plan = planOperation(
      { acres: 10, widthM: 30, lengthM: 150 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const base = (await createRun({ seed: 'wave-b-repair-resume' })).state;
    const machine = base.machinery.machines[0] as MachineState;
    const paused = {
      ...createWorkOrder({
        id: 'WO-REPAIR',
        operation: 'till' as const,
        fieldId: base.fields[0]?.id ?? 'F-001',
        acres: 10,
        plan,
        createdTick: base.clock.ticks,
      }),
      status: 'paused_operator' as const,
      machineId: machine.machineId,
      operatorId: 'W-owner',
      pausedReason: 'machine breakdown',
      pausedDay: base.clock.day,
      pausedYearIndex: base.clock.yearIndex,
    };
    const state: FarmState = {
      ...base,
      workOrders: [paused],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      DEFAULT_CAPACITY_RESOURCES,
    );
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-REPAIR')?.status,
    ).not.toBe('paused_operator');
  });
});

describe('Wave B: work-order honesty', () => {
  test('planting never consumes seed while leaving a proposed order', async () => {
    const session = await newSession('wave-b-plant-honesty');
    const seeded = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...seeded,
        inventory: [
          ...seeded.inventory,
          {
            id: 'L-SEED-CORN-EARLY',
            productId: 'seed-corn_early',
            quantity: 100_000,
            unit: 'seeds',
            valueCents: 100_000,
          },
        ],
      },
    };
    const live = await invokeTool(session, 'plant_field', {
      field_id: session.run.state.fields[0]?.id,
      crop: 'corn_early',
      seed_units: 10,
      frostOverride: true,
    });
    expect(['OK', 'QUEUED']).toContain(live.code);
    const liveOrder = session.run.state.workOrders[0];
    expect(liveOrder?.status).not.toBe('proposed');
    expect(['active', 'queued']).toContain(liveOrder?.status ?? '');

    const blocked = await newSession('wave-b-plant-honesty-blocked');
    const base = blocked.run.state;
    blocked.run = {
      ...blocked.run,
      state: {
        ...base,
        machinery: {
          machines: base.machinery.machines.map((machine) => ({
            ...machine,
            outOfService: true,
          })),
        },
      },
    };
    const inventoryBefore = structuredClone(base.inventory);
    const rejected = await invokeTool(blocked, 'plant_field', {
      field_id: base.fields[0]?.id,
      crop: 'corn_early',
      seed_units: 10,
      frostOverride: true,
    });
    expect(['OK', 'QUEUED']).not.toContain(rejected.code);
    expect(blocked.run.state.inventory).toEqual(inventoryBefore);
  });
});

describe('Wave B: specialist harvest', () => {
  test('a specialist potato harvester can be bound and activated', async () => {
    const session = await newSession('wave-b-specialist-harvest');
    const base = session.run.state;
    const stand = {
      ...createCropStand({
        cropId: 'potato',
        baseTempC: 10,
        gddTarget: 1000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'cwt',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 1200,
          harvestCostCentsPerUnit: 120,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1000,
      cumulativeQuality: 0.8,
      dailyQuality: 0.8,
      biologicalYieldPerAcre: 160,
      soilNutrientUptakeKgHa: {
        nitrogenKgHa: 180,
        phosphorusKgHa: 40,
        potassiumKgHa: 60,
      },
    };
    const field = {
      ...(base.fields[0] as FarmState['fields'][number]),
      cropStand: stand,
      trafficable: true,
    };
    const tractor = base.machinery.machines.find(
      (machine) => machine.machineId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const harvester: MachineState = {
      machineId: 'M-WAVE-B-POTATO',
      equipmentId: 'potato_harvester_2row',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 500_000,
    };
    const attachmentId = harvester.equipmentId;
    if (attachmentId === undefined)
      throw new Error('missing harvester equipment');
    const powerUnit: MachineState = {
      ...tractor,
      attachmentId,
      configure: { ...tractor.configure, attachmentId },
    };
    session.run = {
      ...session.run,
      state: {
        ...base,
        fields: [field, ...base.fields.slice(1)],
        machinery: {
          machines: [
            ...base.machinery.machines.map((machine) =>
              machine.machineId === tractor.machineId ? powerUnit : machine,
            ),
            harvester,
          ],
        },
      },
    };

    const result = await invokeTool(session, 'harvest_field', {
      field_id: field.id,
      machine_id: powerUnit.machineId,
      operator: 'W-owner',
      frost_override: true,
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[0]?.effectData).toMatchObject({
      kind: 'harvest_crop',
      cropId: 'potato',
    });
  });
});
