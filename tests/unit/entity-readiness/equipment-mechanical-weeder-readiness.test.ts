/** Regressions for the mechanical-weeder readiness findings F-01..F-04. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { weatherWearMultiplier } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'mechanical-weeder-readiness' };

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`missing ${name}`);
  return definition.invoke(state, args, context) as {
    readonly state: FarmState;
    readonly code: string;
    readonly data: unknown;
  };
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

function tractor(state: FarmState) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'utility_tractor_75',
  );
  if (found === undefined) throw new Error('missing tractor');
  return found;
}

function weeder(state: FarmState) {
  const shell = tractor(state);
  const { attachmentId: _a, headerId: _h, fuelTankL: _f, ...rest } = shell;
  void _a;
  void _h;
  void _f;
  return {
    ...rest,
    machineId: 'M-MW-WEEDER',
    equipmentId: 'mechanical_weeder',
    condition: 58,
  };
}

function stateWithWeeder(): FarmState {
  const state = baseState();
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, weeder(state)],
    },
  };
}

function fieldView(state: FarmState, seed: string) {
  return buildObservation(state, { seed }).fields[0] as unknown as Record<
    string,
    unknown
  >;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
describe('F-01 opening observation publishes weed stage and next tool', () => {
  test('positive: a fresh field with no persisted seedbank still publishes stage, pressure and next tool', () => {
    const field = fieldView(baseState(), 'mw-f01-fresh');
    expect(field['weedStage']).toBe('small');
    expect(field['weedPressure']).toBe(0.25);
    expect(field['weedControl']).toMatchObject({
      nextEnablingTool: 'start_work_order',
      activationTool: 'activate_work_order',
    });
  });

  test('negative: a medium persisted seedbank maps to the medium band', () => {
    const base = baseState();
    const medium = {
      ...base,
      fields: base.fields.map((field) => ({ ...field, weedSeedbank: 0.4 })),
    };
    const field = fieldView(medium, 'mw-f01-medium');
    expect(field['weedStage']).toBe('medium');
    expect(field['weedPressure']).toBe(0.6);
  });

  test('negative: a large seedbank hides weedControl', () => {
    const base = baseState();
    const large = {
      ...base,
      fields: base.fields.map((field) => ({ ...field, weedSeedbank: 0.9 })),
    };
    const field = fieldView(large, 'mw-f01-large');
    expect(field['weedStage']).toBe('large');
    expect(field['weedPressure']).toBe(0.9);
    expect(field['weedControl']).toBeUndefined();
  });

  test('negative: the raw seedbank value is never published', () => {
    const base = baseState();
    const seeded = {
      ...base,
      fields: base.fields.map((field) => ({ ...field, weedSeedbank: 0.37 })),
    };
    const field = fieldView(seeded, 'mw-f01-hidden');
    expect(field['weedSeedbank']).toBeUndefined();
    expect(field['weedPressure']).not.toBe(0.37);
  });
});

describe('F-02 configured attachment charges attach switch hours', () => {
  function createWeedOrder(state: FarmState) {
    return invoke('start_work_order', state, {
      operation: 'weed',
      fieldId: state.fields[0]?.id,
      tool: 'mechanical_weeder',
    });
  }

  test('positive: creating with tool and activating with only machine+operator charges 0.5h', () => {
    const state = stateWithWeeder();
    const power = tractor(state);
    const created = createWeedOrder(state);
    expect(created.code).toBe('OK');
    const orderId = dataOf(created)['id'] as string;
    const activated = invoke('activate_work_order', created.state, {
      id: orderId,
      machineId: power.machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const order = activated.state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    expect(order?.switchHoursPending).toBe(0.5);
    expect(order?.configuredAttachmentId).toBe('mechanical_weeder');
  });

  test('negative: a tractor already carrying the implement charges no switch', () => {
    const state = stateWithWeeder();
    const power = tractor(state);
    const created = createWeedOrder(state);
    const orderId = dataOf(created)['id'] as string;
    const stamped = {
      ...created.state,
      machinery: {
        ...created.state.machinery,
        machines: created.state.machinery.machines.map((machine) =>
          machine.machineId === power.machineId
            ? { ...machine, attachmentId: 'mechanical_weeder' }
            : machine,
        ),
      },
    };
    const activated = invoke('activate_work_order', stamped, {
      id: orderId,
      machineId: power.machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const order = activated.state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    expect(order?.switchHoursPending ?? 0).toBe(0);
  });

  test('negative: an unowned implement is refused before any switch hours are written', () => {
    const state = baseState();
    const created = createWeedOrder(state);
    expect(created.code).toBe('VALIDATION_ERROR');
    expect(created.state).toBe(state);
  });
});

describe('F-03 dead auction age constants stay out of the valuation surface', () => {
  test('negative: no second age depreciation curve is exported', () => {
    const text = readFileSync(
      new URL('../../../src/farmbench/engine/machinery.ts', import.meta.url),
      'utf8',
    );
    expect(text).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(text).not.toContain('AUCTION_MIN_AGE_FACTOR');
  });
});

describe('F-04 weather wear precedence and resale basis are documented', () => {
  test('positive: mud supersedes frozen and forced work stacks', () => {
    expect(
      weatherWearMultiplier({
        plantAvailableWaterFraction: 0.9,
        freezing: true,
      }),
    ).toBe(2.5);
    expect(
      weatherWearMultiplier({
        plantAvailableWaterFraction: 0.9,
        freezing: true,
        trafficOverride: true,
      }),
    ).toBe(3.75);
  });

  test('negative: frozen without mud is 1.6 and dry warm ground is 1', () => {
    expect(
      weatherWearMultiplier({
        plantAvailableWaterFraction: 0.4,
        freezing: true,
      }),
    ).toBe(1.6);
    expect(
      weatherWearMultiplier({
        plantAvailableWaterFraction: 0.4,
        freezing: false,
      }),
    ).toBe(1);
  });

  test('positive: the precedence and condition-only resale basis are documented in source', () => {
    const text = readFileSync(
      new URL('../../../src/farmbench/engine/machinery.ts', import.meta.url),
      'utf8',
    );
    expect(text).toContain('mud');
    expect(text).toContain('resaleValueAtCondition');
  });
});
