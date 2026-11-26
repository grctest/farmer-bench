/** Field tool happy/queued/error matrix. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const DAY_60 = 60;

/** State at. */
function stateAt(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

/** With inventory. */
function withInventory(
  state: FarmState,
  input: {
    readonly id: string;
    readonly productId: string;
    readonly quantity: number;
    readonly unit: string;
  },
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { ...input, valueCents: input.quantity * 100 },
    ],
  };
}

/** Tool invoke. */
function toolInvoke(
  name: string,
  state: FarmState,
  args: unknown,
  run: Awaited<ReturnType<typeof createRun>>,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`${name} is not registered`);
  return tool.invoke(state, args, { catalog: run.catalog, seed: run.seed });
}

// @lat: [[unit-runner#Runner unit tests#field tool happy/queued/error matrix]]
describe('field tool happy/queued/error matrix', () => {
  test('tillage proposes, activates, queues behind capacity, and rejects bad ids', async () => {
    const run = await createRun({ seed: 'field-matrix-till' });
    expect(
      toolInvoke(
        'start_work_order',
        run.state,
        {
          fieldId: 'F-404',
          operation: 'till',
        },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_FIELD' });

    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        labour: {
          wagesPayableCents: 0,
          workers: [
            {
              id: 'W-002',
              role: 'tractor_operator',
              skill: 1,
              hourlyWageCents: 2_500,
              shiftHours: 8,
              fatigue: 0,
              payAccruedCents: 0,
              employed: true,
            },
          ],
        },
      },
    };
    const first = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const second = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');

    const machines = session.run.state.machinery.machines;
    const firstMachine = machines[0];
    const secondMachine = machines[1];
    if (firstMachine === undefined || secondMachine === undefined) {
      throw new Error('missing starting machines');
    }
    const active = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: firstMachine.machineId,
      operatorId: 'W-owner',
    });
    const queued = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: secondMachine.machineId,
      operatorId: 'W-002',
    });
    expect(active.code).toBe('OK');
    expect(queued.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[1]).toMatchObject({
      status: 'active',
      machineId: secondMachine.machineId,
      operatorId: 'W-002',
      pausedReason: null,
    });

    const progressed = await invokeTool(session, 'end_phase');
    expect(progressed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.progressPct).toBeGreaterThan(0);
  });

  test('planting covers success and catalog/occupancy errors', async () => {
    const run = await createRun({ seed: 'field-matrix-plant' });
    const base = withInventory(stateAt(run.state, DAY_60), {
      id: 'L-SEED-CORN',
      productId: 'seed-corn',
      quantity: 2_680_000,
      unit: 'seeds',
    });
    expect(
      toolInvoke(
        'plant_field',
        base,
        {
          field_id: 'F-404',
          crop: 'corn',
          seed_units: 1_340_000,
        },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_FIELD' });
    expect(
      toolInvoke(
        'plant_field',
        base,
        {
          field_id: 'F-001',
          crop: 'nonesuch',
          seed_units: 1_340_000,
        },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_CROP' });

    const session = createSession({ ...run, state: base });
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const happy = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(happy.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    const occupied = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
    });
    expect(occupied.code).toBe('FIELD_CROP_WORK_PENDING');
  });

  test('spraying covers success, unknown product, missing rate and inventory shortfall', async () => {
    const run = await createRun({ seed: 'field-matrix-spray' });
    const base = withInventory(stateAt(run.state, DAY_60), {
      id: 'L-SPRAY',
      productId: 'fungicide-generic',
      quantity: 100,
      unit: 'L',
    });
    expect(
      toolInvoke(
        'spray_field',
        base,
        {
          field_id: 'F-001',
          product_id: 'not-a-product',
          rate_l_ac: 0.5,
        },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_ID' });
    expect(
      toolInvoke(
        'spray_field',
        base,
        {
          field_id: 'F-001',
          product_id: 'fungicide-generic',
        },
        run,
      ),
    ).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(
      toolInvoke(
        'spray_field',
        base,
        {
          field_id: 'F-001',
          product_id: 'fungicide-generic',
          rate_l_ac: 100,
        },
        run,
      ),
    ).toMatchObject({
      code: 'QUEUED',
      data: { reason: 'INSUFFICIENT_INVENTORY' },
    });

    const session = createSession({ ...run, state: base });
    const happy = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'fungicide-generic',
      rate_l_ac: 0.5,
    });
    expect(happy.code).toBe('OK');
    expect(happy.data).toMatchObject({ operation: 'spray' });
  });

  test('fertilizing covers success, unknown product and inventory shortfall', async () => {
    const run = await createRun({ seed: 'field-matrix-fertilize' });
    const base = withInventory(stateAt(run.state, DAY_60), {
      id: 'L-N',
      productId: 'fertilizer-n',
      quantity: 1_000,
      unit: 'lb',
    });
    expect(
      toolInvoke(
        'fertilise_field',
        base,
        {
          field_id: 'F-001',
          product_id: 'not-a-product',
          rate_lb_ac: 10,
        },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_ID' });
    expect(
      toolInvoke(
        'fertilise_field',
        base,
        {
          field_id: 'F-001',
          product_id: 'fertilizer-n',
          rate_lb_ac: 1_000,
        },
        run,
      ),
    ).toMatchObject({ code: 'INSUFFICIENT_INVENTORY' });

    const session = createSession({ ...run, state: base });
    const happy = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 10,
    });
    expect(happy.code).toBe('OK');
    expect(happy.data).toMatchObject({ operation: 'fertilize' });
  });

  test('harvest covers no crop, immature stand, trafficability and mature success', async () => {
    const run = await createRun({ seed: 'field-matrix-harvest' });
    expect(
      toolInvoke('harvest_field', run.state, { field_id: 'F-001' }, run),
    ).toMatchObject({ code: 'NO_CROP' });

    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const growing = stateAt(
      {
        ...run.state,
        fields: [{ ...field, cropStand: stand }],
      },
      DAY_60,
    );
    expect(
      toolInvoke('harvest_field', growing, { field_id: 'F-001' }, run),
    ).toMatchObject({ code: 'CROP_NOT_MATURE' });

    const mature = stateAt(
      {
        ...run.state,
        fields: [
          {
            ...field,
            cropStand: { ...stand, stage: 'mature' as const },
            trafficable: false,
          },
        ],
      },
      DAY_60,
    );
    expect(
      toolInvoke('harvest_field', mature, { field_id: 'F-001' }, run),
    ).toMatchObject({ code: 'FIELD_NOT_TRAFFICABLE' });

    const session = createSession({
      ...run,
      state: stateAt(
        {
          ...run.state,
          fields: [
            { ...field, cropStand: { ...stand, stage: 'mature' as const } },
          ],
        },
        DAY_60,
      ),
    });
    const happy = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
    });
    expect(happy.code).toBe('OK');
    expect(happy.data).toMatchObject({ operation: 'harvest' });
  });

  test('hauling covers slot requirement, unknown lot and successful booking', async () => {
    const run = await createRun({ seed: 'field-matrix-haul' });
    const base = withInventory(stateAt(run.state, DAY_60), {
      id: 'L-HAUL',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
    });
    expect(
      toolInvoke('haul_load', base, { field_id: 'F-404' }, run),
    ).toMatchObject({ code: 'UNKNOWN_FIELD' });
    expect(
      toolInvoke(
        'haul_load',
        base,
        { field_id: 'F-001', lot_id: 'L-MISSING' },
        run,
      ),
    ).toMatchObject({ code: 'UNKNOWN_LOT' });
    expect(
      toolInvoke(
        'haul_load',
        base,
        { field_id: 'F-001', lot_id: 'L-HAUL' },
        run,
      ),
    ).toMatchObject({ code: 'SLOT_REQUIRED' });

    const session = createSession({ ...run, state: base });
    const booked = await invokeTool(session, 'schedule_delivery', {
      dest: 'elevator',
      bushels: 100,
      deliveryDay: DAY_60,
    });
    expect(booked.code).toBe('OK');
    const hauled = await invokeTool(session, 'haul_load', {
      field_id: 'F-001',
      lot_id: 'L-HAUL',
      bushels: 100,
      dest: 'elevator',
    });
    expect(hauled.code).toBe('OK');
    expect(hauled.data).toMatchObject({ dest: 'elevator', truckLoads: 1 });
  });

  test('cancellation and reorder validate ids and arguments', async () => {
    const run = await createRun({ seed: 'field-matrix-cancel-reorder' });
    const session = createSession(run);
    expect(
      (await invokeTool(session, 'cancel_work_order', { id: 'WO-404' })).code,
    ).toBe('UNKNOWN_WORK_ORDER');
    expect(
      (
        await invokeTool(session, 'reorder_work_order', {
          id: 'WO-404',
          priority: 1,
        })
      ).code,
    ).toBe('UNKNOWN_WORK_ORDER');

    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    expect(
      (
        await invokeTool(session, 'reorder_work_order', {
          id: 'WO-001',
          priority: 1.5,
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
    const reordered = await invokeTool(session, 'reorder_work_order', {
      id: 'WO-001',
      priority: 5,
    });
    expect(reordered.code).toBe('OK');
    expect(reordered.data).toMatchObject({ priority: 5 });
    const cancelled = await invokeTool(session, 'cancel_work_order', {
      id: 'WO-001',
      reason: 'weather',
    });
    expect(cancelled.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('cancelled');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
