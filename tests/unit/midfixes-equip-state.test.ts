/** Medium/Low equipment fixes: issued lease ids, mid-order grounding and dry-tank work. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createMachinerySystem } from '../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#midfixes-equip-state]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: '7' });
}

function tractorOf(state: FarmState) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === 'utility_tractor_75',
  );
  if (machine === undefined) throw new Error('missing tractor');
  return machine;
}

function activeTillOrder(state: FarmState): FarmState {
  const created = createOperationWorkOrder(
    state,
    'till',
    { fieldId: state.fields[0]?.id ?? 'F-001', acres: 20 },
    undefined,
    { equipment: catalog.equipment },
  );
  const proposed = created.state.workOrders.at(-1);
  if (proposed === undefined) throw new Error('no proposed work order');
  return {
    ...state,
    workOrders: [
      {
        ...proposed,
        status: 'active',
        machineId: 'utility_tractor_75',
        lastProgressTick: state.clock.ticks,
        lastProgressHours: 2,
      },
    ],
  };
}

function withTractor(
  state: FarmState,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === 'utility_tractor_75'
          ? { ...machine, ...patch }
          : machine,
      ),
    },
  };
}

describe('midfixes: lease machine ids come from the issued-id set', () => {
  test('a caller-supplied machineId is ignored and disclosed', () => {
    const state = baseState();
    const result = invoke('lease_machine', state, {
      equipmentId: 'planter_8row',
      machineId: 'M-FORGED-999',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['machineId']).not.toBe('M-FORGED-999');
    expect(data['ignoredArgs']).toContain('machineId');
    expect(
      result.state.machinery.machines.some(
        (machine) => machine.machineId === 'M-FORGED-999',
      ),
    ).toBe(false);
  });

  test('two leases with the same forged id still get distinct issued ids', () => {
    const first = invoke('lease_machine', baseState(), {
      equipmentId: 'planter_8row',
      machineId: 'M-FORGED-999',
    });
    const second = invoke('lease_machine', first.state, {
      equipmentId: 'planter_8row',
      machineId: 'M-FORGED-999',
    });
    expect(second.code).toBe('OK');
    const firstId = (first.data as Record<string, unknown>)['machineId'];
    const secondId = (second.data as Record<string, unknown>)['machineId'];
    expect(firstId).not.toBe(secondId);
  });
});

describe('midfixes: grounded and dry machines stop mid-order', () => {
  test('a machine crossing below 40 condition pauses its active order', () => {
    const state = withTractor(activeTillOrder(baseState()), { condition: 39 });
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    expect(tractorOf(result).condition).toBe(39);
    expect(result.workOrders[0]?.status).toBe('paused_operator');
    expect(result.workOrders[0]?.pausedReason).toBe(
      'machine grounded — service required',
    );
    expect(
      result.notices.some((notice) => notice.code === 'MACHINE_GROUNDED'),
    ).toBe(true);
  });

  test('an empty tank pauses the order without phantom wear or hours', () => {
    const state = withTractor(activeTillOrder(baseState()), { fuelTankL: 0 });
    const before = tractorOf(state);
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const after = tractorOf(result);
    expect(after.condition).toBe(before.condition);
    expect(after.engineHours).toBe(before.engineHours);
    expect(after.fuelTankL).toBe(0);
    expect(result.workOrders[0]?.status).toBe('paused_operator');
    expect(result.workOrders[0]?.pausedReason).toBe(
      'machine refuel — tank dry',
    );
  });

  test('a fuelled, serviceable machine still works the order', () => {
    const state = activeTillOrder(baseState());
    const before = tractorOf(state);
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const after = tractorOf(result);
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.engineHours ?? 0).toBeGreaterThan(before.engineHours ?? 0);
    expect(result.workOrders[0]?.status).toBe('active');
  });
});
