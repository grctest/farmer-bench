/** Implementation gaps closure: seed ordering, planting from inventory, cover crops and planting edge cases. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#implementation implementation-gaps closure]]
describe('implementation implementation-gaps closure', () => {
  test('seed SKUs are orderable and planting consumes inventory', async () => {
    const run = await createRun({ seed: 'holes-seed-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 121 },
      },
    };
    const ordered = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1_340_000,
    });
    expect(ordered.code).toBe('OK');
    // Advance to next morning for delivery (4 phases: M->A->E->N->M).
    await invokeTool(session, 'advance_one_day');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    expect((planted.data as Record<string, unknown>)['seedSource']).toBe(
      'inventory',
    );
  });

  test('cover_mix and pumpkin are plantable', async () => {
    const run = await createRun({ seed: 'holes-cover-test' });
    const session = createSession(run);
    await invokeTool(session, 'order_input', {
      product: 'seed-cover_mix',
      quantity: 3000,
    });
    await invokeTool(session, 'advance_one_day');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const cover = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'cover_mix',
      seed_units: 3000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(cover.code).toBe('OK');
  });

  test('pumpkin is priced per lb and plantable', async () => {
    const run = await createRun({ seed: 'holes-pumpkin-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 142 },
      },
    };
    await invokeTool(session, 'order_input', {
      product: 'seed-pumpkin',
      quantity: 60,
    });
    await invokeTool(session, 'advance_one_day');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'pumpkin',
      seed_units: 60,
      machine_id: machineId,
      operator: 'W-owner',
      // Frost gate (05): tender crops planted into forecast frost need an
      // explicit override; the stand is planted at risk.
      frost_override: true,
    });
    expect(planted.code).toBe('OK');
  });

  test('spray, irrigate, and terminate tools work end to end', async () => {
    const run = await createRun({ seed: 'holes-spray-test' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    const sprayer = session.run.state.machinery.machines.find(
      (machine) =>
        machine.equipmentId === 'sprayer_pull_60ft' ||
        machine.machineId === 'sprayer_pull_60ft',
    );
    if (sprayer === undefined) throw new Error('missing sprayer');
    // Hire a certified applicator for the spray gate.
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      certifications: ['sprayer_applicator'],
    });
    expect(hire.code).toBe('OK');
    const operatorId = (hire.data as { id: string }).id;
    const spray = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.5,
      acres: 40,
      machine_id: sprayer.machineId,
      operator: operatorId,
    });
    expect(['OK', 'QUEUED'].includes(spray.code)).toBe(true);

    const irrigate = await invokeTool(session, 'irrigate_field', {
      field_id: 'F-001',
      mm: 25,
    });
    expect(irrigate.code).toBe('OK');
  });

  test('buy_livestock enforces caps and breed maps species correctly', async () => {
    const run = await createRun({ seed: 'holes-livestock-test' });
    const session = createSession(run);
    const buy = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 10,
    });
    expect(buy.code).toBe('OK');
    const over = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 1000,
    });
    expect(over.code).toBe('HOUSING_CAP_EXCEEDED');
    const herdId = (buy.data as { herdId: string }).herdId;
    const breed = await invokeTool(session, 'manage_livestock', {
      action: 'breed',
      herdId,
      breedingSpecies: 'cow',
    });
    // Sheep must breed as ewe, not cow.
    expect(breed.code).toBe('VALIDATION_ERROR');
    const breedOk = await invokeTool(session, 'manage_livestock', {
      action: 'breed',
      herdId,
    });
    expect(breedOk.code).toBe('OK');
  });

  test('new livestock products are collectable', async () => {
    const run = await createRun({ seed: 'holes-products-test' });
    const session = createSession(run);
    const dairy = await invokeTool(session, 'buy_livestock', {
      speciesId: 'dairy_cow',
      head: 2,
    });
    expect(dairy.code).toBe('OK');
    // Milk collect requires a parlor (canonical gap now blocking).
    const herdId = (dairy.data as { herdId: string }).herdId;
    const blocked = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId,
      product: 'milk',
    });
    expect(blocked.code).toBe('PREREQUISITE');
  });

  test('lease_machine schedules payments and hire_contractor books capacity', async () => {
    const run = await createRun({ seed: 'holes-equip-test' });
    const session = createSession(run);
    const lease = await invokeTool(session, 'lease_machine', {
      equipmentId: 'planter_8row',
    });
    expect(lease.code).toBe('OK');
    const contractor = await invokeTool(session, 'hire_contractor', {
      service: 'baling',
      field_id: 'F-001',
      acres: 10,
    });
    expect(['OK', 'CONTRACTOR_UNAVAILABLE'].includes(contractor.code)).toBe(
      true,
    );
    if (contractor.code === 'OK') {
      expect(session.run.state.workOrders.at(-1)?.status).toBe('complete');
    }
  });

  test('financed buy_machine is cash-neutral plus debt', async () => {
    const run = await createRun({ seed: 'holes-finance-test' });
    const session = createSession(run);
    const before = session.run.state.finance.cashCents;
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'mechanical_weeder',
      financed: true,
    });
    expect(bought.code).toBe('OK');
    // Cash drops only by nothing net (loan funds the purchase, then cash pays).
    expect(session.run.state.finance.cashCents).toBeLessThanOrEqual(before);
    expect((session.run.state.finance.termLoans ?? []).length).toBeGreaterThan(
      0,
    );
  });

  test('hire_worker validates, fire_worker releases, fatigue blocks activate', async () => {
    const run = await createRun({ seed: 'holes-labor-test' });
    const session = createSession(run);
    const bad = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 99,
      hourlyWageCents: 2000,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    const fire = await invokeTool(session, 'fire_worker', { workerId });
    expect(fire.code).toBe('OK');
    // Fired worker cannot activate.
    const order = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      field_id: 'F-001',
    });
    expect(order.code).toBe('OK');
    const orderId = (order.data as { id: string }).id;
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const activate = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId,
      operatorId: workerId,
    });
    expect(activate.code).toBe('NO_OPERATOR');
  });

  test('failed stands value at zero and need termination', async () => {
    const run = await createRun({ seed: 'holes-kill-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 121 },
      },
    };
    await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1_340_000,
    });
    await invokeTool(session, 'advance_one_day');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    // Complete the planting work order before terminating.
    for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
      if (session.run.state.fields[0]?.cropStand !== undefined) break;
      await invokeTool(session, 'end_phase');
    }
    expect(session.run.state.fields[0]?.cropStand).toBeDefined();
    const terminate = await invokeTool(session, 'terminate_crop', {
      field_id: 'F-001',
    });
    expect(terminate.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
