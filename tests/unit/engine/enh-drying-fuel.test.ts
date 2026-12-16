/** Drying fuel is never free, with or without a persisted dryer. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dryerBatchFuelGallons,
  dryerFuelCostCents,
  MAX_DRYING_AIR_TEMP_C,
} from '../../../src/farmbench/engine/drying.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-engine#Engine unit tests#enh-drying-fuel]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-drying-fuel';

/** Opening state with one wet corn lot and optional state/lot overrides. */
function lotState(
  overrides: Partial<FarmState> = {},
  lot: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-FUEL',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 1_000 * 500,
        moisturePct: 20,
        grade: 'US No. 2',
        ...lot,
      },
    ],
    ...overrides,
  };
}

/** Invokes `manage_storage` directly against a state. */
function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** Result data as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Metered fuel postings written to a result ledger. */
function fuelPostings(state: FarmState) {
  return state.ledger.postings.filter((posting) =>
    posting.entries.some((entry) => entry.accountId === 'fuel_expense'),
  );
}

describe('drying fuel is never free', () => {
  test('a bound dryer charges its fuel cost exactly once', () => {
    const state = lotState({
      dryer: {
        id: 'DRYER-FUEL',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: MAX_DRYING_AIR_TEMP_C,
        fuelGallonsAvailable: 500,
      },
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-FUEL',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const fuelGallons = data['fuelGallons'] as number;
    expect(fuelGallons).toBe(dryerBatchFuelGallons(1_000, 5));
    const expectedCents = dryerFuelCostCents(fuelGallons);
    expect(expectedCents).toBeGreaterThan(0);
    expect(data['fuelCostCents']).toBe(expectedCents);
    expect(fuelPostings(result.state)).toHaveLength(1);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - (data['costCents'] as number) - expectedCents,
    );
  });

  test('a batch with no persisted dryer is not free', () => {
    const state = lotState();
    expect(state.dryer).toBeUndefined();
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-FUEL',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const fuelGallons = data['fuelGallons'] as number;
    expect(fuelGallons).toBeGreaterThan(0);
    const expectedCents = dryerFuelCostCents(fuelGallons);
    expect(expectedCents).toBeGreaterThan(0);
    expect(data['fuelCostCents']).toBe(expectedCents);
    expect(fuelPostings(result.state)).toHaveLength(1);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - (data['costCents'] as number) - expectedCents,
    );
  });

  test('the capacity-limited branch also prices default fuel', () => {
    const state = lotState({}, { quantity: 6_000, valueCents: 6_000 * 500 });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-FUEL',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    const data = dataOf(result);
    const fuelGallons = data['fuelGallons'] as number;
    expect(fuelGallons).toBeGreaterThan(0);
    expect(data['fuelCostCents']).toBe(dryerFuelCostCents(fuelGallons));
    expect(fuelPostings(result.state)).toHaveLength(1);
  });

  test('a persisted dryer with no fuel still refuses NO_DRYER_FUEL without a charge', () => {
    const state = lotState({
      dryer: {
        id: 'DRYER-EMPTY',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        fuelGallonsAvailable: 0,
      },
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-FUEL',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('NO_DRYER_FUEL');
    expect(fuelPostings(result.state)).toHaveLength(0);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });
});
