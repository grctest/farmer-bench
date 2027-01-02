/** Acceptance tests for loader attachment acquisition, fuel and capability fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { workOrderFuelBurnL } from '../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#asset-fixes-machinery]]
const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog } as ToolInvocationContext;

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function machineOf(state: FarmState, machineId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined)
    throw new TypeError(`missing machine ${machineId}`);
  return machine;
}

function recordOf(data: unknown): Record<string, unknown> {
  return data !== null && typeof data === 'object'
    ? (data as Record<string, unknown>)
    : {};
}

describe('asset fixes: loader attachment acquisition and fuel', () => {
  test('SLB-001/SLB-006 a bought loader attachment gets the published tank and summer diesel', () => {
    const bought = invoke('buy_machine', buildStartingState(catalog), {
      equipmentId: 'skid_loader_bucket',
    });
    expect(bought.code).toBe('OK');
    const machineId = String(recordOf(bought.data)['machineId']);
    const machine = machineOf(bought.state, machineId);
    expect(machine.fuelCapacityL).toBe(70);
    expect(machine.fuelTankL).toBe(70);
    expect(machine.winterDiesel).toBe(false);
  });

  test('SLB-001 a loader attachment burns the loader 5 L/h on construct work', () => {
    const bought = invoke('buy_machine', buildStartingState(catalog), {
      equipmentId: 'skid_loader_bucket',
    });
    expect(bought.code).toBe('OK');
    const machineId = String(recordOf(bought.data)['machineId']);
    const burn = workOrderFuelBurnL({
      state: bought.state,
      machineId,
      operation: 'construct',
      hours: 1,
      clock: bought.state.clock,
      equipment: { machines: catalog.equipment.machines },
    });
    expect(burn).toBeGreaterThanOrEqual(5);
    expect(burn).toBeLessThanOrEqual(6);
  });

  test('SLB-001 a leased loader attachment gets the same fuel seam', () => {
    const leased = invoke('lease_machine', buildStartingState(catalog), {
      equipmentId: 'skid_loader_blade',
    });
    expect(leased.code).toBe('OK');
    const machineId = String(recordOf(leased.data)['machineId']);
    const machine = machineOf(leased.state, machineId);
    expect(machine.fuelTankL).toBe(70);
    expect(machine.winterDiesel).toBe(false);
    expect(machine.leased).toBe(true);
  });
});

describe('asset fixes: loader attachment capability', () => {
  function withLoader(): FarmState {
    const bought = invoke('buy_machine', buildStartingState(catalog), {
      equipmentId: 'skid_loader',
    });
    expect(bought.code).toBe('OK');
    return bought.state;
  }

  test('SLB-004 a loader attachment may be configured before a work order is bound', () => {
    const boughtForks = invoke('buy_machine', withLoader(), {
      equipmentId: 'skid_loader_forks',
    });
    expect(boughtForks.code).toBe('OK');
    const state = boughtForks.state;
    const loader = state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'skid_loader',
    );
    if (loader === undefined) throw new TypeError('missing loader');
    const prebound = invoke('configure_machine', state, {
      machineId: loader.machineId,
      attachmentId: 'skid_loader_forks',
    });
    expect(prebound.code).toBe('OK');
    expect(machineOf(prebound.state, loader.machineId).attachmentId).toBe(
      'skid_loader_forks',
    );

    const accepted = invoke('configure_machine', state, {
      machineId: loader.machineId,
      attachmentId: 'skid_loader_forks',
      operation: 'construct',
    });
    expect(accepted.code).toBe('OK');
    expect(machineOf(accepted.state, loader.machineId).attachmentId).toBe(
      'skid_loader_forks',
    );
  });
});
