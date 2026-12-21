/**
 * Handler validation envelopes: malformed agent input must come back as a
 * structured rejection carrying the original state, never as a harness throw.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#enh-handler-envelopes]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-handler-envelopes';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string = SEED,
): ToolInvocationResult {
  return requireTool(name).invoke(state, args, { catalog, seed });
}

describe('soil_test handler envelopes', () => {
  test('malformed samplingConditions returns VALIDATION_ERROR with the original state', () => {
    const state = buildStartingState(catalog);
    const malformed: readonly unknown[] = [
      'not-an-object',
      [],
      { unknownCondition: 1 },
      { daysSinceFertilizerApplication: 'soon' },
      { saturationFraction: 2 },
    ];
    for (const samplingConditions of malformed) {
      const result = invoke('soil_test', state, {
        fieldId: 'F-001',
        samplingConditions,
      });
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(result.state).toBe(state);
      const data = result.data as { field?: string; reason?: string };
      expect(data.field).toBe('samplingConditions');
      expect(typeof data.reason).toBe('string');
      expect(data.reason?.length).toBeGreaterThan(0);
    }
  });

  test('a missing run seed returns VALIDATION_ERROR instead of throwing', () => {
    const state = buildStartingState(catalog);
    const result = requireTool('soil_test').invoke(
      state,
      { fieldId: 'F-001' },
      { catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
    expect((result.data as { reason?: string }).reason).toBe(
      'soil_test requires the run seed',
    );
  });

  test('a valid soil test still books the test and debits cash', () => {
    const state = buildStartingState(catalog);
    const testsBefore =
      state.fields.find((field) => field.id === 'F-001')?.soilTests?.length ??
      0;
    const result = invoke('soil_test', state, {
      fieldId: 'F-001',
      samplingConditions: { daysSinceFertilizerApplication: 2 },
    });
    expect(result.code).toBe('OK');
    expect(result.state).not.toBe(state);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
    expect(
      result.state.fields.find((field) => field.id === 'F-001')?.soilTests,
    ).toHaveLength(testsBefore + 1);
  });
});

describe('livestock handler herd-index guards', () => {
  test('an unknown herd is refused with UNKNOWN_ID and no state change', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_livestock', state, {
      action: 'feed',
      herdId: 'H-MISSING',
      inventoryLotId: 'L-002',
      quantityKg: 1,
    });
    expect(result.code).toBe('UNKNOWN_ID');
    expect(result.state).toBe(state);
  });

  test('an invalid feed quantity returns VALIDATION_ERROR with the original state', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_livestock', state, {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'L-002',
      quantityKg: 0,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('a valid feed still draws the lot and credits the herd reserve', () => {
    const state = buildStartingState(catalog);
    const herdBefore = state.livestock.find((herd) => herd.id === 'H-001');
    const lotBefore = state.inventory.find((lot) => lot.id === 'L-002');
    const result = invoke('manage_livestock', state, {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'L-002',
      quantityKg: 10,
    });
    expect(result.code).toBe('OK');
    const herdAfter = result.state.livestock.find(
      (herd) => herd.id === 'H-001',
    );
    const lotAfter = result.state.inventory.find((lot) => lot.id === 'L-002');
    expect(herdAfter?.feedReserveKg ?? 0).toBeGreaterThan(
      herdBefore?.feedReserveKg ?? 0,
    );
    expect(lotAfter?.quantity ?? 0).toBeLessThan(lotBefore?.quantity ?? 0);
  });

  test('a repeat purchase updates the existing herd through its index', () => {
    const state = buildStartingState(catalog);
    const headBefore =
      state.livestock.find((herd) => herd.speciesId === 'layer')?.head ?? 0;
    const first = invoke('buy_livestock', state, {
      species: 'layer',
      head: 10,
    });
    expect(first.code).toBe('OK');
    const second = invoke('buy_livestock', first.state, {
      species: 'layer',
      head: 10,
    });
    expect(second.code).toBe('OK');
    expect(
      second.state.livestock.find((herd) => herd.speciesId === 'layer')?.head,
    ).toBe(headBefore + 20);
    expect(
      second.state.livestock.filter((herd) => herd.speciesId === 'layer'),
    ).toHaveLength(1);
  });

  test('an invalid purchase batch returns VALIDATION_ERROR with the original state', () => {
    const state = buildStartingState(catalog);
    const result = invoke('buy_livestock', state, {
      species: 'layer',
      head: 0,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});
