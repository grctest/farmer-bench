/** Cross-cutting dairy and infrastructure fixes: tank capacity, parlor work, failed barn housing. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { BULK_TANK_CAPACITY_L } from '../../src/farmbench/engine/dairy-operations.ts';
import {
  barnCapacityLossHead,
  FAILED_BARN_CAPACITY_LOSS_HEAD,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
  MachineState,
} from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#equipfixes-dairy]]
const catalog = await loadCatalogBundle();
const SEED = 'equipfixes-dairy';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: 'M-EQ-PARLOR',
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    parlorStalls: 24,
    ...overrides,
  };
}

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-EQ-DAIRY',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function withParlor(
  machine: Partial<MachineState> = {},
  herd: Partial<HerdState> = {},
): FarmState {
  const base = baseState();
  return {
    ...base,
    machinery: { machines: [...base.machinery.machines, parlor(machine)] },
    livestock: [...base.livestock, dairyHerd(herd)],
  };
}

function collect(state: FarmState, args: Record<string, unknown> = {}) {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: 'H-EQ-DAIRY',
    ...args,
  });
}

describe('equipfixes: milking is a machine-bound, wearing operation', () => {
  test('collect refuses a dairy herd with no parlor', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      livestock: [...base.livestock, dairyHerd()],
    };
    const result = collect(state);
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(state);
  });

  test('collect advances parlor hours, wear and resale', () => {
    const state = withParlor();
    const before = state.machinery.machines.find(
      (machine) => machine.machineId === 'M-EQ-PARLOR',
    );
    if (before === undefined) throw new Error('missing parlor');
    const result = collect(state);
    const after = result.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-EQ-PARLOR',
    );
    expect(result.code).toBe('OK');
    expect(after?.engineHours ?? 0).toBeGreaterThan(before.engineHours ?? 0);
    expect(after?.condition ?? 100).toBeLessThan(before.condition);
    expect(after?.resaleValueCents ?? 0).toBeLessThan(before.resaleValueCents);
    const herd = result.state.livestock.find(
      (item) => item.id === 'H-EQ-DAIRY',
    );
    expect(herd?.milkingParlorMachineId).toBe('M-EQ-PARLOR');
  });

  test('a grounded parlor cannot milk', () => {
    const state = withParlor({ condition: 35, outOfService: true });
    const result = collect(state);
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(state);
  });
});

describe('equipfixes: bulk tank capacity is a real gate', () => {
  test('the published 2,000 L cap blocks collect and names the recovery tool', () => {
    const base = withParlor(
      {},
      { tankMachineId: 'M-EQ-TANK', productUnits: 4_800 },
    );
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [
          ...base.machinery.machines,
          {
            machineId: 'M-EQ-TANK',
            equipmentId: 'bulk_tank',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 2_200_000,
            milkCapacityL: BULK_TANK_CAPACITY_L,
            milkUsedL: BULK_TANK_CAPACITY_L,
          },
        ],
      },
    };
    const result = collect(state);
    expect(result.code).toBe('TANK_FULL');
    expect(dataOf(result)['enablingTool']).toBe('sell_product');
    expect(typeof dataOf(result)['requiredL']).toBe('number');
    expect(result.state).toBe(state);
  });

  test('a tank with room accepts milk and records the draw', () => {
    const base = withParlor({}, { tankMachineId: 'M-EQ-TANK' });
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [
          ...base.machinery.machines,
          {
            machineId: 'M-EQ-TANK',
            equipmentId: 'bulk_tank',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 2_200_000,
            milkCapacityL: BULK_TANK_CAPACITY_L,
            milkUsedL: 0,
          },
        ],
      },
    };
    const result = collect(state);
    expect(result.code).toBe('OK');
    const tank = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-EQ-TANK',
    );
    expect(tank?.milkUsedL ?? 0).toBeGreaterThan(0);
  });
});

describe('equipfixes: a failed barn removes housing capacity', () => {
  test('a storm-failed structure counts as 20 head of lost housing', () => {
    const base = baseState();
    expect(barnCapacityLossHead(base)).toBe(0);
    const move = invoke('create_housing', base, {
      housingId: 'HSG-EQ-BARN',
      kind: 'confinement',
      capacityHead: 25,
    });
    expect(move.code).toBe('OK');
    const failed: FarmState = {
      ...move.state,
      structures: move.state.structures.map((structure) =>
        structure.id === 'barn' ? { ...structure, condition: 0 } : structure,
      ),
    };
    expect(barnCapacityLossHead(failed)).toBe(1);
    expect(
      invoke('create_housing', failed, {
        housingId: 'HSG-EQ-BARN-2',
        kind: 'confinement',
        capacityHead: 25,
      }).code,
    ).toBe('HOUSING_FULL');
    const herd = { ...dairyHerd(), id: 'H-EQ-HOUSING', head: 25 };
    const staged: FarmState = {
      ...failed,
      livestock: [...failed.livestock, herd],
    };
    const moved = invoke('move_herd', staged, {
      herdId: 'H-EQ-HOUSING',
      housingId: 'HSG-EQ-BARN',
    });
    expect(moved.code).toBe('HOUSING_FULL');
    const data = dataOf(moved);
    expect(data['failedBarns'] as number).toBeGreaterThanOrEqual(1);
    expect(data['nominalCapacityHead']).toBe(25);
    expect(data['capacityHead'] as number).toBeLessThanOrEqual(
      25 - FAILED_BARN_CAPACITY_LOSS_HEAD,
    );
  });
});
