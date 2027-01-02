/**
 * Implementation regressions for the skid-loader entity-readiness findings:
 * F-01 (attachment detach on sale), F-02 (tyre calibration fuel uplift),
 * F-03 (construction contractor fallback), F-04 (auction age / downtime docs),
 * F-05 (multi-job construct cap) and F-06 (attachment ownership at booking).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import {
  applyStructureConstruction,
  CONSTRUCT_CONDITION_GAIN_PCT,
  STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE,
  STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT,
  structureConstructConditionGainPct,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyMachineWear,
  repairDowntimeDays,
} from '../../../src/farmbench/engine/machinery.ts';
import { workOrderFuelBurnL } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT } from '../../../src/farmbench/engine/transaction-friction.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-skid-loader]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

type State = ReturnType<typeof buildStartingState>;

function baseState(): State {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: State,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const entry: ToolDefinition | undefined = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, context);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

function addMachine(
  state: State,
  machineId: string,
  equipmentId: string,
  patch: Record<string, unknown> = {},
): State {
  return {
    ...state,
    finance: { ...state.finance, cashCents: 50_000_000 },
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId,
          equipmentId,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          resaleValueCents: 100_000,
          fullConditionValueCents: 100_000,
          fuelTankL: 70,
          winterDiesel: true,
          ...patch,
        } as never,
      ],
    },
  };
}

describe('F-01 sold attachment is detached from its power unit', () => {
  function configured(): State {
    const state = addMachine(
      addMachine(baseState(), 'M-LOADER', 'skid_loader'),
      'M-BUCKET',
      'skid_loader_bucket',
    );
    const configuredResult = invoke(
      'configure_machine',
      state,
      {
        machineId: 'M-LOADER',
        attachmentId: 'M-BUCKET',
        operation: 'construct',
      },
      { catalog },
    );
    expect(configuredResult.code).toBe('OK');
    return configuredResult.state;
  }

  test('positive: sell_machine clears the equipment-id attachment stamp', () => {
    const state = configured();
    const sold = invoke('sell_machine', state, { machineId: 'M-BUCKET' }, {
      catalog,
    });
    expect(sold.code).toBe('OK');
    const loader = sold.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    expect(loader?.attachmentId).toBeUndefined();
    expect(loader?.configure?.attachmentId).toBeUndefined();
    const verdict = machineCapabilityVerdict(
      state,
      {
        id: 'WO-DETACH-1',
        operation: 'construct',
        fieldId: 'F-001',
        acres: 1,
        status: 'queued',
        effectData: {
          kind: 'construct_structure',
          structureId: 'grain_bin_hopper',
          requiredAttachmentId: 'skid_loader_bucket',
        },
      } as never,
      loader!,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('positive: settle_machine_auction clears the attachment binding', () => {
    const listed = invoke(
      'list_machine_auction',
      configured(),
      { machineId: 'M-BUCKET' },
      { catalog, seed: 'sl-f01-auction' },
    );
    expect(listed.code).toBe('OK');
    const listingId = (dataOf(listed)['listing'] as { id?: string } | undefined)
      ?.id;
    if (listingId === undefined) throw new Error('missing listing id');
    const settled = invoke(
      'settle_machine_auction',
      listed.state,
      { listingId },
      { catalog, seed: 'sl-f01-auction' },
    );
    expect(settled.code).toBe('OK');
    const loader = settled.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    expect(loader?.attachmentId).toBeUndefined();
    expect(loader?.configure?.attachmentId).toBeUndefined();
  });

  test('negative: keeping the bucket keeps the binding', () => {
    const state = configured();
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    expect(loader?.attachmentId).toBe('skid_loader_bucket');
    const verdict = machineCapabilityVerdict(
      state,
      {
        id: 'WO-DETACH-2',
        operation: 'construct',
        fieldId: 'F-001',
        acres: 1,
        status: 'queued',
        effectData: {
          kind: 'construct_structure',
          structureId: 'grain_bin_hopper',
          requiredAttachmentId: 'skid_loader_bucket',
        },
      } as never,
      loader!,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });
});

describe('F-02 overdue tyre calibration raises fuel burn', () => {
  function loaderWithTyres(tyreDay: number): State {
    return addMachine(baseState(), 'M-LOADER', 'skid_loader', {
      calibrationDays: { tyres: tyreDay },
    });
  }

  test('positive: an overdue tyres stamp burns more fuel than a fresh one', () => {
    const state = baseState();
    const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const fresh = loaderWithTyres(nowOrdinal);
    const overdue = addMachine(baseState(), 'M-LOADER', 'skid_loader', {
      calibrationDays: {},
    });
    const freshBurn = workOrderFuelBurnL({
      state: fresh,
      machineId: 'M-LOADER',
      operation: 'construct',
      hours: 2,
      clock: fresh.clock,
      seed: 'sl-f02',
    });
    const overdueBurn = workOrderFuelBurnL({
      state: overdue,
      machineId: 'M-LOADER',
      operation: 'construct',
      hours: 2,
      clock: overdue.clock,
      seed: 'sl-f02',
    });
    expect(freshBurn).toBeGreaterThan(0);
    expect(overdueBurn).toBeGreaterThan(freshBurn);
  });

  test('negative: a fresh tyres stamp leaves the baseline burn unchanged', () => {
    const state = baseState();
    const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const fresh = loaderWithTyres(nowOrdinal);
    const freshBurn = workOrderFuelBurnL({
      state: fresh,
      machineId: 'M-LOADER',
      operation: 'construct',
      hours: 2,
      clock: fresh.clock,
      seed: 'sl-f02',
    });
    const stateWithStamp = loaderWithTyres(nowOrdinal);
    const stampedBurn = workOrderFuelBurnL({
      state: stateWithStamp,
      machineId: 'M-LOADER',
      operation: 'construct',
      hours: 2,
      clock: stateWithStamp.clock,
      seed: 'sl-f02',
    });
    expect(freshBurn).toBe(stampedBurn);
  });
});

describe('F-03 hire_contractor restores a structure without a loader', () => {
  test('positive: a construct hire raises the structure condition', () => {
    const state = baseState();
    expect(
      state.machinery.machines.some(
        (machine) => machine.equipmentId === 'skid_loader',
      ),
    ).toBe(false);
    const structureId = state.structures[0]?.id ?? 'barn';
    const before = state.structures.find((item) => item.id === structureId);
    if (before === undefined) throw new Error('missing structure');
    const hired = invoke(
      'hire_contractor',
      state,
      { service: 'construct', structureId },
      { catalog, seed: 'sl-f03' },
    );
    expect(hired.code).toBe('OK');
    const after = hired.state.structures.find((item) => item.id === structureId);
    expect(after?.condition).toBeGreaterThan(before.condition);
  });

  test('positive: a booked construct window settles in the Night pass', () => {
    const state = baseState();
    const structureId = state.structures[0]?.id ?? 'barn';
    const seeded = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === structureId ? { ...structure, condition: 10 } : structure,
      ),
    };
    const hired = invoke(
      'hire_contractor',
      seeded,
      { service: 'construct', structureId, startDay: 10, endDay: 14, bookOnly: true },
      { catalog, seed: 'sl-f03b' },
    );
    expect(hired.code).toBe('OK');
    const bookingId = dataOf(hired)['bookingId'] as string;
    const nightClock = clockAtTick(
      (seeded.clock.yearIndex * 365 + 10 - 1) * 4 + PHASES.indexOf('night'),
    );
    const settled = settleDueContractorBookings(
      { ...hired.state, clock: nightClock },
      nightClock,
      'sl-f03b',
      {},
    );
    const after = settled.structures.find((item) => item.id === structureId);
    expect(after?.condition).toBeGreaterThan(10);
    expect(settled.scheduled.some((item) => item.id === bookingId)).toBe(false);
  });

  test('negative: an unknown service is still refused', () => {
    const state = baseState();
    const structureId = state.structures[0]?.id ?? 'barn';
    const refused = invoke(
      'hire_contractor',
      state,
      { service: 'not_a_service', structureId },
      { catalog, seed: 'sl-f03' },
    );
    expect(refused.code).toBe('UNKNOWN_SERVICE');
    expect(refused.state).toBe(state);
  });
});

describe('F-04 auction ageing and downtime documentation drift', () => {
  test('positive: published appraisal age rate is the live 5%/yr constant', () => {
    expect(APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT).toBe(0.05);
  });

  test('positive: breakdown downtime keys off the live condition band', () => {
    const wrecked = repairDowntimeDays({
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer',
      breakdownCondition: 10,
    });
    const healthy = repairDowntimeDays({
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer',
      breakdownCondition: 60,
    });
    expect(wrecked).toBe(5);
    expect(healthy).toBe(2);
  });
});

describe('F-05 construct jobs are capped per structure per crop year', () => {
  test('positive: repeated jobs restore a failed bin up to the annual cap', () => {
    const state = baseState();
    const structureId = 'grain_bin_hopper';
    let next = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === structureId
          ? { ...structure, condition: 10 }
          : structure,
      ),
    };
    for (let i = 0; i < 10; i += 1) {
      next = applyStructureConstruction(next, {
        structureId,
        conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
        machineId: 'M-LOADER',
        workOrderId: `WO-F05-${i}`,
        clock: next.clock,
      }).state;
    }
    const after = next.structures.find((item) => item.id === structureId);
    expect(after?.condition).toBe(10 + STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT);
  });

  test('negative: the same work order cannot apply twice', () => {
    const state = baseState();
    const structureId = 'grain_bin_hopper';
    const seeded = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === structureId
          ? { ...structure, condition: 10 }
          : structure,
      ),
    };
    const once = applyStructureConstruction(seeded, {
      structureId,
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      machineId: 'M-LOADER',
      workOrderId: 'WO-F05-DUP',
      clock: seeded.clock,
    });
    const twice = applyStructureConstruction(once.state, {
      structureId,
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      machineId: 'M-LOADER',
      workOrderId: 'WO-F05-DUP',
      clock: seeded.clock,
    });
    expect(once.applied).toBe(true);
    expect(twice.applied).toBe(false);
  });
});

describe('F-06 requiredAttachmentId is ownership-checked at booking', () => {
  test('positive: an unowned requiredAttachmentId is refused', () => {
    const state = baseState();
    const refused = createOperationWorkOrder(
      state,
      'construct',
      {
        fieldId: 'F-001',
        structureId: 'grain_bin_hopper',
        requiredAttachmentId: 'ghost_bucket',
      },
    );
    expect(refused.code).toBe('UNKNOWN_MACHINE');
    expect(refused.state).toBe(state);
  });

  test('negative: an owned requiredAttachmentId still books', () => {
    const state = addMachine(baseState(), 'M-BUCKET', 'skid_loader_bucket');
    const created = createOperationWorkOrder(
      state,
      'construct',
      {
        fieldId: 'F-001',
        structureId: 'grain_bin_hopper',
        requiredAttachmentId: 'M-BUCKET',
      },
    );
    expect(created.code).toBe('OK');
    const order = created.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({
      kind: 'construct_structure',
      requiredAttachmentId: 'M-BUCKET',
    });
  });
});

describe('EQ-C1 construct condition gain is priced from worked acres', () => {
  test('positive: a 1-acre construct restores the per-acre gain and moves NAV by the same ratio', () => {
    const state = baseState();
    const structure = state.structures.find((item) => item.id === 'barn');
    if (structure === undefined) throw new Error('missing barn');
    const small = applyStructureConstruction(state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 1,
      machineId: 'M-LOADER',
      workOrderId: 'WO-EQC1-1',
      clock: state.clock,
    });
    expect(small.applied).toBe(true);
    expect(small.conditionGainApplied).toBeCloseTo(
      STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE,
      5,
    );
    expect(small.conditionGainApplied).toBeLessThan(
      CONSTRUCT_CONDITION_GAIN_PCT,
    );
    const full = applyStructureConstruction(state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 40,
      machineId: 'M-LOADER',
      workOrderId: 'WO-EQC1-40',
      clock: state.clock,
    });
    expect(full.conditionGainApplied).toBe(CONSTRUCT_CONDITION_GAIN_PCT);
    expect(small.resaleUpliftCents).toBeGreaterThan(0);
    expect(small.resaleUpliftCents / full.resaleUpliftCents).toBeCloseTo(
      1 / 40,
      3,
    );
  });

  test('negative: a 40-acre job cannot exceed the annual cap and a caller gain changes nothing', () => {
    const base = baseState();
    const seeded = {
      ...base,
      structures: base.structures.map((structure) =>
        structure.id === 'barn' ? { ...structure, condition: 20 } : structure,
      ),
    };
    let next = seeded;
    for (let order = 1; order <= 10; order += 1) {
      next = applyStructureConstruction(next, {
        structureId: 'barn',
        conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
        acres: 40,
        machineId: 'M-LOADER',
        workOrderId: `WO-EQC1-CAP-${order}`,
        clock: next.clock,
      }).state;
    }
    const barn = next.structures.find((item) => item.id === 'barn');
    expect(barn?.condition).toBe(20 + STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT);
    const state = base;
    const created = createOperationWorkOrder(
      state,
      'construct',
      {
        fieldId: 'F-001',
        structureId: 'barn',
        conditionGain: 400,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    expect(dataOf(created)['ignoredArgs']).toContain('conditionGain');
    const order = created.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({
      kind: 'construct_structure',
      conditionGain: structureConstructConditionGainPct(40),
    });
  });
});

describe('BLF-H1 loader construct suitability/overload is live on the public path', () => {
  function loaderWithForkState(): State {
    return addMachine(
      addMachine(baseState(), 'M-LOADER', 'skid_loader'),
      'M-FORKS',
      'skid_loader_forks',
    );
  }

  test('positive: a grade order bound to forks is refused WRONG_ATTACHMENT', () => {
    const state = loaderWithForkState();
    const created = createOperationWorkOrder(
      state,
      'construct',
      { fieldId: 'F-001', structureId: 'barn', subTask: 'grade' },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    const order = created.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({ subTask: 'grade' });
    const configured = invoke(
      'configure_machine',
      state,
      {
        machineId: 'M-LOADER',
        attachmentId: 'skid_loader_forks',
        operation: 'construct',
      },
      { catalog },
    );
    expect(configured.code).toBe('OK');
    const loader = configured.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    if (loader === undefined) throw new Error('missing loader');
    if (order === undefined) throw new Error('missing order');
    const verdict = machineCapabilityVerdict(
      configured.state,
      order,
      loader,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('WRONG_ATTACHMENT');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });

  test('negative: a booked load above the blade rating is refused LOADER_OVERLOAD', () => {
    const state = addMachine(
      addMachine(baseState(), 'M-LOADER', 'skid_loader'),
      'M-BLADE',
      'skid_loader_blade',
    );
    const created = createOperationWorkOrder(
      state,
      'construct',
      {
        fieldId: 'F-001',
        structureId: 'barn',
        subTask: 'grade',
        actualLoadT: 2.0,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    const order = created.state.workOrders.at(-1);
    expect(order?.actualLoadT).toBe(2.0);
    const configured = invoke(
      'configure_machine',
      state,
      {
        machineId: 'M-LOADER',
        attachmentId: 'skid_loader_blade',
        operation: 'construct',
      },
      { catalog },
    );
    expect(configured.code).toBe('OK');
    const loader = configured.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    if (loader === undefined) throw new Error('missing loader');
    if (order === undefined) throw new Error('missing order');
    const verdict = machineCapabilityVerdict(
      configured.state,
      order,
      loader,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('LOADER_OVERLOAD');
  });

  test('negative: an overloaded lift adds the published wear uplift to applyMachineWear', () => {
    const machine = stateMachine('M-LOADER', 'skid_loader');
    const plain = applyMachineWear(machine, { hours: 2, wearFactor: 0.5 });
    const overloaded = applyMachineWear(machine, {
      hours: 2,
      wearFactor: 0.5,
      loadT: 1.5,
      ratedLoadT: 1.2,
    });
    expect(overloaded.condition).toBeLessThan(plain.condition);
  });
});

function stateMachine(machineId: string, equipmentId: string): never {
  return {
    machineId,
    equipmentId,
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 100_000,
    fullConditionValueCents: 100_000,
    fuelTankL: 70,
    winterDiesel: true,
  } as never;
}

describe('BLF-02 configure_machine admits sub_task and actual_load_t', () => {
  test('positive: the provider schema advertises the loader construct keys', () => {
    const tool = findTool('configure_machine');
    const schema = tool?.inputSchema as {
      properties?: Record<string, unknown>;
    };
    expect(schema.properties?.['subTask']).toBeDefined();
    expect(schema.properties?.['sub_task']).toBeDefined();
    expect(schema.properties?.['actualLoadT']).toBeDefined();
    expect(schema.properties?.['actual_load_t']).toBeDefined();
  });

  test('negative: a sub_task call reaches the gate and refuses forks for grade', () => {
    const state = addMachine(
      addMachine(baseState(), 'M-LOADER', 'skid_loader'),
      'M-FORKS',
      'skid_loader_forks',
    );
    const refused = invoke(
      'configure_machine',
      state,
      {
        machineId: 'M-LOADER',
        attachmentId: 'skid_loader_forks',
        subTask: 'grade',
      },
      { catalog },
    );
    expect(refused.code).toBe('WRONG_ATTACHMENT');
  });
});

describe('BLF-L1 requiredAttachmentId remedy is ownership-aware', () => {
  test('positive: an unowned required attachment returns buy_machine', () => {
    const state = addMachine(baseState(), 'M-LOADER', 'skid_loader');
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    if (loader === undefined) throw new Error('missing loader');
    const verdict = machineCapabilityVerdict(
      state,
      {
        id: 'WO-BLFL1-1',
        operation: 'construct',
        fieldId: 'F-001',
        acres: 1,
        status: 'queued',
        effectData: {
          kind: 'construct_structure',
          structureId: 'barn',
          requiredAttachmentId: 'skid_loader_bucket',
        },
      } as never,
      loader,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('buy_machine');
  });

  test('negative: an owned-but-unbound attachment returns configure_machine', () => {
    const state = addMachine(
      addMachine(baseState(), 'M-LOADER', 'skid_loader'),
      'M-BUCKET',
      'skid_loader_bucket',
    );
    const loader = state.machinery.machines.find(
      (machine) => machine.machineId === 'M-LOADER',
    );
    if (loader === undefined) throw new Error('missing loader');
    const verdict = machineCapabilityVerdict(
      state,
      {
        id: 'WO-BLFL1-2',
        operation: 'construct',
        fieldId: 'F-001',
        acres: 1,
        status: 'queued',
        effectData: {
          kind: 'construct_structure',
          structureId: 'barn',
          requiredAttachmentId: 'skid_loader_bucket',
        },
      } as never,
      loader,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });
});
