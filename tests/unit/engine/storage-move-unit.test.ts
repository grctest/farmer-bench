/**
 * F-07: a bushel-capacity structure only accepts bushel lots; a produce lot
 * in pounds cannot be re-homed into it.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-engine#Engine unit tests#storage move capacity units]]
const catalog = await loadCatalogBundle();

function invoke(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage');
  return entry.tool.invoke(state, args, { catalog });
}

describe('F-07 storage move honours the destination capacity unit', () => {
  test('a produce lot cannot enter a bushel bin', () => {
    void validateToolArgs;
    const base = buildStartingState(catalog);
    const bin = base.structures.find(
      (structure) => structure.capacityUnit === 'bu',
    );
    if (bin === undefined) throw new Error('missing bushel structure');
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-PRODUCE-MOVE',
          productId: 'pumpkin',
          quantity: 100,
          unit: 'lb',
          valueCents: 5_000,
        },
      ],
    };
    const refused = invoke(state, {
      action: 'move',
      lotId: 'L-PRODUCE-MOVE',
      structureId: bin.id,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const data = refused.data as {
      lotUnit: string;
      capacityUnit: string;
      allowedCapacityUnits: readonly string[];
    };
    expect(data.lotUnit).toBe('lb');
    expect(data.capacityUnit).toBe('bu');
    expect(data.allowedCapacityUnits.length).toBeGreaterThan(0);
  });
});
