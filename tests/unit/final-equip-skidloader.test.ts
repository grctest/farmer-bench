/** Final equipment regressions: skid-loader construct gain and attachment scope. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { CONSTRUCT_CONDITION_GAIN_PCT } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { MachineState } from '../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#final-equip-skidloader]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

function baseState(): FarmState {
  return buildStartingState(catalog);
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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('construct condition gain is engine-authoritative', () => {
  test('a caller gain of 100 is echoed as ignored and the effect stores 10', () => {
    const state = baseState();
    const structureId = state.structures[0]?.id ?? 'barn';
    const result = createOperationWorkOrder(state, 'construct', {
      fieldId: 'F-001',
      structureId,
      conditionGain: 100,
    });
    expect(result.code).toBe('OK');
    const order = result.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({
      kind: 'construct_structure',
      structureId,
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
    });
    expect(dataOf(result)['ignoredArgs']).toContain('conditionGain');
  });

  test('no caller gain still stores the published 10-point gain', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'construct', {
      fieldId: 'F-001',
      structureId: state.structures[0]?.id ?? 'barn',
    });
    expect(result.state.workOrders.at(-1)?.effectData).toMatchObject({
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
    });
  });
});

describe('construct attachment scope is enforced at binding', () => {
  test('a bucket-scoped job refuses a bare skid loader', () => {
    const state = baseState();
    const order = {
      id: 'WO-ATTACH-1',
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
    const bare = machine('M-BARE', 'skid_loader');
    const verdict = machineCapabilityVerdict(state, order, bare, catalogView);
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.requiredAttachmentId).toBe('skid_loader_bucket');
    // The bucket is not owned yet, so the live remedy is acquisition, not a
    // configure_machine call the caller cannot satisfy.
    expect(verdict.data.enablingTool).toBe('buy_machine');
  });

  test('a bucket-scoped job refuses a bare bucket and binds a bucket on a skid loader', () => {
    const state = baseState();
    const bucket = machine('M-BUCKET', 'skid_loader_bucket');
    const bucketOrder = {
      id: 'WO-ATTACH-2',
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
    const bareVerdict = machineCapabilityVerdict(
      state,
      bucketOrder,
      bucket,
      catalogView,
    );
    expect(bareVerdict.ok).toBe(false);
    expect(bareVerdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(bareVerdict.data.enablingTool).toBe('configure_machine');
    const loader = {
      ...machine('M-LOADER', 'skid_loader'),
      attachmentId: 'skid_loader_bucket',
    } as MachineState;
    const match = machineCapabilityVerdict(
      state,
      bucketOrder,
      loader,
      catalogView,
    );
    expect(match.ok).toBe(true);
    const tractor = machine('M-TRACTOR', 'utility_tractor_75');
    const kindVerdict = machineCapabilityVerdict(
      state,
      {
        id: 'WO-ATTACH-3',
        operation: 'construct',
        fieldId: 'F-001',
        acres: 1,
        status: 'queued',
        effectData: {
          kind: 'construct_structure',
          structureId: 'grain_bin_hopper',
          attachmentKind: 'loader',
        },
      } as never,
      tractor,
      catalogView,
    );
    expect(kindVerdict.ok).toBe(false);
    expect(kindVerdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(kindVerdict.data.enablingTool).toBe('buy_machine');
  });
});

describe('configure_machine may pre-bind a single-capability loader attachment', () => {
  test('omitting operation stamps the pairing before any order exists', () => {
    const state = {
      ...baseState(),
      machinery: {
        machines: [
          ...baseState().machinery.machines,
          machine('M-LOADER', 'skid_loader'),
          machine('M-BUCKET', 'skid_loader_bucket'),
        ],
      },
    };
    const prebound = invoke(
      'configure_machine',
      state,
      { machineId: 'M-LOADER', attachmentId: 'skid_loader_bucket' },
      { catalog },
    );
    expect(prebound.code).toBe('OK');
    const loader = prebound.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-LOADER',
    );
    expect(loader?.attachmentId).toBe('skid_loader_bucket');
    const accepted = invoke(
      'configure_machine',
      state,
      {
        machineId: 'M-LOADER',
        attachmentId: 'skid_loader_bucket',
        operation: 'construct',
      },
      { catalog },
    );
    expect(accepted.code).toBe('OK');
    expect(dataOf(accepted)['switchHours']).toBe(0.5);
  });
});
