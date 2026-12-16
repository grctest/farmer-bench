/** Owned-slice regressions: catalog fingerprint isolation, imagery year wrap,
 * perturbation profile authority, vaccination bounds and batch ids. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { ImageryOrder } from '../../../src/farmbench/engine/imagery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  PERTURBATION_PROFILE_IDS,
} from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import {
  assertNoCatalogReferences,
  detachCatalogReferences,
  sharedCatalogReferences,
} from '../../../src/farmbench/engine/state/catalog-reference.ts';
import {
  assertAdvancedSystemsState,
} from '../../../src/farmbench/engine/state/invariants-advanced-systems.ts';
import {
  assertImageryState,
  assertValueAddedState,
} from '../../../src/farmbench/engine/state/invariants-extra.ts';
import {
  assertStateInvariants,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdVaccinationRecord,
  PerturbationProfileId,
} from '../../../src/farmbench/engine/state/types.ts';
import type {
  ProcessingBatchState,
  ProcessingLineState,
  ValueAddedState,
} from '../../../src/farmbench/engine/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-20]]
const catalog = await loadCatalogBundle();

function opening(): FarmState {
  return buildStartingState(catalog);
}

describe('catalog reference detection', () => {
  test('an exact catalog row is rejected by identity', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const bundle = { crops: [row] };
    expect(() => assertNoCatalogReferences({ crop: row }, bundle)).toThrow(
      /farm state embeds/,
    );
  });

  test('a shallow copy is caught by fingerprint', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const bundle = { crops: [row] };
    expect(
      sharedCatalogReferences({ crop: { ...row } }, bundle),
    ).toHaveLength(1);
  });

  test('fingerprints are scoped to the loaded catalog', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const first = { crops: [row] };
    expect(
      sharedCatalogReferences({ crop: { ...row } }, first),
    ).toHaveLength(1);
    const second = { crops: [{ id: 'C-2', name: 'soy', baseYield: 55 }] };
    expect(sharedCatalogReferences({ crop: { ...row } }, second)).toEqual([]);
  });

  test('scalar fingerprints keep types distinct', () => {
    const bundle = { rows: [{ id: 'R-1', count: 1, label: 'a' }] };
    const lookalike = { id: 'R-1', count: '1', label: 'a' };
    expect(sharedCatalogReferences({ value: lookalike }, bundle)).toEqual([]);
  });

  test('a detached clone is not flagged again', () => {
    const row = {
      id: 'C-1',
      name: 'corn',
      nested: { id: 'N-1', a: 1, b: 2 },
    };
    const bundle = { crops: [row] };
    const detached = detachCatalogReferences({ crop: row }, bundle);
    expect(detached.crop).not.toBe(row);
    expect(detached.crop).toEqual(row);
    expect(() => assertNoCatalogReferences(detached, bundle)).not.toThrow();
    expect(() => assertNoCatalogReferences({ crop: row }, bundle)).toThrow();
  });
});

function withImageryOrders(orders: readonly ImageryOrder[]): FarmState {
  const state = opening();
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, imagery: { orders } },
  };
}

function order(overrides: Partial<ImageryOrder> = {}): ImageryOrder {
  return {
    id: 'IMG-TEST-1',
    fieldId: 'F-001',
    productId: 'satellite_ndvi',
    orderedYearIndex: 0,
    orderedDay: 100,
    validUntilDay: 114,
    validUntilYearIndex: 0,
    values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
    confidence: 0.9,
    ...overrides,
  };
}

describe('imagery order dates', () => {
  test('a year-end order with a wrapped expiry is accepted', () => {
    const state = withImageryOrders([
      order({
        orderedYearIndex: 0,
        orderedDay: 360,
        validUntilYearIndex: 1,
        validUntilDay: 9,
      }),
    ]);
    expect(() => assertImageryState(state)).not.toThrow();
  });

  test('a mid-year order is unchanged', () => {
    const state = withImageryOrders([order()]);
    expect(() => assertImageryState(state)).not.toThrow();
  });

  test('a legacy order without an expiry year keeps the day bound', () => {
    const legacy: ImageryOrder = {
      id: 'IMG-LEGACY-1',
      fieldId: 'F-001',
      productId: 'satellite_ndvi',
      orderedYearIndex: 0,
      orderedDay: 100,
      validUntilDay: 99,
      values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
      confidence: 0.9,
    };
    expect(() => assertImageryState(withImageryOrders([legacy]))).toThrow(
      /imagery order/,
    );
  });

  test('an expiry year before the purchase year is rejected', () => {
    const state = withImageryOrders([
      order({
        orderedYearIndex: 1,
        orderedDay: 10,
        validUntilYearIndex: 0,
        validUntilDay: 300,
      }),
    ]);
    expect(() => assertImageryState(state)).toThrow(/imagery order/);
  });
});

describe('perturbation profile authority', () => {
  test('the run-config invariant accepts every published profile id', () => {
    const state = opening();
    for (const profile of PERTURBATION_PROFILE_IDS) {
      expect(() =>
        assertAdvancedSystemsState({
          ...state,
          runConfig: { perturbationProfile: profile },
        }),
      ).not.toThrow();
    }
  });

  test('an unknown profile is still rejected', () => {
    const state = opening();
    const unknown = 'unlisted' as PerturbationProfileId;
    expect(() =>
      assertAdvancedSystemsState({
        ...state,
        runConfig: { perturbationProfile: unknown },
      }),
    ).toThrow(/runConfig/);
  });
});

function withVaccinations(
  records: readonly HerdVaccinationRecord[],
): FarmState {
  const state = opening();
  const [herd, ...rest] = state.livestock;
  if (herd === undefined) throw new TypeError('opening has no herd');
  return {
    ...state,
    livestock: [{ ...herd, vaccinations: records }, ...rest],
  };
}

function vaccination(
  overrides: Partial<HerdVaccinationRecord> = {},
): HerdVaccinationRecord {
  return {
    pathogen: 'respiratory',
    yearIndex: 0,
    day: 10,
    expiresYearIndex: 1,
    expiresDay: 10,
    ...overrides,
  };
}

describe('herd vaccination records', () => {
  test('a well-formed record passes the hub', () => {
    const state = withVaccinations([vaccination({ efficacy: 0.5 })]);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('efficacy outside 0..1 is rejected', () => {
    const state = withVaccinations([vaccination({ efficacy: 1.5 })]);
    expect(() => assertStateInvariants(state)).toThrow(/vaccination/);
  });

  test('expiry before administration is rejected', () => {
    const state = withVaccinations([
      vaccination({ yearIndex: 1, expiresYearIndex: 0 }),
    ]);
    expect(() => assertStateInvariants(state)).toThrow(/vaccination/);
  });

  test('more than five retained records is rejected', () => {
    const records = Array.from({ length: 6 }, (_, index) =>
      vaccination({ day: index + 1 }),
    );
    const state = withVaccinations(records);
    expect(() => assertStateInvariants(state)).toThrow(/vaccination/);
  });
});

const LINE: ProcessingLineState = {
  id: 'VAL-LINE-1',
  kind: 'butter',
  installedYearIndex: 0,
  installedDay: 1,
};

function batch(id: string): ProcessingBatchState {
  return {
    id,
    lineId: LINE.id,
    outputLotId: `VAL-LOT-${id}`,
    kind: 'butter',
    producedYearIndex: 0,
    producedDay: 1,
    shelfLifeDays: 30,
    spoiled: false,
  };
}

function withValueAdded(valueAdded: ValueAddedState): FarmState {
  const state = opening();
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, valueAdded },
  };
}

describe('value-added batch ids', () => {
  test('well-formed batches pass with a matching sequence', () => {
    const state = withValueAdded({
      lines: [LINE],
      batches: [batch('VAL-BATCH-1'), batch('VAL-BATCH-2')],
      batchSequence: 2,
    });
    expect(() => assertValueAddedState(state)).not.toThrow();
  });

  test('duplicate batch ids are rejected', () => {
    const state = withValueAdded({
      lines: [LINE],
      batches: [batch('VAL-BATCH-1'), batch('VAL-BATCH-1')],
      batchSequence: 2,
    });
    expect(() => assertValueAddedState(state)).toThrow(/value-added batch/);
  });

  test('a batch sequence behind live ids is rejected', () => {
    const state = withValueAdded({
      lines: [LINE],
      batches: [batch('VAL-BATCH-3')],
      batchSequence: 2,
    });
    expect(() => assertValueAddedState(state)).toThrow(/batch sequence/);
  });
});
