/** Acceptance tests for cross-wave drainage, history, lot and profile invariants. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import {
  assertDrainageState,
  assertHistoryAndGradedLots,
} from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { DEFAULT_TILE_SYSTEM } from '../../src/farmbench/engine/tile-drainage.ts';

// @lat: [[unit#Unit test suite#crossfixes-invariants]]
const catalog = await loadCatalogBundle();

/** Returns a state with one tile installed on the first field. */
function drainedState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            drainage: {
              acres: field.acres,
              tileInstalled: true,
              tile: { ...DEFAULT_TILE_SYSTEM },
              wetSpotFraction: 0.1,
              waterwayFraction: 0.05,
              trafficabilityGain: 0.2,
            },
          }
        : field,
    ),
  };
}

describe('crossfix drainage invariants', () => {
  test('a published design and trafficability gain pass the full hub', () => {
    const state = drainedState();
    expect(() => assertDrainageState(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('unbounded drains and phantom gains are rejected at the boundary', () => {
    const state = drainedState();
    const first = state.fields[0];
    if (first?.drainage?.tile === null || first?.drainage?.tile === undefined) {
      throw new Error('fixture lost its tile');
    }
    const unbounded: FarmState = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0 &&
        field.drainage?.tile !== null &&
        field.drainage?.tile !== undefined
          ? {
              ...field,
              drainage: {
                ...field.drainage,
                tile: {
                  ...field.drainage.tile,
                  drainageCoefficientMmPerDay: 1e6,
                },
              },
            }
          : field,
      ),
    };
    expect(() => assertDrainageState(unbounded)).toThrow(/out of band/);
    const phantomGain: FarmState = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0 && field.drainage !== undefined
          ? {
              ...field,
              drainage: { ...field.drainage, trafficabilityGain: 0.9 },
            }
          : field,
      ),
    };
    expect(() => assertDrainageState(phantomGain)).toThrow(
      /trafficability gain/,
    );
  });
});

describe('crossfix history, inventory and graded-lot invariants', () => {
  test('bounded history and dated graded lots are accepted', () => {
    const base = buildStartingState(catalog);
    const first = base.fields[0];
    if (first === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              fieldHistory: [
                { cropId: 'corn', yearIndex: 0, yieldPerAcre: 150 },
              ],
            }
          : field,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'L-GRADED',
          productId: 'apple',
          quantity: 10,
          unit: 'kg',
          valueCents: 1000,
          gradedAtYearIndex: 0,
          gradedAtDay: 10,
          gradedShelfLifeDays: 7,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    expect(() => assertHistoryAndGradedLots(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('duplicate history years, negative beneficial lots and stale stamps fail', () => {
    const base = buildStartingState(catalog);
    const duplicated: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              fieldHistory: [
                { cropId: 'corn', yearIndex: 0 },
                { cropId: 'soybean', yearIndex: 0 },
              ],
            }
          : field,
      ),
    };
    expect(() => assertHistoryAndGradedLots(duplicated)).toThrow(/history/);
    const negativeLot: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-BEN',
          productId: 'beneficial:lady_beetle',
          quantity: -5,
          unit: 'unit',
          valueCents: 100,
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(negativeLot)).toThrow(
      /beneficial lot/,
    );
    const badStamp: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-BAD',
          productId: 'apple',
          quantity: 1,
          unit: 'kg',
          valueCents: 10,
          gradedAtYearIndex: 0,
          gradedAtDay: 900,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    expect(() => assertHistoryAndGradedLots(badStamp)).toThrow(/graded lot/);
  });
});
