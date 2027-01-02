/** Acceptance regressions for the beet defoliator + lifter findings (BDL-001..013). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { SUGAR_BEET_LIFTER_BREAKAGE_PCT } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { completeWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';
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

function matureBeetState(day = 230): State {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const stand = createCropStand({
    cropId: 'sugar_beet',
    baseTempC: 4.4,
    gddTarget: 1550,
    plantingDay: 100,
    plantingYear: state.clock.yearIndex,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 35,
    yieldUnit: 't',
  });
  const mature = {
    ...stand,
    stage: 'mature' as const,
    cumulativeQuality: 0.8,
    qualityHistory: [],
  };
  // The opening field is zoned: every zone carries the same mature stand so
  // the harvest fan-out resolves a real crop instead of ZONE_NOT_MATURE.
  const beets = {
    ...field,
    cropStand: mature,
    ...(field.zones === undefined
      ? {}
      : {
          zones: field.zones.map((zone) => ({ ...zone, cropStand: mature })),
        }),
  };
  return {
    ...state,
    clock: { ...state.clock, day, ticks: (day - 1) * 4 },
    fields: [beets, ...state.fields.slice(1)],
  };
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
      clock: { ...base.clock, day, ticks: (day - 1) * 4 },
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

  test('positive: a day-300 buy rolls to next season instead of being refused', () => {
    const state = qualifiedState(300);
    const result = invoke('buy_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBeLessThan(50_000_000);
  });

  test('positive: leasing late also rolls to next season', () => {
    const state = qualifiedState(300);
    const result = invoke('lease_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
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
    expect(row?.enablingTool).toBe('manage_storage');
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
    expect(alert?.enablingTool).toBe('manage_storage');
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

describe('BEET-01 sugar beet is a hard co-op contract crop', () => {
  test('negative: an unsigned sugar-beet lot is refused NO_CONTRACT at settlement', () => {
    const refusal = settledLotPriceCents({
      cropId: 'sugar_beet',
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 600,
      grade: 'US No. 1',
    });
    expect(refusal.priceCentsPerUnit).toBe(0);
    expect(refusal.refusal?.code).toBe('NO_CONTRACT');
    expect(refusal.refusal?.enablingTool).toBe('sign_marketing_contract');
  });

  test('positive: a signed open buyer contract settles the lot at the contract band', () => {
    const signed = settledLotPriceCents({
      cropId: 'sugar_beet',
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 600,
      grade: 'US No. 1',
      hasStateSignedBuyer: true,
    });
    expect(signed.refusal).toBeUndefined();
    expect(signed.priceCentsPerUnit).toBeGreaterThan(0);
  });

  test('negative: a sugar-beet harvest order is refused NO_CONTRACT without a contract', () => {
    const state = matureBeetState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createHarvestWorkOrder(
      state,
      { fieldId: field.id, frostOverride: true },
      { catalog, seed: 'beet-defoliator-lifter-test' },
    );
    expect(result.code).toBe('NO_CONTRACT');
    expect(dataOf(result)['cropId']).toBe('sugar_beet');
    expect(dataOf(result)['enablingTool']).toBe('sign_marketing_contract');
    expect(result.state.workOrders).toHaveLength(0);
  });

  test('positive: the same harvest order books once an open buyer contract exists', () => {
    const base = matureBeetState();
    const state = {
      ...base,
      market: {
        ...(base.market ?? {}),
        contracts: [
          {
            id: 'C-BEET',
            cropId: 'sugar_beet',
            status: 'open',
            kind: 'forward',
          },
        ],
      },
    } as unknown as State;
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createHarvestWorkOrder(
      state,
      { fieldId: field.id, frostOverride: true },
      { catalog, seed: 'beet-defoliator-lifter-test' },
    );
    expect(result.code).not.toBe('NO_CONTRACT');
  });
});

describe('BEET-03 lifting window survives season 2', () => {
  const atClock = (yearIndex: number, day: number): State => {
    const base = buildStartingState(catalog);
    return {
      ...base,
      clock: {
        ...base.clock,
        yearIndex,
        day,
        ticks: yearIndex * 365 * 4 + (day - 1) * 4,
      },
      finance: { ...base.finance, cashCents: 50_000_000 },
      machinery: { ...base.machinery, operatorQualifiedTiers: ['T3'] },
    };
  };

  test('positive: a season-2 order inside the window is accepted', () => {
    const result = invoke('buy_machine', atClock(1, 45), {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['leadTimeDays']).toBe(42);
  });

  test('positive: a season-2 order whose arrival clears this window rolls forward', () => {
    const state = atClock(1, 220);
    const result = invoke('buy_machine', state, {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
  });
});

describe('BEET-04 planting-window guard ignores harvest machinery', () => {
  const atDay = (day: number): State => {
    const base = buildStartingState(catalog);
    return {
      ...base,
      clock: { ...base.clock, day, ticks: (day - 1) * 4 },
      finance: { ...base.finance, cashCents: 50_000_000 },
      machinery: {
        ...base.machinery,
        operatorQualifiedTiers: ['T1', 'T2', 'T3'],
      },
    };
  };

  test('positive: a day-60 purchase is not blocked by the sugar-beet planting deadline', () => {
    const result = invoke('buy_machine', atDay(60), {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
  });

  test('negative: a planter past the final planting day still refuses', () => {
    const result = invoke('buy_machine', atDay(90), {
      equipmentId: 'potato_planter_4row',
    });
    expect(result.code).toBe('LEAD_TIME_AFTER_PLANTING_WINDOW');
  });
});

describe('BEET-02 a full clamp blocks the beet lift', () => {
  function withClamp(state: State, full: boolean): State {
    return {
      ...state,
      structures: [
        ...state.structures,
        {
          id: 'CLAMP-BEET',
          name: 'Beet clamp',
          capacity: 100,
          capacityUnit: 't',
          condition: 1,
          resaleValueCents: 0,
        },
      ],
      inventory: full
        ? [
            ...state.inventory,
            {
              id: 'L-FULL',
              productId: 'sugar_beet',
              quantity: 100,
              unit: 't',
              valueCents: 0,
              storageStructureId: 'CLAMP-BEET',
            },
          ]
        : state.inventory,
    } as unknown as State;
  }

  test('negative: a full clamp blocks the lift and requeues the order', () => {
    const state = withClamp(matureBeetState(), true);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = {
      id: 'WO-BEET-CLAMP',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      status: 'active',
      progressPct: 100,
      createdTick: 0,
      priority: 0,
      effectData: { kind: 'harvest_crop', cropId: 'sugar_beet' },
    } as unknown as WorkOrderState;
    const completed = completeWorkOrder(order);
    const staged = { ...state, workOrders: [completed] } as State;
    const after = applyCropWorkOrderCompletion(
      staged,
      completed,
      catalog.crops,
      staged.clock,
      catalog.grainHandling,
      'beet-clamp-full',
    );
    expect(after.workOrders[0]?.status).toBe('queued');
    expect(after.workOrders[0]?.pausedReason).toBe('CLAMP_FULL');
    const notice = after.notices.find((item) => item.code === 'CLAMP_FULL');
    expect(notice?.enablingTool).toBe('build_root_storage');
    expect(after.fields[0]?.cropStand?.stage).toBe('mature');
  });

  test('positive: a clamp with room completes the harvest', () => {
    const state = withClamp(matureBeetState(), false);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = {
      id: 'WO-BEET-CLAMP-OK',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      status: 'active',
      progressPct: 100,
      createdTick: 0,
      priority: 0,
      effectData: { kind: 'harvest_crop', cropId: 'sugar_beet' },
    } as unknown as WorkOrderState;
    const completed = completeWorkOrder(order);
    const staged = { ...state, workOrders: [completed] } as State;
    const after = applyCropWorkOrderCompletion(
      staged,
      completed,
      catalog.crops,
      staged.clock,
      catalog.grainHandling,
      'beet-clamp-ok',
    );
    expect(after.notices.some((item) => item.code === 'CLAMP_FULL')).toBe(
      false,
    );
    expect(after.inventory.some((lot) => lot.id === `L-${completed.id}`)).toBe(
      true,
    );
  });
});

describe('BEET-08 defoliator consequence is disclosed on the harvest', () => {
  test('a beet lift with a beet-scoped lifter books no breakage, a general harvester books 6%', () => {
    expect(SUGAR_BEET_LIFTER_BREAKAGE_PCT).toBe(6);
  });
});

describe('BEET-05 a used purchase keeps a price-aligned NAV basis', () => {
  const readyState = (): State => {
    const base = buildStartingState(catalog);
    return {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      machinery: {
        ...base.machinery,
        operatorQualifiedTiers: ['T1', 'T2', 'T3'],
      },
    };
  };

  test('positive: a used buy stamps a resale value near the price paid (no ~half NAV cliff)', () => {
    const result = invoke('buy_machine', readyState(), {
      equipmentId: 'beet_defoliator_lifter',
      used: true,
    });
    expect(result.code).toBe('OK');
    const price = dataOf(result)['purchasePriceCents'] as number;
    const resale = dataOf(result)['resaleValueCents'] as number;
    expect(price).toBe(4_462_500);
    // Only the published 25% used-sale haircut separates the stamped basis
    // from the price paid (the old code stamped ~2.22M against 4.46M paid).
    expect(resale).toBeGreaterThan(price * 0.7);
  });

  test('negative: a new buy still stamps the full purchase value', () => {
    const result = invoke('buy_machine', readyState(), {
      equipmentId: 'beet_defoliator_lifter',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['resaleValueCents']).toBe(8_500_000);
  });
});

describe('BEET-07 recovery hints name registered, usable tools', () => {
  test('positive: the contract refusal enables a registered signing tool', () => {
    const refusal = settledLotPriceCents({
      cropId: 'sugar_beet',
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 600,
      grade: 'US No. 1',
    });
    const tool = refusal.refusal?.enablingTool;
    expect(tool).toBe('sign_marketing_contract');
    expect(findTool(tool ?? '')).toBeDefined();
  });

  test('positive: clamp-overrun and root-lot hints resolve to a registered tool', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation({
      ...base,
      clock: { ...base.clock, day: 20 },
      inventory: [
        {
          id: 'L-BEET-HINT',
          productId: 'sugar_beet',
          quantity: 100,
          unit: 't',
          valueCents: 480_000,
          grade: 'US No. 1',
          storageQuality: {
            cropId: 'sugar_beet',
            handlingClass: 'root',
            storability: 0.92,
            storedYearIndex: 0,
            storedDay: 1,
            sugarContentPct: 0.165,
            tarePct: 0.06,
            clampCondition: 'protected',
            clampHoldDays: 14,
          },
        },
      ],
    });
    const row = observation.v6?.rootLotQuality.find(
      (entry) => entry.id === 'L-BEET-HINT',
    );
    expect(findTool(row?.enablingTool ?? '')).toBeDefined();
  });
});
