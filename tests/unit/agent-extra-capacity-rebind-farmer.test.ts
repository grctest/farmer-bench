/** Regression coverage for the capacity-rebind-farmer extra-readiness report. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun, type FarmRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[scheduler#Work scheduling#Capacity]]

const SEED = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed: SEED, catalog });

function freshSession(run: FarmRun = base): ToolSession {
  return createSession({ ...run, state: structuredClone(run.state) });
}

function dataOf(result: Awaited<ReturnType<typeof invokeTool>>) {
  return (result.data ?? {}) as Record<string, unknown>;
}

function orderDiff(session: ToolSession) {
  return session.run.state.workOrders.map((order) => ({
    id: order.id,
    status: order.status,
    progressPct: order.progressPct,
    machineId: order.machineId,
    operatorId: order.operatorId,
  }));
}

describe('capacity-rebind readiness surface', () => {
  test('observation and action capacity agree after a yard-only purchase', async () => {
    const session = freshSession();
    const before = dataOf(await invokeTool(session, 'get_action_capacity', {}));
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'skid_loader_bucket',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    const observation = dataOf(
      await invokeTool(session, 'get_observation', {}),
    );
    const observed = observation.capacity as Record<string, unknown>;
    expect(capacity.machines).toBe(before.machines);
    expect(observed.machineSlots).toBe(capacity.machines);
  });

  test('get_action_capacity publishes binding constraint, power units and lay-up window', async () => {
    const session = freshSession();
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    const binding = capacity.bindingConstraint as { kind?: string };
    expect(binding.kind).toBe('crew');
    expect(capacity.powerUnitSlots as number).toBeLessThanOrEqual(
      capacity.machines as number,
    );
    const qualified = capacity.qualifiedCrewByOperation as Record<
      string,
      number
    >;
    expect(qualified.till).toBeGreaterThanOrEqual(1);
    const layUp = capacity.layUpWindow as Record<string, unknown>;
    expect(layUp.freezing).toBe(false);
    expect(layUp.laidUpMachines).toBe(0);
    expect(typeof layUp.daysUntilFreeze).toBe('number');
    expect(layUp.freezeWindowStartDay as number).toBeGreaterThan(
      session.run.state.clock.day,
    );
  });

  test('hire_worker names the qualification gates before the hand can bind', async () => {
    const session = freshSession();
    const hired = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      index: 0,
    });
    expect(hired.code).toBe('OK');
    const readiness = dataOf(hired).operationReadiness as Record<
      string,
      unknown
    >;
    expect(readiness.machineOperationsReady).toBe(false);
    const gates = readiness.missingGates as Array<Record<string, unknown>>;
    expect(gates.length).toBeGreaterThan(0);
    expect(readiness.enablingTool).toBe('manage_workforce');
    const capacity = dataOf(
      await invokeTool(session, 'get_action_capacity', {}),
    );
    const qualified = capacity.qualifiedCrewByOperation as Record<
      string,
      number
    >;
    expect(qualified.till).toBe(1);
  });

  test('start_work_order proposal names activate_work_order and accepts snake-case attachment ids', async () => {
    const session = freshSession();
    const created = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
    });
    const createdData = dataOf(created);
    expect(createdData.status).toBe('proposed');
    expect(createdData.enablingTool).toBe('activate_work_order');
    const orderId = createdData.id as string;
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    });
    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId: orderId,
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
      attachment_id: 'chisel_plow_12ft',
    });
    expect(activated.code).toBe('OK');
  });
});

describe('reduced-horizon capacity expansion', () => {
  test('buying kit and hiring a qualified hand raises same-window dispatch', async () => {
    const baseline = freshSession();
    await invokeTool(baseline, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    });
    const baselineOrders: string[] = [];
    for (let index = 0; index < 2; index += 1) {
      const created = await invokeTool(baseline, 'start_work_order', {
        operation: 'till',
        fieldId: 'F-001',
      });
      baselineOrders.push(dataOf(created).id as string);
    }
    await invokeTool(baseline, 'activate_work_order', {
      workOrderId: baselineOrders[0],
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    await invokeTool(baseline, 'activate_work_order', {
      workOrderId: baselineOrders[1],
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    await invokeTool(baseline, 'end_phase', {});
    const baselineProgressed = orderDiff(baseline).filter(
      (order) => order.progressPct > 0,
    ).length;

    const prep = freshSession();
    const hired = await invokeTool(prep, 'hire_worker', {
      role: 'operator',
      index: 0,
    });
    const workerId = dataOf(hired).id as string;
    await invokeTool(prep, 'manage_workforce', {
      action: 'specialty',
      workerId,
      specialty: 'machine_operator',
    });
    await invokeTool(prep, 'manage_workforce', {
      action: 'certify',
      workerId,
      certification: 'equipment_training',
    });
    await invokeTool(prep, 'manage_workforce', {
      action: 'spend_limit',
      workerId,
      limit_cents: 1_000_000,
    });
    await invokeTool(prep, 'buy_ppe', { ppeId: 'gloves', quantity: 2 });
    await invokeTool(prep, 'buy_ppe', { ppeId: 'hearing', quantity: 2 });
    await invokeTool(prep, 'buy_machine', {
      equipmentId: 'row_crop_tractor_300',
      used: true,
    });
    await invokeTool(prep, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    await invokeTool(prep, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    });
    const secondTractor = prep.run.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_crop_tractor_300',
    );
    const subsoiler = prep.run.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'subsoiler',
    );
    expect(secondTractor).toBeDefined();
    expect(subsoiler).toBeDefined();
    await invokeTool(prep, 'configure_machine', {
      machineId: secondTractor?.machineId ?? 'M-1',
      attachmentId: subsoiler?.machineId ?? 'M-2',
    });
    const expanded = createSession({
      ...base,
      state: structuredClone(prep.run.state),
    });
    const openingCash = base.state.finance.cashCents;
    await invokeTool(expanded, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    });
    const expandedOrders: string[] = [];
    for (let index = 0; index < 2; index += 1) {
      const created = await invokeTool(expanded, 'start_work_order', {
        operation: 'till',
        fieldId: 'F-001',
      });
      expandedOrders.push(dataOf(created).id as string);
    }
    await invokeTool(expanded, 'activate_work_order', {
      workOrderId: expandedOrders[0],
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    await invokeTool(expanded, 'activate_work_order', {
      workOrderId: expandedOrders[1],
      machineId: secondTractor?.machineId ?? 'M-1',
      operator: workerId,
    });
    await invokeTool(expanded, 'end_phase', {});
    const expandedProgressed = orderDiff(expanded).filter(
      (order) => order.progressPct > 0,
    ).length;
    expect(baselineProgressed).toBe(1);
    expect(expandedProgressed).toBe(2);
    expect(expanded.run.state.finance.cashCents).toBeLessThan(openingCash);
  }, 30000);
});
