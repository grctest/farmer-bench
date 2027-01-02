/** Acceptance regressions for the combine-class7 entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { machineSaleQuoteCents } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-combine-class7]]
const catalog = await loadCatalogBundle();
const toolContext = { catalog };

function machineOf(state: FarmState, machineId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) throw new Error(`missing machine ${machineId}`);
  return machine;
}

function statusMachine(state: FarmState, machineId: string) {
  const status = findTool('get_machinery_status')!.invoke(
    state,
    { machineId },
    toolContext,
  );
  expect(status.code).toBe('OK');
  const machines = status.data['machines'] as readonly Record<
    string,
    unknown
  >[];
  const machine = machines.find((row) => row['machineId'] === machineId);
  if (machine === undefined) throw new Error('missing status machine');
  return machine;
}

describe('CC7-03: grain tank state is observable', () => {
  test('positive: get_machinery_status reports the 0/350 tank for the fresh combine', () => {
    const state = buildStartingState(catalog);
    const row = statusMachine(state, 'combine_class7');
    expect(row['grainTankBu']).toBe(0);
    expect(row['grainTankCapacityBu']).toBe(350);
  });

  test('positive: the observation machinery view mirrors the tank level', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === 'combine_class7'
            ? { ...machine, grainTankBu: 120 }
            : machine,
        ),
      },
    };
    const observation = buildObservation(state) as unknown as {
      readonly infrastructure?: {
        readonly machines?: readonly Record<string, unknown>[];
      };
    };
    const rows = observation.infrastructure?.machines ?? [];
    const combine = rows.find((row) => row['machineId'] === 'combine_class7');
    expect(combine?.['grainTankBu']).toBe(120);
    expect(combine?.['grainTankCapacityBu']).toBe(350);
  });

  test('negative: a machine without a grain tank reports null, not zero', () => {
    const state = buildStartingState(catalog);
    const row = statusMachine(state, 'utility_tractor_75');
    expect(row['grainTankBu']).toBeNull();
    expect(row['grainTankCapacityBu']).toBeNull();
  });
});

describe('CC7-04: unload_grain exports and honours the structureId alias', () => {
  test('exported schema admits structureId and binId with a closed shape', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'unload_grain',
    );
    if (schema === undefined) throw new Error('unload_grain schema missing');
    const properties = schema.inputSchema['properties'] as Record<
      string,
      unknown
    >;
    expect(properties['structureId']).toBeDefined();
    expect(properties['structure_id']).toBeDefined();
    expect(properties['binId']).toBeDefined();
    expect(schema.inputSchema['additionalProperties']).toBe(false);
  });

  test('the handler reads structure_id instead of treating it as absent', () => {
    const state = buildStartingState(catalog);
    const result = findTool('unload_grain')!.invoke(
      state,
      { machineId: 'combine_class7', structure_id: 'grain_bin_hopper' },
      toolContext,
    );
    // structure_id resolved to the bin, so the empty tank is the only refusal.
    expect(result.code).toBe('GRAIN_TANK_EMPTY');
  });
});

describe('CC7-01: opening combine NAV equals its published sale quote', () => {
  test('status publishes the anchor separately from the live sale quote', () => {
    const state = buildStartingState(catalog);
    const machine = machineOf(state, 'combine_class7');
    const row = statusMachine(state, 'combine_class7');
    const quote = machineSaleQuoteCents(machine, state.clock);
    expect(machine.resaleValueCents).toBe(quote);
    expect(row['resaleValueCents']).toBe(quote);
    expect(row['saleQuoteCents']).toBe(quote);
    expect(row['catalogResaleAnchorCents']).toBe(5_500_000);
  });
});
