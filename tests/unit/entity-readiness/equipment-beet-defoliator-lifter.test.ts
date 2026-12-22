/** Acceptance regressions for the beet defoliator + lifter findings (BDL-001..013). */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { bindRunnableCropWorkOrder } from '../../../src/farmbench/tools/registry-work-order-zones.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-beet-defoliator-lifter]]
const catalog = await loadCatalogBundle();
type State = ReturnType<typeof buildStartingState>;
type ToolResult = {
  readonly state: State;
  readonly code: string;
  readonly data: unknown;
};

function invoke(name: string, state: State, args: unknown): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'beet-defoliator-lifter-test',
  }) as ToolResult;
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function catalogView(): MachineCapabilityCatalog {
  return {
    machines: catalog.equipment.machines.map((entry) => ({
      id: entry.id,
      capabilities: entry.capabilities,
      ...(entry.kind === undefined ? {} : { kind: entry.kind }),
      ...(entry.mount === undefined ? {} : { mount: entry.mount }),
      ...(entry.power_hp === undefined ? {} : { power_hp: entry.power_hp }),
      ...(entry.required_power_hp === undefined
        ? {}
        : { required_power_hp: entry.required_power_hp }),
      ...(entry.crop_scope === undefined
        ? {}
        : { crop_scope: entry.crop_scope }),
    })),
    crops: {
      crops: catalog.crops.crops.map((entry) => ({
        id: entry.id,
        base_price: entry.base_price,
      })),
    },
  };
}

function makeMachine(
  state: State,
  machineId: string,
  equipmentId: string,
  overrides: Partial<MachineState> = {},
): MachineState {
  const template = state.machinery.machines[0] ?? ({} as MachineState);
  return {
    ...template,
    machineId,
    equipmentId,
    condition: 100,
    outOfService: false,
    ...overrides,
  } as MachineState;
}

function stateWithMachines(
  specs: readonly {
    readonly machineId: string;
    readonly equipmentId: string;
    readonly overrides?: Partial<MachineState>;
  }[],
): State {
  const base = buildStartingState(catalog);
  return {
    ...base,
    machinery: {
      ...base.machinery,
      machines: specs.map((spec) =>
        makeMachine(base, spec.machineId, spec.equipmentId, spec.overrides),
      ),
    },
  };
}

function harvestOrder(
  cropId: string,
  overrides: Partial<WorkOrderState> = {},
): WorkOrderState {
  return {
    id: 'WO-BDL',
    operation: 'harvest',
    // Use the real starting field so soil temperature resolves (10 C) instead
    // of falling back to the freezing calendar band for an unknown field.
    fieldId: 'F-001',
    acres: 10,
    status: 'proposed',
    createdTick: 0,
    priority: 0,
    effectData: { kind: 'harvest_crop', cropId },
    ...overrides,
  } as unknown as WorkOrderState;
}

describe('BDL-001 bound harvest implement must cover the crop', () => {
  test('positive: a scoped lifter bound to its own crop clears the verdict', () => {
    const state = stateWithMachines([
      { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
      { machineId: 'M-BEET', equipmentId: 'beet_defoliator_lifter' },
      { machineId: 'M-POTATO', equipmentId: 'potato_harvester_2row' },
    ]);
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('sugar_beet'),
      makeMachine(state, 'M-TRACTOR', 'row_crop_tractor_300', {
        attachmentId: 'beet_defoliator_lifter',
      }),
      catalogView(),
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: the beet set bound to a potato job is refused even when a potato lifter is owned', () => {
    const state = stateWithMachines([
      { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
      { machineId: 'M-BEET', equipmentId: 'beet_defoliator_lifter' },
      { machineId: 'M-POTATO', equipmentId: 'potato_harvester_2row' },
    ]);
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('potato'),
      makeMachine(state, 'M-TRACTOR', 'row_crop_tractor_300', {
        attachmentId: 'beet_defoliator_lifter',
      }),
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(['IMPLEMENT_INCOMPATIBLE', 'CROP_SCOPE_MISMATCH']).toContain(
      verdict.code,
    );
    expect(verdict.data.cropId).toBe('potato');
  });

  test('negative: activation refuses a bound beet set on a potato harvest', () => {
    const order = harvestOrder('potato');
    const state = {
      ...stateWithMachines([
        { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
        { machineId: 'M-BEET', equipmentId: 'beet_defoliator_lifter' },
        { machineId: 'M-POTATO', equipmentId: 'potato_harvester_2row' },
      ]),
      workOrders: [order],
    };
    const result = invoke('activate_work_order', state, {
      id: order.id,
      machineId: 'M-TRACTOR',
      attachmentId: 'beet_defoliator_lifter',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(dataOf(result)['cropId']).toBe('potato');
    expect(result.state).toBe(state);
  });

  test('positive: the same activation with a scoped potato lifter succeeds', () => {
    const order = harvestOrder('potato');
    const state = {
      ...stateWithMachines([
        { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
        { machineId: 'M-POTATO', equipmentId: 'potato_harvester_2row' },
      ]),
      workOrders: [order],
    };
    const result = invoke('activate_work_order', state, {
      id: order.id,
      machineId: 'M-TRACTOR',
      attachmentId: 'potato_harvester_2row',
      operatorId: 'W-owner',
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
  });
});

describe('BDL-002 lead time cannot miss the current lifting window', () => {
  const qualifiedState = (day: number): State => {
    const base = buildStartingState(catalog);
    return {
      ...base,
      clock: { ...base.clock, day },
      finance: { ...base.finance, cashCents: 50_000_000 },
      machinery: {
        ...base.machinery,
        operatorQualifiedTiers: ['T3'],
      },
    };
  };

  test('positive: a day-1 new order carries the 42-day catalog lead', () => {
    const state = qualifiedState(1);
    const result = invoke('buy_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['leadTimeDays']).toBe(42);
    expect(dataOf(result)['delivered']).toBe(false);
  });

  test('negative: a day-300 buy is refused with OUTSIDE_LIFTING_WINDOW and no cash moves', () => {
    const state = qualifiedState(300);
    const result = invoke('buy_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OUTSIDE_LIFTING_WINDOW');
    expect(dataOf(result)['cropId']).toBe('sugar_beet');
    expect(dataOf(result)['day']).toBe(300);
    expect(dataOf(result)['availableDay']).toBeGreaterThan(319);
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(50_000_000);
  });

  test('negative: leasing late is refused for the same window', () => {
    const state = qualifiedState(300);
    const result = invoke('lease_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OUTSIDE_LIFTING_WINDOW');
    expect(result.state).toBe(state);
  });
});

describe('BDL-003 clamp hold stays inside the 10-30 day window', () => {
  function rootState(): State {
    const base = buildStartingState(catalog);
    const lot: InventoryLotState = {
      id: 'L-BEET',
      productId: 'sugar_beet',
      quantity: 1000,
      unit: 't',
      valueCents: 4_800_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'sugar_beet',
        handlingClass: 'root',
        storability: 0.92,
        storedYearIndex: 0,
        storedDay: 1,
        curingDays: 14,
        sugarContentPct: 0.165,
        tarePct: 0.06,
      },
    };
    const clamp = {
      id: 'CLAMP-BDL003',
      name: 'Beet clamp',
      capacity: 100_000,
      capacityUnit: 't',
      condition: 1,
      resaleValueCents: 0,
    };
    return { ...base, structures: [clamp], inventory: [lot] };
  }

  test('positive: a 30-day clamp hold is persisted and echoed', () => {
    const result = invoke('store_root_crop', rootState(), {
      lotId: 'L-BEET',
      clampHoldDays: 30,
      clampCondition: 'warm',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['clampHoldDays']).toBe(30);
    const lot = result.state.inventory.find((entry) => entry.id === 'L-BEET');
    expect(lot?.storageQuality?.clampHoldDays).toBe(30);
    expect(lot?.storageQuality?.clampCondition).toBe('warm');
  });

  test('negative: holds below 10 and above 30 days are refused', () => {
    for (const days of [9, 31]) {
      const state = rootState();
      const result = invoke('store_root_crop', state, {
        lotId: 'L-BEET',
        clampHoldDays: days,
      });
      expect(result.code).toBe('INVALID_CLAMP_HOLD_DAYS');
      expect(dataOf(result)['clampHoldDays']).toBe(days);
      expect(result.state).toBe(state);
    }
  });
});

describe('BDL-006 laid-up machines stay hitched only after un-lay-up', () => {
  test('a laid-up lifter is refused with the unlay_machine enabling tool', () => {
    const state = stateWithMachines([
      {
        machineId: 'M-BEET',
        equipmentId: 'beet_defoliator_lifter',
        overrides: {
          laidUp: true,
          layUpRequested: false,
          layUpYearIndex: 0,
        },
      },
    ]);
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('sugar_beet'),
      state.machinery.machines[0] as MachineState,
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_LAID_UP');
    expect(verdict.data.enablingTool).toBe('unlay_machine');
  });
});

describe('BDL-007 root-lot quality is observable after clamping', () => {
  function lotWithQuality(
    id: string,
    cropId: string,
    storedDay: number,
    handlingClass: 'root' | 'grain',
  ): InventoryLotState {
    return {
      id,
      productId: cropId,
      quantity: 100,
      unit: 't',
      valueCents: 480_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId,
        handlingClass,
        storability: 0.92,
        storedYearIndex: 0,
        storedDay,
        ...(cropId === 'sugar_beet'
          ? { sugarContentPct: 0.165, tarePct: 0.06 }
          : {}),
        clampCondition: 'protected',
        clampHoldDays: 14,
      },
    };
  }

  test('positive: persisted sugar, tare, clamp days and protection are published', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation({
      ...base,
      clock: { ...base.clock, day: 20 },
      inventory: [lotWithQuality('L-BEET', 'sugar_beet', 1, 'root')],
    });
    const row = observation.v6?.rootLotQuality.find(
      (entry) => entry.id === 'L-BEET',
    );
    expect(row).toBeDefined();
    expect(row?.sugarPct).toBeCloseTo(16.5, 4);
    expect(row?.tarePct).toBeCloseTo(6, 4);
    expect(row?.grade).toBe('US No. 1');
    expect(row?.clampDays).toBe(19);
    expect(row?.frostProtected).toBe(true);
    expect(row?.enablingTool).toBe('deliver_to_coop');
  });

  test('negative: grain and quality-less lots add no root-lot view', () => {
    const base = buildStartingState(catalog);
    const withoutQuality: InventoryLotState = {
      id: 'L-RAW',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 2',
    };
    const observation = buildObservation({
      ...base,
      inventory: [
        withoutQuality,
        lotWithQuality('L-GRAIN', 'corn', 1, 'grain'),
      ],
    });
    expect(
      observation.v6?.rootLotQuality.some(
        (entry) => entry.id === 'L-RAW' || entry.id === 'L-GRAIN',
      ),
    ).toBe(false);
  });

  test('a clamp past 30 days posts a named alert', () => {
    const base = buildStartingState(catalog);
    const lot = lotWithQuality('L-OLD', 'sugar_beet', 1, 'root');
    const aged = {
      ...lot,
      storageQuality: { ...lot.storageQuality, storedYearIndex: -1 },
    };
    const observation = buildObservation({
      ...base,
      clock: { ...base.clock, day: 31 },
      inventory: [aged],
    });
    const alert = observation.v6?.clampOverrun.find(
      (entry) => entry.id === 'clamp-overrun:L-OLD',
    );
    expect(alert?.code).toBe('CLAMP_HOLD_EXCEEDED');
    expect(alert?.enablingTool).toBe('deliver_to_coop');
  });

  test('the planned clamp hold is the alert threshold', () => {
    const base = buildStartingState(catalog);
    const lot = lotWithQuality('L-HOLD', 'sugar_beet', 1, 'root');
    const held = (clampHoldDays: number) => ({
      ...lot,
      storageQuality: {
        ...lot.storageQuality,
        storedYearIndex: 0,
        storedDay: 1,
        clampHoldDays,
      },
    });
    void validateToolArgs;
    const clock = { ...base.clock, day: 15 };
    const early = buildObservation({
      ...base,
      clock,
      inventory: [held(10)],
    });
    expect(
      early.v6?.clampOverrun.some(
        (entry) => entry.id === 'clamp-overrun:L-HOLD',
      ),
    ).toBe(true);
    const planned = buildObservation({
      ...base,
      clock,
      inventory: [held(30)],
    });
    expect(
      planned.v6?.clampOverrun.some(
        (entry) => entry.id === 'clamp-overrun:L-HOLD',
      ),
    ).toBe(false);
  });
});

describe('BDL-009 harvest auto-binding follows the scoped implement', () => {
  const orderFor = (fieldId: string) => harvestOrder('sugar_beet', { fieldId });
  const withOrder = (state: State, order: WorkOrderState): State => ({
    ...state,
    workOrders: [order],
  });

  test('positive: the beet set is chosen as implement with a 300 hp power unit', () => {
    const base = stateWithMachines([
      { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
      { machineId: 'M-BEET', equipmentId: 'beet_defoliator_lifter' },
    ]);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = orderFor(field.id);
    const state = withOrder(base, order);
    const result = bindRunnableCropWorkOrder(
      state,
      { catalog, seed: 'beet-defoliator-lifter-test' },
      order,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const bound = result.state.workOrders.find(
      (entry) => entry.id === 'WO-BDL',
    );
    expect(bound?.configuredAttachmentId).toBe('beet_defoliator_lifter');
    expect(bound?.powerUnitId).toBe('M-TRACTOR');
  });

  test('negative: purchase order does not change which machine owns the lift', () => {
    const base = stateWithMachines([
      { machineId: 'M-BEET', equipmentId: 'beet_defoliator_lifter' },
      { machineId: 'M-TRACTOR', equipmentId: 'row_crop_tractor_300' },
    ]);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = orderFor(field.id);
    const reversed = withOrder(base, order);
    const result = bindRunnableCropWorkOrder(
      reversed,
      { catalog, seed: 'beet-defoliator-lifter-test' },
      order,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const bound = result.state.workOrders.find(
      (entry) => entry.id === 'WO-BDL',
    );
    expect(bound?.configuredAttachmentId).toBe('beet_defoliator_lifter');
    expect(bound?.powerUnitId).toBe('M-TRACTOR');
  });
});
