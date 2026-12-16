/**
 * Handler input guards: malformed agent input must come back as a structured
 * VALIDATION_ERROR envelope carrying the original state, never as a throw that
 * the dispatcher would score as a harness fault.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#enh-handler-envelope-fuzz]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-handler-envelope-fuzz';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  return requireTool(name).invoke(state, args, { catalog, seed: SEED });
}

function expectValidationEnvelope(
  result: ToolInvocationResult,
  state: FarmState,
  reason: string,
): void {
  expect(result.code).toBe('VALIDATION_ERROR');
  expect(result.state).toBe(state);
  expect((result.data as { reason?: string }).reason).toBe(reason);
}

describe('manage_storage input guards', () => {
  test('prep_bin rejects a non-boolean baited flag', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_storage', state, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: 'yes',
    });
    expectValidationEnvelope(result, state, 'baited must be a boolean');
  });

  test('estimate rejects a non-finite maxMoisturePct', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_storage', state, {
      action: 'estimate',
      maxMoisturePct: 'wet',
    });
    expectValidationEnvelope(result, state, 'maxMoisturePct must be finite');
  });

  test('estimate requires crop, moisture and temperature for a wet-holding window', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_storage', state, {
      action: 'estimate',
      temperatureC: 20,
    });
    expectValidationEnvelope(
      result,
      state,
      'cropId, finite moisturePct, and finite temperatureC are required for a wet-holding estimate',
    );
  });
});

describe('bin entry input guards', () => {
  test('bin_entry rejects a non-finite oxygen attestation', () => {
    const state = buildStartingState(catalog);
    const result = invoke('bin_entry', state, {
      structureId: 'grain_bin_hopper',
      oxygenPct: 'high',
    });
    expectValidationEnvelope(
      result,
      state,
      'oxygenPct must be a finite number',
    );
  });

  test('manage_storage enter_bin rejects a non-boolean harness claim', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_storage', state, {
      action: 'enter_bin',
      structureId: 'grain_bin_hopper',
      harnessUsed: 'yes',
    });
    expectValidationEnvelope(result, state, 'harnessUsed must be a boolean');
  });
});

describe('hold_produce input guards', () => {
  test('rejects readings outside the physical range', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-PRODUCE',
          productId: 'pumpkin',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const result = invoke('hold_produce', state, {
      lotId: 'L-PRODUCE',
      temperatureC: 99,
      relativeHumidityPct: 50,
    });
    expectValidationEnvelope(
      result,
      state,
      'temperatureC and relativeHumidityPct must be finite physical readings',
    );
  });
});

describe('record_marketing_plan input guards', () => {
  test('rejects an empty crop list', () => {
    const state = buildStartingState(catalog);
    const result = invoke('record_marketing_plan', state, {
      strategy: 'spot',
      crops: [],
    });
    expectValidationEnvelope(
      result,
      state,
      'crops or targets must be a non-empty array',
    );
  });

  test('rejects a non-array targets value', () => {
    const state = buildStartingState(catalog);
    const result = invoke('record_marketing_plan', state, {
      strategy: 'spot',
      targets: 'corn',
    });
    expectValidationEnvelope(
      result,
      state,
      'crops or targets must be a non-empty array',
    );
  });
});
