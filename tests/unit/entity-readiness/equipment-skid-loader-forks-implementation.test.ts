/**
 * Implementation regressions for the skid-loader forks entity-readiness
 * findings: F-SLF-01..08.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { constructAttachmentGate } from '../../../src/farmbench/engine/application-constraints.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  applyStructureConstruction,
  CONSTRUCT_CONDITION_GAIN_PCT,
  STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-skid-loader-forks]]
const catalog = await loadCatalogBundle();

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
          winterDiesel: true,
          ...patch,
        } as never,
      ],
    },
  };
}

describe('F-SLF-03 observation publishes attachment, service clock and next tool', () => {
  test('positive: an owned loader bound to forks shows hours, attachment and configure', () => {
    const state = addMachine(baseState(), 'M-LOADER', 'skid_loader', {
      fuelTankL: 70,
      engineHours: 12,
      attachmentId: 'skid_loader_forks',
      configure: { attachmentId: 'skid_loader_forks' },
    });
    const observation = buildObservation(state, { seed: 'slf-03' }) as {
      infrastructure?: {
        machines?: Record<string, unknown>[];
      };
    };
    const row = observation.infrastructure?.machines?.find(
      (machine) => machine['machineId'] === 'M-LOADER',
    );
    if (row === undefined) throw new Error('missing observation machine');
    expect(row['engineHours']).toBe(12);
    expect(row['hoursUntilService']).toBe(88);
    expect(row['attachmentId']).toBe('skid_loader_forks');
    expect(row['configure']).toEqual({ attachmentId: 'skid_loader_forks' });
    expect(row['enablingTool']).toBeUndefined();
  });

  test('negative: service-due, laid-up and dry machines point at their next tool', () => {
    const base = addMachine(baseState(), 'M-LOADER', 'skid_loader', {
      fuelTankL: 70,
    });
    const due = addMachine(base, 'M-DUE', 'skid_loader', {
      engineHours: 200,
      lastServiceEngineHours: 0,
    });
    const laidUp = addMachine(due, 'M-LAID', 'skid_loader', {
      laidUp: true,
    });
    const dry = addMachine(laidUp, 'M-DRY', 'skid_loader', {
      fuelTankL: 0,
    });
    const dryBroken = addMachine(dry, 'M-BROKEN', 'skid_loader', {
      condition: 20,
    });
    const rows =
      (
        buildObservation(dryBroken, { seed: 'slf-03-neg' }) as {
          infrastructure?: { machines?: Record<string, unknown>[] };
        }
      ).infrastructure?.machines ?? [];
    const byId = (id: string) =>
      rows.find((machine) => machine['machineId'] === id);
    expect(byId('M-DUE')?.['enablingTool']).toBe('schedule_maintenance');
    expect(byId('M-LAID')?.['enablingTool']).toBe('unlay_machine');
    expect(byId('M-DRY')?.['enablingTool']).toBe('refuel');
    expect(byId('M-BROKEN')?.['enablingTool']).toBe('repair_machine');
    expect(byId('M-LOADER')?.['enablingTool']).toBeUndefined();
  });
});

describe('F-SLF-04 forks acquire without a phantom tank', () => {
  test('positive: buying forks stamps no fuel tank, buying the loader stamps 70 L', () => {
    const state = baseState();
    const forks = invoke(
      'buy_machine',
      state,
      { equipmentId: 'skid_loader_forks' },
      { catalog },
    );
    expect(forks.code).toBe('OK');
    const forksId = String(dataOf(forks)['machineId']);
    const forksMachine = forks.state.machinery.machines.find(
      (machine) => machine.machineId === forksId,
    );
    expect(forksMachine?.fuelTankL).toBeUndefined();
    expect(forksMachine?.fuelCapacityL).toBeUndefined();
    const loader = invoke(
      'buy_machine',
      state,
      { equipmentId: 'skid_loader' },
      { catalog },
    );
    expect(loader.code).toBe('OK');
    const loaderId = String(dataOf(loader)['machineId']);
    const loaderMachine = loader.state.machinery.machines.find(
      (machine) => machine.machineId === loaderId,
    );
    expect(loaderMachine?.fuelTankL).toBe(70);
  });

  test('negative: a tankless forks unit is not independently refuelable', () => {
    const state = addMachine(baseState(), 'M-FORKS', 'skid_loader_forks');
    const refused = invoke(
      'refuel',
      state,
      { machineId: 'M-FORKS', litres: 10 },
      { catalog },
    );
    expect(refused.code).not.toBe('OK');
  });
});

describe('F-SLF-05 repeated construct year cap is reported, not silent', () => {
  function orderFor(structureId: string, workOrderId: string) {
    return {
      id: workOrderId,
      operation: 'construct',
      fieldId: 'F-001',
      acres: 40,
      machineId: 'M-LOADER',
      lastMachineId: 'M-LOADER',
      effectData: {
        kind: 'construct_structure',
        structureId,
        conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      },
    } as never;
  }

  test('positive: a construct beyond the annual cap emits a coded notice', () => {
    const state = baseState();
    const structureId = 'barn';
    let next: State = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === structureId
          ? { ...structure, condition: 10 }
          : structure,
      ),
    };
    const first = applyFieldOperationCompletion(
      next,
      orderFor(structureId, 'WO-SLF05-1'),
      next.clock,
    );
    expect(
      first.notices.some((notice) => notice.code === 'CONSTRUCT_ALREADY_APPLIED_THIS_YEAR'),
    ).toBe(false);
    expect(
      first.structures.find((item) => item.id === structureId)?.condition,
    ).toBeGreaterThan(10);
    let after = first;
    for (let i = 2; i <= 10; i += 1) {
      after = applyFieldOperationCompletion(
        after,
        orderFor(structureId, `WO-SLF05-${i}`),
        after.clock,
      );
    }
    const capped = applyFieldOperationCompletion(
      after,
      orderFor(structureId, 'WO-SLF05-CAP'),
      after.clock,
    );
    const notice = capped.notices.find(
      (entry) => entry.code === 'CONSTRUCT_ALREADY_APPLIED_THIS_YEAR',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('end_day');
    expect(
      capped.structures.find((item) => item.id === structureId)?.condition,
    ).toBe(
      Math.min(
        100,
        10 + STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT,
      ),
    );
  });

  test('negative: the same work order id remains idempotent', () => {
    const state = baseState();
    const seeded = applyStructureConstruction(state, {
      structureId: 'barn',
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      acres: 40,
      machineId: 'M-LOADER',
      workOrderId: 'WO-SLF05-IDEMP',
      clock: state.clock,
    });
    const order = orderFor('barn', 'WO-SLF05-IDEMP');
    const repeated = applyFieldOperationCompletion(
      seeded.state,
      order,
      state.clock,
    );
    expect(
      repeated.notices.some(
        (entry) => entry.code === 'CONSTRUCT_ALREADY_APPLIED_THIS_YEAR',
      ),
    ).toBe(false);
    expect(
      repeated.structures.find((item) => item.id === 'barn')?.condition,
    ).toBe(seeded.state.structures.find((item) => item.id === 'barn')?.condition);
  });
});

describe('F-SLF-06 status names fuel burn, not pump rate', () => {
  test('positive: loader status publishes fuelBurnLPerHour and no pump alias', () => {
    const state = addMachine(baseState(), 'M-LOADER', 'skid_loader');
    const result = invoke('get_machinery_status', state, {}, { catalog });
    expect(result.code).toBe('OK');
    const rows = dataOf(result)['machines'] as Record<string, unknown>[];
    const row = rows.find((machine) => machine['machineId'] === 'M-LOADER');
    expect(row?.['fuelBurnLPerHour']).toBe(5);
    expect(row?.['pumpRateLPerHour']).toBeUndefined();
  });

  test('negative: an irrigation pivot keeps the pump rate alias', () => {
    const state = addMachine(baseState(), 'M-PIVOT', 'irrigation_pivot');
    const result = invoke('get_machinery_status', state, {}, { catalog });
    const rows = dataOf(result)['machines'] as Record<string, unknown>[];
    const row = rows.find((machine) => machine['machineId'] === 'M-PIVOT');
    expect(row?.['fuelBurnLPerHour']).toBe(12);
    expect(row?.['pumpRateLPerHour']).toBe(12);
  });
});

describe('F-SLF-07 construct suitability reads the catalog authority', () => {
  test('positive: a caller-supplied catalog suitability list overrides the table', () => {
    const allowed = constructAttachmentGate({
      attachmentId: 'skid_loader_forks',
      subTask: 'grade',
      suitableConstructTasks: ['grade'],
    });
    expect(allowed.allowed).toBe(true);
  });

  test('negative: a catalog list without the sub-task refuses it', () => {
    const refused = constructAttachmentGate({
      attachmentId: 'skid_loader_forks',
      subTask: 'lift',
      suitableConstructTasks: ['grade'],
    });
    expect(refused.allowed).toBe(false);
    expect(refused.code).toBe('WRONG_ATTACHMENT');
  });
});

describe('F-SLF-08 buy_machine closed schema admits recommendationId', () => {
  test('positive: schema validates recommendationId and the handler consumes it', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('missing buy_machine');
    const properties = Object.keys(tool.inputSchema?.properties ?? {});
    expect(properties).toContain('recommendationId');
    const validation = validateToolArgs(tool, {
      equipmentId: 'skid_loader_forks',
      recommendationId: 'advice:missing',
    });
    expect(validation.ok).toBe(true);
    const invoked = invoke(
      'buy_machine',
      baseState(),
      {
        equipmentId: 'skid_loader_forks',
        recommendationId: 'advice:missing',
      },
      { catalog },
    );
    expect(invoked.code).toBe('UNKNOWN_ID');
    expect(dataOf(invoked)['recommendationId']).toBe('advice:missing');
  });

  test('negative: an unknown extra argument is still rejected', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('missing buy_machine');
    const validation = validateToolArgs(tool, {
      equipmentId: 'skid_loader_forks',
      mysteryKey: 1,
    });
    expect(validation.ok).toBe(false);
  });
});
