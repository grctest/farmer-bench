/**
 * Implementation regressions for the skid-loader-bucket entity-readiness
 * findings: SLB-C1 (construct work is priced and charged), SLB-H2 (the bucket
 * is a loader attachment, never a standalone construct machine), SLB-M1
 * (construct work is not paused by field trafficability) and SLB-L2 (a
 * delivered loader tank is charged at the diesel quote).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyStructureConstruction,
  CONSTRUCT_CONDITION_GAIN_PCT,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { dieselQuoteCentsPerL } from '../../../src/farmbench/engine/machinery.ts';
import {
  createMachinerySystem,
  workOrderFuelBurnL,
} from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { orderFieldWorkable } from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-skid-loader]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function machine(machineId: string, equipmentId: string): MachineState {
  return {
    machineId,
    equipmentId,
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 1_000_000,
    fullConditionValueCents: 1_000_000,
    fuelTankL: 70,
    winterDiesel: true,
  } as MachineState;
}

describe('SLB-C1 construct work posts a matching construction cost', () => {
  test('positive: a completed construct job debits the restored condition share', () => {
    const state = baseState();
    const beforeCash = state.finance.cashCents;
    const result = applyStructureConstruction(state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 40,
      machineId: 'M-LOADER',
      workOrderId: 'WO-SLB-C1-1',
      clock: state.clock,
    });
    expect(result.applied).toBe(true);
    expect(result.conditionGainApplied).toBeGreaterThan(0);
    expect(result.constructionCostCents).toBeGreaterThanOrEqual(
      result.resaleUpliftCents,
    );
    expect(result.state.finance.cashCents).toBe(
      beforeCash - result.constructionCostCents,
    );
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(
      result.state.finance.cashCents,
    );
  });

  test('negative: a replayed work-order id applies nothing and posts no cost', () => {
    const state = baseState();
    const first = applyStructureConstruction(state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 40,
      machineId: 'M-LOADER',
      workOrderId: 'WO-SLB-C1-2',
      clock: state.clock,
    });
    const replay = applyStructureConstruction(first.state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 40,
      machineId: 'M-LOADER',
      workOrderId: 'WO-SLB-C1-2',
      clock: state.clock,
    });
    expect(replay.applied).toBe(false);
    expect(replay.constructionCostCents).toBe(0);
    expect(replay.state.finance.cashCents).toBe(
      first.state.finance.cashCents,
    );
  });
});

describe('SLB-H2 the bucket is an attachment, not a construct power unit', () => {
  test('positive: a bare bucket machine is refused with configure_machine', () => {
    const state = baseState();
    const order = {
      id: 'WO-SLB-H2-1',
      operation: 'construct',
      fieldId: 'F-001',
      acres: 1,
      status: 'queued',
      effectData: {
        kind: 'construct_structure',
        structureId: 'grain_bin_hopper',
        requiredAttachmentId: 'skid_loader_bucket',
      },
    } as never;
    const verdict = machineCapabilityVerdict(
      state,
      order,
      machine('M-SLB-BUCKET', 'skid_loader_bucket'),
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
    expect(verdict.data.reason).toContain('loader power unit');
  });

  test('negative: the same bucket mounted on a skid loader is accepted', () => {
    const state = baseState();
    const order = {
      id: 'WO-SLB-H2-2',
      operation: 'construct',
      fieldId: 'F-001',
      acres: 1,
      status: 'queued',
      effectData: {
        kind: 'construct_structure',
        structureId: 'grain_bin_hopper',
        requiredAttachmentId: 'skid_loader_bucket',
      },
    } as never;
    const loader = {
      ...machine('M-SLB-LOADER', 'skid_loader'),
      attachmentId: 'skid_loader_bucket',
    } as MachineState;
    const verdict = machineCapabilityVerdict(
      state,
      order,
      loader,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: a frozen field does not block a construct order', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const frozen: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: -1 } }
          : candidate,
      ),
    };
    const order = {
      id: 'WO-SLB-M1-1',
      operation: 'construct',
      fieldId: field.id,
      status: 'queued',
    } as never;
    const tillOrder = {
      id: 'WO-SLB-M1-2',
      operation: 'till',
      fieldId: field.id,
      status: 'queued',
    } as never;
    expect(
      orderFieldWorkable(frozen, order, frozen.fields[0], frozen.clock),
    ).toBe(true);
    expect(
      orderFieldWorkable(frozen, tillOrder, frozen.fields[0], frozen.clock),
    ).toBe(false);
  });

  test('negative: the Night pass does not pause an active construct order on frozen ground', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const created = createOperationWorkOrder(
      state,
      'construct',
      { fieldId: field.id, structureId: 'barn' },
      undefined,
      { equipment: catalog.equipment },
    );
    const proposed = created.state.workOrders.at(-1);
    if (proposed === undefined) throw new Error('missing construct order');
    const frozen: FarmState = {
      ...created.state,
      fields: created.state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: -1 } }
          : candidate,
      ),
      workOrders: [
        ...created.state.workOrders.slice(0, -1),
        {
          ...proposed,
          status: 'active' as const,
          machineId: 'M-SLB-LOADER',
          operatorId: 'W-owner',
          lastProgressTick: created.state.clock.ticks,
          lastProgressHours: 1,
        },
      ],
      machinery: {
        machines: [
          ...created.state.machinery.machines,
          machine('M-SLB-LOADER', 'skid_loader'),
        ],
      },
    };
    const night = createMachinerySystem().run(frozen, {
      completedClock: frozen.clock,
      seed: '1',
    });
    const after = night.workOrders.find(
      (order) => order.id === proposed.id,
    );
    expect(after?.pausedReason).not.toBe('frozen_ground');
    expect(
      night.notices.filter((notice) => notice.code === 'FROZEN_GROUND'),
    ).toHaveLength(0);
  });
});

describe('SLB-L2 a delivered loader tank is charged at the diesel quote', () => {
  test('positive: buying the bucket debits the delivered fuel and syncs cash', () => {
    const state = baseState();
    const quote = dieselQuoteCentsPerL({
      catalogProduct: catalog.products.products.find(
        (product) => product.id === 'diesel',
      ),
      supplyShocks: state.supplyShocks,
      market: state.market,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const bought = invoke(
      'buy_machine',
      state,
      { equipmentId: 'skid_loader_bucket' },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const fuelExpense = accountBalanceCents(bought.state.ledger, 'fuel_expense');
    expect(fuelExpense).toBe(70 * quote);
    expect(bought.state.finance.cashCents).toBe(
      state.finance.cashCents -
        Number((bought.data as Record<string, unknown>)['purchasePriceCents']) -
        fuelExpense,
    );
    expect(accountBalanceCents(bought.state.ledger, 'cash')).toBe(
      bought.state.finance.cashCents,
    );
  });

  test('negative: the tank still burns the loader rate on construct work', () => {
    const state = baseState();
    const bought = invoke(
      'buy_machine',
      state,
      { equipmentId: 'skid_loader_bucket' },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const machineId = String(
      (bought.data as Record<string, unknown>)['machineId'],
    );
    const burn = workOrderFuelBurnL({
      state: bought.state,
      machineId,
      operation: 'construct',
      hours: 1,
      clock: bought.state.clock,
      equipment: { machines: catalog.equipment.machines },
    });
    expect(burn).toBeGreaterThanOrEqual(5);
  });
});
