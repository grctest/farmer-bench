/** manage_manure provider schema surface and manure storage invariant guards. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertManureStorageMassConservation } from '../../../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  ignoredArgPolicyReport,
  validateToolArgs,
} from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#manure-schema-and-invariant]]
const FACILITY = 'MF-SCHEMA';
const HANDLER_ARG_KEYS = [
  'action',
  'verb',
  'facilityId',
  'kind',
  'capacityKg',
  'kg',
  'distanceKm',
  'feedstockKg',
  'windrowId',
  'fieldId',
] as const;

function manureTool(): ToolDefinition {
  const tool = findTool('manage_manure');
  if (tool === undefined) throw new Error('missing manage_manure');
  return tool;
}

function propertiesOf(
  schema: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const properties = schema?.['properties'];
  return typeof properties === 'object' && properties !== null
    ? (properties as Record<string, unknown>)
    : {};
}

describe('manage_manure provider schema', () => {
  test('is a closed hand-written schema containing every handler key', () => {
    const tool = manureTool();
    expect(tool.inputSchema).toBeDefined();
    expect(tool.inputSchemaGenerated).toBeUndefined();
    expect(tool.inputSchema?.['additionalProperties']).toBe(false);
    const provider = propertiesOf(tool.inputSchema);
    for (const key of HANDLER_ARG_KEYS) {
      expect(provider[key], `provider:${key}`).toBeDefined();
    }
    const validation = propertiesOf(tool.validationInputSchema);
    expect(validation['facility_id']).toBeDefined();
    expect(validation['windrow_id']).toBeDefined();
    expect(validation['field_id']).toBeDefined();
  });

  test('keeps the ignored-argument policy clean', () => {
    const row = ignoredArgPolicyReport().find(
      (candidate) => candidate.tool === 'manage_manure',
    );
    expect(row).toBeDefined();
    expect(row?.unclassifiedArgs).toEqual([]);
    expect(row?.unsupportedArgs).toEqual([]);
  });

  test('rejects unknown keys and malformed action arguments', () => {
    const tool = manureTool();
    expect(
      validateToolArgs(tool, { action: 'status', not_a_manure_arg: 1 }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(tool, {
        action: 'register',
        facilityId: FACILITY,
        kind: 'pond',
        capacityKg: 1_000,
      }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(tool, {
        action: 'register',
        facilityId: FACILITY,
        kind: 'pit',
      }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(tool, { action: 'haul', facilityId: FACILITY, kg: 1.5 })
        .ok,
    ).toBe(false);
    expect(validateToolArgs(tool, { action: 'status' }).ok).toBe(true);
    expect(
      validateToolArgs(tool, {
        verb: 'turn',
        windrow_id: 'COMPOST-0-1-0',
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        action: 'register',
        facility_id: FACILITY,
        kind: 'pit',
        capacity_kg: 1_000,
      }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { action: 'status', dry_run: true }).ok).toBe(
      true,
    );
  });

  test('register, haul, pile and apply run from declared args', async () => {
    const run = await createRun({ seed: 'manure-schema-sequence' });
    const session = createSession(run);

    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: FACILITY,
      kind: 'pit',
      capacityKg: 50_000,
    });
    expect(registered.code).toBe('OK');

    const storage = session.run.state.extendedSystems?.manureStorage;
    if (storage === undefined) throw new Error('missing manure storage');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          manureStorage: {
            ...storage,
            facilities: storage.facilities.map((facility) => ({
              ...facility,
              levelKg: 10_000,
            })),
            massLedger: {
              filledKg: 10_000,
              appliedKg: 0,
              hauledKg: 0,
              windrowFeedKg: 0,
              clampLossKg: 0,
            },
          },
        },
      },
    };

    const hauled = await invokeTool(session, 'manage_manure', {
      action: 'haul',
      facilityId: FACILITY,
      kg: 1_000,
      distanceKm: 5,
    });
    expect(hauled.code).toBe('OK');

    const piled = await invokeTool(session, 'manage_manure', {
      action: 'pile',
      facilityId: FACILITY,
      feedstockKg: 1_000,
    });
    expect(piled.code).toBe('OK');
    const windrowId = (piled.data as { id: string }).id;

    const piledStorage = session.run.state.extendedSystems?.manureStorage;
    if (piledStorage === undefined) throw new Error('missing manure storage');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          manureStorage: {
            ...piledStorage,
            windrows: piledStorage.windrows.map((windrow) =>
              windrow.id === windrowId
                ? { ...windrow, turnCount: 3, cured: true }
                : windrow,
            ),
          },
        },
      },
    };
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    // Compost spreading is gated on an owned fertilize-capable spreader.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: [
            ...session.run.state.machinery.machines,
            {
              machineId: 'SPREADER-COMPOST',
              equipmentId: 'lime_capable_spreader',
              condition: 100,
              engineHours: 0,
              lastServiceEngineHours: 0,
              fullConditionValueCents: 2_400_000,
              resaleValueCents: 2_400_000,
            } as never,
          ],
        },
      },
    };

    const applied = await invokeTool(session, 'manage_manure', {
      action: 'apply',
      windrowId,
      fieldId,
    });
    expect(applied.code).toBe('OK');
  });

  test('unknown keys stay VALIDATION_ERROR at dispatch', async () => {
    const run = await createRun({ seed: 'manure-schema-unknown' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'manage_manure', {
      action: 'status',
      not_a_manure_arg: 1,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('manure storage facility invariant guards', () => {
  async function stateWithFacility(facility: {
    readonly capacityKg: number;
    readonly levelKg: number;
    readonly conditionPct: number;
  }): Promise<FarmState> {
    const catalog = await loadCatalogBundle();
    const state = buildStartingState(catalog);
    return {
      ...state,
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        manureStorage: {
          facilities: [{ id: 'MF-GUARD', kind: 'pit', ...facility }],
          windrows: [],
          hauls: [],
          massLedger: {
            filledKg: 0,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 0,
            clampLossKg: 0,
          },
        },
      },
    };
  }

  test('rejects a non-finite capacity', async () => {
    const state = await stateWithFacility({
      capacityKg: Number.NaN,
      levelKg: 0,
      conditionPct: 100,
    });
    expect(() => assertManureStorageMassConservation(state)).toThrow(
      'manure storage facility is invalid',
    );
    expect(() => assertStateInvariants(state)).toThrow();
  });

  test('rejects a non-finite level or condition', async () => {
    const infiniteLevel = await stateWithFacility({
      capacityKg: 1_000,
      levelKg: Number.POSITIVE_INFINITY,
      conditionPct: 100,
    });
    expect(() => assertManureStorageMassConservation(infiniteLevel)).toThrow(
      'manure storage facility is invalid',
    );
    const nanCondition = await stateWithFacility({
      capacityKg: 1_000,
      levelKg: 0,
      conditionPct: Number.NaN,
    });
    expect(() => assertManureStorageMassConservation(nanCondition)).toThrow(
      'manure storage facility is invalid',
    );
  });

  test('accepts a finite facility', async () => {
    const state = await stateWithFacility({
      capacityKg: 1_000,
      levelKg: 0,
      conditionPct: 100,
    });
    expect(() => assertManureStorageMassConservation(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});
