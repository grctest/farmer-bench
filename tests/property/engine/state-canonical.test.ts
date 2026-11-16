/** Per-model canonical round trips. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  assertNoCatalogReferences,
  sharedCatalogReferences,
} from '../../../src/farmbench/engine/state/catalog-reference.ts';
import {
  encodeModel,
  hashModel,
  roundTripModel,
  type StateModelKind,
  type StateModelMap,
  toModelCanonical,
} from '../../../src/farmbench/engine/state/model-canonical.ts';

const loaded = await loadCatalogBundle();
const state = buildStartingState(loaded);

function first<T>(values: readonly T[]): T {
  const value = values[0];
  if (value === undefined) throw new Error('missing model fixture');
  return value;
}

const field = first(state.fields);
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);
const workOrder = createWorkOrder({
  id: 'WO-CANONICAL',
  operation: 'till',
  fieldId: field.id,
  acres: field.acres,
  plan,
  createdTick: 0,
});

const models: { readonly [K in StateModelKind]: StateModelMap[K] } = {
  field,
  machine: first(state.machinery.machines),
  inventory_lot: first(state.inventory),
  structure: first(state.structures),
  herd: first(state.livestock),
  apiary: {
    colony: {
      id: 'BEE-CANONICAL',
      healthPct: 90,
      population: 10_000,
      honeyKg: 12,
      miteLevel: 0.1,
    },
    valueCents: 25_000,
  },
  parcel: first(state.land.parcels),
  ledger: state.ledger,
  market: state.market ?? { pricesCents: {} },
  work_order: workOrder,
  notice: {
    id: 'NOTICE-CANONICAL',
    day: 1,
    yearIndex: 0,
    phase: 'morning',
    code: 'INFO',
    message: 'canonical notice',
  },
  scheduled: {
    id: 'SCH-CANONICAL',
    dueDay: 10,
    kind: 'delivery',
    amountCents: null,
  },
  event: {
    id: 'EV-CANONICAL',
    eventId: 'drought',
    name: 'Drought',
    day: 1,
    yearIndex: 0,
    phase: 'morning',
    startTick: 0,
    expiresAtTick: 10,
    severity: 'high',
    affectedSystems: ['agronomy'],
  },
  finance: state.finance,
};

/** Reverses object keys recursively to prove canonical insertion independence. */
function reverseKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => reverseKeys(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const reversed: Record<string, unknown> = {};
    for (const key of Object.keys(record).reverse()) {
      reversed[key] = reverseKeys(record[key]);
    }
    return reversed as T;
  }
  return value;
}

// @lat: [[property-engine#Engine property tests#per-model canonical round trips]]
describe('per-model canonical round trips', () => {
  test('every domain model survives canonical encode/decode and hashes stably', () => {
    for (const kind of Object.keys(models) as StateModelKind[]) {
      const payload = models[kind];
      const envelope = toModelCanonical(kind, payload);
      expect(envelope.kind).toBe(kind);
      expect(envelope.version).toBe(1);
      const encoded = encodeModel(kind, payload);
      const decoded = roundTripModel(kind, payload);
      expect(decoded).toEqual(payload);
      expect(encodeModel(kind, decoded)).toBe(encoded);
      expect(hashModel(kind, payload)).toBe(hashModel(kind, decoded));
      expect(hashModel(kind, payload)).toBe(
        hashModel(kind, reverseKeys(payload)),
      );
    }
  });
});

// @lat: [[property-engine#Engine property tests#catalog reference discipline]]
describe('catalog reference discipline', () => {
  test('opening state holds IDs and values but no catalog object references', () => {
    expect(sharedCatalogReferences(state, loaded)).toEqual([]);
    expect(() => assertNoCatalogReferences(state, loaded)).not.toThrow();
  });

  test('an embedded catalog record is rejected', () => {
    const contaminated = {
      ...state,
      embeddedCrop: loaded.crops.crops[0],
    };
    expect(() => assertNoCatalogReferences(contaminated, loaded)).toThrow(
      /farm state embeds/,
    );
  });

  test('mutating a catalog clone after construction does not change state', () => {
    const catalog = structuredClone(loaded);
    const built = buildStartingState(catalog);
    const before = stateHash(built);
    const crop = catalog.crops.crops[0];
    const machine = catalog.equipment.machines[0];
    if (crop === undefined || machine === undefined) {
      throw new Error('missing catalog fixture');
    }
    crop.name = `${crop.name} edited`;
    machine.used_price_cents = 1;
    const parcel = catalog.parcels.parcels[0];
    if (parcel !== undefined) parcel.acres = 999;
    expect(stateHash(built)).toBe(before);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertNoCatalogReferences).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(encodeModel).not.toBeAny();
expectTypeOf(hashModel).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(roundTripModel).not.toBeAny();
expectTypeOf(sharedCatalogReferences).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
expectTypeOf(toModelCanonical).not.toBeAny();
