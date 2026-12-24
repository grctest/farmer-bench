/** Cross-cutting equipment fixes: calibration mint, capability gates, catalog rate, construct gain. */

import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { CONSTRUCT_CONDITION_GAIN_PCT } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from '../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#equipfixes-gates]]
const catalog = await loadCatalogBundle();
const catalogView: MachineCapabilityCatalog = {
  machines: catalog.equipment.machines.map((entry) => ({
    id: entry.id,
    capabilities: entry.capabilities,
    ...(entry.kind === undefined ? {} : { kind: entry.kind }),
    ...(entry.mount === undefined ? {} : { mount: entry.mount }),
    ...(entry.power_hp === undefined ? {} : { power_hp: entry.power_hp }),
    ...(entry.required_power_hp === undefined
      ? {}
      : { required_power_hp: entry.required_power_hp }),
  })),
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog });
}

function machineOf(state: FarmState, equipmentId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.equipmentId === equipmentId,
  );
  if (machine === undefined) throw new Error(`missing ${equipmentId}`);
  return machine;
}

function orderFor(
  state: FarmState,
  operation: string,
  overrides: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-EQ-001',
    operation: operation as WorkOrderState['operation'],
    fieldId: field.id,
    acres: 10,
    areaRateAcH: 5,
    plan: {
      implementWidthM: 6,
      speedKmh: 6,
      baseEfficiency: 0.8,
      passes: 1,
      totalDistanceKm: 0,
      fieldHours: 2,
    },
    createdTick: state.clock.ticks,
    status: 'proposed',
    ...overrides,
  } as WorkOrderState;
}

describe('equipfixes: free condition/NAV mint is closed', () => {
  test('calibrate_equipment without a kind is rejected and changes no value', () => {
    const state = baseState();
    const plow = machineOf(state, 'chisel_plow_12ft');
    const result = invoke('calibrate_equipment', state, {
      machineId: plow.machineId,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const after = machineOf(result.state, 'chisel_plow_12ft');
    expect(after.condition).toBe(plow.condition);
    expect(after.resaleValueCents).toBe(plow.resaleValueCents);
    expect(dataOf(result)['validKinds']).toBeInstanceOf(Array);
  });

  test('repeated no-kind calls across rounds cannot inflate NAV', () => {
    let state = baseState();
    const plow = machineOf(state, 'chisel_plow_12ft');
    const basis = plow.resaleValueCents;
    for (let i = 0; i < 8; i += 1) {
      state = invoke('calibrate_equipment', state, {
        machineId: plow.machineId,
        callId: `equipfixes-${i}`,
      }).state;
    }
    expect(machineOf(state, 'chisel_plow_12ft').resaleValueCents).toBe(basis);
  });
});

describe('equipfixes: mounted-implement and power gates', () => {
  test('till needs the plow and a 150 hp power unit', () => {
    const state = baseState();
    const tractor150 = machineOf(state, 'row_crop_tractor_150');
    const tractor75 = machineOf(state, 'utility_tractor_75');
    const order = orderFor(state, 'till', {
      configuredAttachmentId: 'chisel_plow_12ft',
    });
    expect(
      machineCapabilityVerdict(state, order, tractor150, catalogView).ok,
    ).toBe(true);
    const bare = machineCapabilityVerdict(
      state,
      orderFor(state, 'till'),
      tractor150,
      catalogView,
    );
    expect(bare.ok).toBe(false);
    const weak = machineCapabilityVerdict(state, order, tractor75, catalogView);
    expect(weak.ok).toBe(false);
    expect(weak.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(weak.data.reason).toContain('150 hp');
  });

  test('bale and roll orders cannot run on a bare tractor', () => {
    const state = baseState();
    const tractor = machineOf(state, 'utility_tractor_75');
    for (const operation of ['bale_forage', 'bale_straw', 'roll']) {
      const bare = machineCapabilityVerdict(
        state,
        orderFor(state, operation),
        tractor,
        catalogView,
      );
      expect(bare.ok).toBe(false);
    }
    const baled = machineCapabilityVerdict(
      state,
      orderFor(state, 'bale_forage', {
        configuredAttachmentId: 'baler_hay_equipment',
      }),
      tractor,
      catalogView,
    );
    expect(baled.ok).toBe(true);
  });

  test('F-13-04: stone_pick requires a mounted stone picker', () => {
    const state = baseState();
    const tractor = machineOf(state, 'utility_tractor_75');
    const bare = machineCapabilityVerdict(
      state,
      orderFor(state, 'stone_pick'),
      tractor,
      catalogView,
    );
    expect(bare.ok).toBe(false);
    expect(bare.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(bare.data.enablingTool).toBe('configure_machine');

    const withPicker: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines,
          {
            machineId: 'stone_picker',
            equipmentId: 'stone_picker',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 1_500_000,
          },
        ],
      },
    };
    const verdict = machineCapabilityVerdict(
      withPicker,
      orderFor(withPicker, 'stone_pick', {
        configuredAttachmentId: 'stone_picker',
      }),
      machineOf(withPicker, 'utility_tractor_75'),
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('a laid-up machine cannot be hitched', () => {
    const state = baseState();
    const laidUp = {
      ...machineOf(state, 'row_crop_tractor_150'),
      laidUp: true,
      layUpYearIndex: state.clock.yearIndex,
    };
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'till'),
      laidUp,
      catalogView,
    );
    expect(verdict.code).toBe('MACHINE_LAID_UP');
    expect(verdict.data.enablingTool).toBe('unlay_machine');
  });
});

describe('equipfixes: field capacity is catalog-derived', () => {
  test('the planter publishes its acres/hour and caller geometry is ignored', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const effectData = {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    };
    const clean = createOperationWorkOrder(
      state,
      'plant',
      { fieldId: field.id, machineId: 'planter_8row' },
      effectData,
      catalog,
    );
    expect(clean.code).toBe('OK');
    expect(Number(dataOf(clean)['areaRateAcH'])).toBe(5);
    const inflated = createOperationWorkOrder(
      state,
      'plant',
      {
        fieldId: field.id,
        machineId: 'planter_8row',
        implementWidthM: 1000,
        speedKmh: 1000,
      },
      effectData,
      catalog,
    );
    expect(Number(dataOf(inflated)['areaRateAcH'])).toBe(5);
    expect(
      (dataOf(inflated)['ignoredArgs'] as string[] | undefined) ?? [],
    ).toContain('implementWidthM');
  });
});

describe('equipfixes: construct work orders carry a priced gain', () => {
  test('the default construct gain is the published 10%', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'construct', {
      fieldId: state.fields[0]?.id,
      structureId: 'barn',
    });
    expect(result.code).toBe('OK');
    const created = result.state.workOrders.at(-1);
    expect(created?.effectData?.kind).toBe('construct_structure');
    expect(
      created?.effectData?.kind === 'construct_structure'
        ? created.effectData.conditionGain
        : undefined,
    ).toBe(CONSTRUCT_CONDITION_GAIN_PCT);
    expect(CONSTRUCT_CONDITION_GAIN_PCT).toBe(10);
  });

  test('a caller-supplied construct gain is ignored and echoed', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'construct', {
      fieldId: state.fields[0]?.id,
      structureId: 'barn',
      conditionGain: 90,
    });
    expect(result.code).toBe('OK');
    const created = result.state.workOrders.at(-1);
    expect(
      created?.effectData?.kind === 'construct_structure'
        ? created.effectData.conditionGain
        : undefined,
    ).toBe(CONSTRUCT_CONDITION_GAIN_PCT);
    expect(dataOf(result)['ignoredArgs']).toContain('conditionGain');
  });

  test('a construct order without a structure target is refused', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'construct', {
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});
