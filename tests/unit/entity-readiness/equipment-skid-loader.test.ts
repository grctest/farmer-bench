/** Acceptance regressions for the skid-loader entity findings (SL-001..SL-012). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  CONSTRUCT_CONDITION_GAIN_PCT,
  failedStorageSpoilageFactor,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  coldStartFailureRisk,
  machineServiceOverdue,
  realisticResaleValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-skid-loader]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const STRUCTURE_ID = 'grain_bin_hopper';
const LOADER_ID = 'M-SL-LOADER';

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const entry: ToolDefinition | undefined = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, context);
}

function recordOf(data: unknown): Record<string, unknown> {
  return data !== null && typeof data === 'object'
    ? (data as Record<string, unknown>)
    : {};
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return recordOf(result.data);
}

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withLoader(
  state: FarmState,
  patch: Record<string, unknown> = {},
): FarmState {
  const loader = {
    machineId: LOADER_ID,
    equipmentId: 'skid_loader',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 3_000_000,
    fullConditionValueCents: 3_000_000,
    fuelTankL: 70,
    winterDiesel: true,
    ...patch,
  };
  return {
    ...state,
    finance: { ...state.finance, cashCents: 50_000_000 },
    machinery: {
      machines: [...state.machinery.machines, loader as never],
    },
  };
}

function withOwnedAttachment(state: FarmState, equipmentId: string): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: `M-${equipmentId}`,
          equipmentId,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          resaleValueCents: 100_000,
          fullConditionValueCents: 100_000,
        } as never,
      ],
    },
  };
}

function withFailedBin(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        assets: [
          {
            id: STRUCTURE_ID,
            kind: 'grain_bin',
            conditionPct: 10,
            dueDay: 1,
            repairCostCents: 1_000,
            failed: true,
          },
        ],
      },
    },
  };
}

function orderFor(
  state: FarmState,
  operation: WorkOrderState['operation'],
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id: `WO-SL-${operation}`,
    operation,
    fieldId: field.id,
    acres: 1,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
    ...(effectData === undefined ? {} : { effectData }),
  });
}

function constructEffect(structureId = STRUCTURE_ID, conditionGain = 15) {
  return {
    kind: 'construct_structure' as const,
    structureId,
    conditionGain,
  };
}

function structureOf(state: FarmState, id = STRUCTURE_ID) {
  const found = state.structures.find((structure) => structure.id === id);
  if (found === undefined) throw new Error(`missing structure ${id}`);
  return found;
}

describe('SL-001 construct work orders restore a structure exactly once', () => {
  test('positive: a structure-targeted construct order raises condition and resale once', () => {
    const state = withFailedBin(withLoader(baseState()));
    const started = invoke('start_work_order', state, {
      operation: 'construct',
      structureId: STRUCTURE_ID,
      conditionGain: 15,
    });
    expect(started.code).toBe('OK');
    expect(dataOf(started)['ignoredArgs']).toContain('conditionGain');
    const order = dataOf(started) as unknown as WorkOrderState;
    expect(order.effectData).toMatchObject(constructEffect(STRUCTURE_ID, 10));
    expect(started.state.workOrders).toHaveLength(state.workOrders.length + 1);

    const before = structureOf(started.state);
    const completed: WorkOrderState = {
      ...order,
      status: 'complete',
      lastMachineId: LOADER_ID,
    };
    const applied = applyFieldOperationCompletion(
      started.state,
      completed,
      started.state.clock,
    );
    const after = structureOf(applied);
    expect(after.condition).toBe(before.condition + 10);
    expect(after.resaleValueCents).toBeGreaterThan(before.resaleValueCents);
    expect(after.lastConstructMachineId).toBe(LOADER_ID);
    expect(
      applied.notices.filter(
        (notice) => notice.code === 'STRUCTURE_CONSTRUCTED',
      ),
    ).toHaveLength(1);
    expect(failedStorageSpoilageFactor(applied)).toBe(1);

    const twice = applyFieldOperationCompletion(
      applied,
      completed,
      started.state.clock,
    );
    expect(structureOf(twice).resaleValueCents).toBe(after.resaleValueCents);
  });

  test('negative: unknown structure and missing structure target are refused', () => {
    const state = withLoader(baseState());
    const unknown = invoke('start_work_order', state, {
      operation: 'construct',
      structureId: 'missing-bin',
    });
    expect(unknown.code).toBe('UNKNOWN_STRUCTURE');
    expect(unknown.state).toBe(state);

    const untargeted = invoke('start_work_order', state, {
      operation: 'construct',
    });
    expect(untargeted.code).toBe('VALIDATION_ERROR');
    expect(untargeted.state).toBe(state);
  });
});

describe('SL-002 repair_structure is a loader-work consumer', () => {
  function constructed(): FarmState {
    const state = withLoader(baseState());
    const order = orderFor(state, 'construct', constructEffect());
    const complete: WorkOrderState = {
      ...order,
      status: 'complete',
      lastMachineId: LOADER_ID,
    };
    return applyFieldOperationCompletion(
      {
        ...state,
        workOrders: [
          ...state.workOrders.filter((candidate) => candidate.id !== order.id),
          complete,
        ],
      },
      complete,
      state.clock,
    );
  }

  test('positive: a completed loader construct order unlocks one structure repair', () => {
    const staged = constructed();
    const before = structureOf(staged);
    const repaired = invoke(
      'repair_structure',
      staged,
      { structureId: STRUCTURE_ID, conditionGain: 10 },
      { catalog },
    );
    expect(repaired.code).toBe('OK');
    const after = structureOf(repaired.state);
    expect(after.condition).toBe(before.condition + 10);
    expect(after.resaleValueCents).toBeGreaterThan(before.resaleValueCents);
    expect(after.constructReady).toBe(false);
    const second = invoke(
      'repair_structure',
      repaired.state,
      { structureId: STRUCTURE_ID, conditionGain: 10 },
      { catalog },
    );
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(second.state).toBe(repaired.state);
  });

  test('negative: a standalone or wrong-machine repair is refused', () => {
    const state = withLoader(baseState());
    const standalone = invoke(
      'repair_structure',
      state,
      { structureId: STRUCTURE_ID, conditionGain: 10 },
      { catalog },
    );
    expect(standalone.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(standalone)['enablingTool']).toBe('start_work_order');
    expect(standalone.state).toBe(state);

    const order = orderFor(state, 'construct', constructEffect());
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const wrongMachine = applyFieldOperationCompletion(
      state,
      {
        ...order,
        status: 'complete',
        lastMachineId: tractor.machineId,
      },
      state.clock,
    );
    const refused = invoke(
      'repair_structure',
      wrongMachine,
      { structureId: STRUCTURE_ID, conditionGain: 10 },
      { catalog },
    );
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(refused.state).toBe(wrongMachine);
  });
});

describe('SL-003 per-machine capability is enforced for every operation', () => {
  test('positive: the loader binds construct, not till', () => {
    const state = withLoader(baseState());
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    const construct = machineCapabilityVerdict(
      state,
      orderFor(state, 'construct', constructEffect()),
      loader,
      catalogView,
    );
    expect(construct.ok).toBe(true);
    const till = machineCapabilityVerdict(
      state,
      orderFor(state, 'till'),
      loader,
      catalogView,
    );
    expect(till.ok).toBe(false);
    expect(till.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('negative: a tractor cannot bind a loader construct order', () => {
    const state = withLoader(baseState());
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'construct', constructEffect()),
      tractor,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect(recordOf(verdict.data)['machineId']).toBe(tractor.machineId);
    expect(
      machineCapabilityVerdict(state, orderFor(state, 'construct'), tractor).ok,
    ).toBe(true);
  });
});

describe('SL-004 loader attachments exist and charge switch time', () => {
  function boundState() {
    const state = withLoader(baseState());
    const order = {
      ...orderFor(state, 'construct', constructEffect()),
      status: 'active' as const,
      machineId: LOADER_ID,
      operatorId: 'W-owner',
    };
    return {
      ...state,
      workOrders: [...state.workOrders, order],
      orderId: order.id,
    };
  }

  test('positive: a bucket to blade switch deducts 0.5 h and 4 km', () => {
    const boundBase = boundState();
    const staged = withOwnedAttachment(boundBase, 'skid_loader_blade');
    const switched = invoke(
      'configure_machine',
      staged,
      {
        machineId: LOADER_ID,
        attachmentId: 'skid_loader_blade',
        operation: 'construct',
      },
      { catalog },
    );
    expect(switched.code).toBe('OK');
    expect(dataOf(switched)['switchHours']).toBe(0.5);
    expect(dataOf(switched)['switchKm']).toBe(4);
    expect(dataOf(switched)['attachmentId']).toBe('skid_loader_blade');
    const bound = switched.state.workOrders.find(
      (order) => order.id === boundBase.orderId,
    );
    expect(bound?.switchHoursPending).toBe(0.5);
    expect(bound?.totalDistanceKm).toBe(
      (staged.workOrders.find((order) => order.id === boundBase.orderId)
        ?.totalDistanceKm ?? 0) + 4,
    );
    expect(
      switched.state.machinery.machines.find(
        (machine) => machine.machineId === LOADER_ID,
      )?.attachmentId,
    ).toBe('skid_loader_blade');
  });

  test('negative: unknown or non-construct attachments are refused', () => {
    const staged = boundState();
    const unknown = invoke(
      'configure_machine',
      staged,
      { machineId: LOADER_ID, attachmentId: 'not-an-attachment' },
      { catalog },
    );
    expect(unknown.code).toBe('UNKNOWN_MACHINE');
    expect(unknown.state).toBe(staged);

    const wrong = invoke(
      'configure_machine',
      staged,
      {
        machineId: LOADER_ID,
        attachmentId: 'planter_8row',
        operation: 'construct',
      },
      { catalog },
    );
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(wrong.state).toBe(staged);
  });

  test('negative: a yard-only switch posts no hours', () => {
    const state = withOwnedAttachment(
      withLoader(baseState()),
      'skid_loader_forks',
    );
    const preview = invoke(
      'configure_machine',
      state,
      {
        machineId: LOADER_ID,
        attachmentId: 'skid_loader_forks',
        operation: 'construct',
      },
      { catalog },
    );
    expect(preview.code).toBe('OK');
    expect(dataOf(preview)['plannedOnly']).toBe(true);
    expect(
      preview.state.workOrders.every(
        (order) => order.switchHoursPending === undefined,
      ),
    ).toBe(true);
  });
});

describe('SL-008 operation compatibility is derived from the live order', () => {
  test('positive: a construct-capable bucket binds to a live construct order', () => {
    const state = withOwnedAttachment(
      withLoader(baseState()),
      'skid_loader_bucket',
    );
    const live = {
      ...orderFor(state, 'construct', constructEffect()),
      status: 'active' as const,
      machineId: LOADER_ID,
      operatorId: 'W-owner',
    };
    const result = invoke(
      'configure_machine',
      { ...state, workOrders: [live] },
      { machineId: LOADER_ID, attachmentId: 'skid_loader_bucket' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['attachmentId']).toBe('skid_loader_bucket');
  });

  test('negative: omitting operation cannot stamp a mismatched implement', () => {
    const state = withLoader(baseState());
    const live = {
      ...orderFor(state, 'construct', constructEffect()),
      status: 'active' as const,
      machineId: LOADER_ID,
      operatorId: 'W-owner',
    };
    const result = invoke(
      'configure_machine',
      { ...state, workOrders: [live] },
      { machineId: LOADER_ID, attachmentId: 'planter_8row' },
      { catalog },
    );
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(result.state.workOrders[0]?.configuredAttachmentId).toBeUndefined();
  });
});

describe('SL-009 cold start is a distinct pre-dispatch refusal', () => {
  test('positive: summer diesel in a freeze is refused, winter diesel activates', () => {
    const state = withLoader(baseState(), { winterDiesel: false });
    const staged = {
      ...state,
      clock: { ...state.clock, day: 10 },
      fields: state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: -5 },
      })),
    };
    const order = orderFor(staged, 'construct', constructEffect());
    const loader = staged.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    const refused = machineCapabilityVerdict(
      staged,
      order,
      loader,
      catalogView,
    );
    expect(refused.code).toBe('COLD_START_REFUSED');
    expect(refused.data.enablingTool).toBe('refuel');
    expect(isKnownToolCode(refused.code)).toBe(true);
    const winter = { ...loader, winterDiesel: true };
    expect(
      machineCapabilityVerdict(staged, order, winter, catalogView).ok,
    ).toBe(true);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
  });

  test('negative: a laid-up loader keeps its earlier gate and state stays pure', () => {
    const state = withLoader(baseState(), {
      winterDiesel: false,
      laidUp: true,
      layUpYearIndex: baseState().clock.yearIndex,
    });
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    const verdict = machineCapabilityVerdict(
      { ...state, clock: { ...state.clock, day: 10 } },
      orderFor(state, 'construct', constructEffect()),
      loader,
      catalogView,
    );
    expect(verdict.code).toBe('MACHINE_LAID_UP');
  });
});

describe('SL-010 an empty tank refuses before any progress', () => {
  test('positive: a reserve-only tank is refused and a refuelled one activates', () => {
    const state = withLoader(baseState(), { fuelTankL: 5 });
    const order = orderFor(state, 'construct', constructEffect());
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    const refused = machineCapabilityVerdict(state, order, loader, catalogView);
    expect(refused.code).toBe('FUEL_EMPTY');
    expect(refused.data.enablingTool).toBe('refuel');
    expect(isKnownToolCode(refused.code)).toBe(true);
    const filled = { ...loader, fuelTankL: 70 };
    expect(machineCapabilityVerdict(state, order, filled, catalogView).ok).toBe(
      true,
    );
  });

  test('negative: a machine without a tank seam keeps its legacy behaviour', () => {
    const state = withLoader(baseState());
    const order = orderFor(state, 'construct', constructEffect());
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    const { fuelTankL: _fuel, ...untanked } = loader as unknown as Record<
      string,
      unknown
    >;
    expect(
      machineCapabilityVerdict(state, order, untanked as never, catalogView).ok,
    ).toBe(true);
  });
});

describe('SL-006 yard repair cannot skip crew accounting', () => {
  function damagedLoader(): FarmState {
    const state = withLoader(baseState(), { condition: 50 });
    return state;
  }

  test('positive: an omitted worker records four owner hours', () => {
    const state = damagedLoader();
    const repaired = invoke('repair_machine', state, {
      machineId: LOADER_ID,
      vendor: 'yard',
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    const data = dataOf(repaired)['labour'] as Record<string, unknown>;
    expect(data['hours']).toBe(4);
    expect(repaired.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(4);
    expect(
      repaired.state.inventory.some(
        (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
      ),
    ).toBe(false);
  });

  test('negative: a low-skill hired worker is refused without touching state', () => {
    const state = damagedLoader();
    const staged: FarmState = {
      ...state,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-LOW',
            role: 'general',
            skill: 0.4,
            hourlyWageCents: 1_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const refused = invoke('repair_machine', staged, {
      machineId: LOADER_ID,
      vendor: 'yard',
      conditionGain: 20,
      workerId: 'W-LOW',
    });
    expect(refused.code).toBe('INSUFFICIENT_SKILL');
    expect(refused.state).toBe(staged);
  });
});

describe('already-applied guards stay live', () => {
  test('SL-005 leased kit is stamped and cannot be sold or auctioned', () => {
    const state = baseState();
    const leased = invoke(
      'lease_machine',
      state,
      { equipmentId: 'skid_loader', machineId: 'M-SL-LEASE' },
      { catalog },
    );
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const machine = leased.state.machinery.machines.find(
      (candidate) => candidate.machineId === leaseId,
    );
    expect(machine?.leased).toBe(true);
    expect(machine?.resaleValueCents).toBe(0);
    const listed = invoke(
      'list_machine_auction',
      leased.state,
      { machineId: leaseId },
      { catalog },
    );
    expect(listed.code).toBe('LEASED_MACHINE');
    const sold = invoke(
      'sell_machine',
      leased.state,
      { machineId: leaseId },
      { catalog },
    );
    expect(sold.code).toBe('LEASED_MACHINE');
    expect(sold.state).toBe(leased.state);
  });

  test('SL-007 a used unit mints the canonical resale basis, not condition scaling', () => {
    const state = baseState();
    const bought = invoke(
      'buy_machine',
      state,
      { equipmentId: 'skid_loader', used: true },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const mintedId = String(dataOf(bought)['machineId']);
    const machine = bought.state.machinery.machines.find(
      (candidate) => candidate.machineId === mintedId,
    );
    if (machine === undefined) throw new Error('missing used loader');
    expect(machine.resaleValueCents).toBeLessThan(913_500);
    expect(machine.resaleValueCents).toBe(
      realisticResaleValueCents(machine, machine.condition),
    );
    expect(dataOf(bought)['purchasePriceCents']).toBe(1_575_000);
  });

  test('SL-011 the 500 km service interval is reachable in standard', () => {
    const state = withLoader(baseState());
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === LOADER_ID,
    );
    if (loader === undefined) throw new Error('missing loader');
    expect(
      machineServiceOverdue({ ...loader, engineHours: 10, odometerKm: 499 }),
    ).toBe(false);
    expect(
      machineServiceOverdue({ ...loader, engineHours: 10, odometerKm: 500 }),
    ).toBe(true);
  });

  test('SL-012 the schema admits a structure target and codes are registered', () => {
    expect(fallbackArgKeysFor('start_work_order')).toContain('structureId');
    expect(fallbackArgKeysFor('start_work_order')).toContain('structure_id');
    expect(isKnownToolCode('COLD_START_REFUSED')).toBe(true);
    expect(isKnownToolCode('FUEL_EMPTY')).toBe(true);
    expect(isKnownToolCode('PRECONDITION_FAILED')).toBe(true);
    expect(CONSTRUCT_CONDITION_GAIN_PCT).toBe(10);
  });
});
