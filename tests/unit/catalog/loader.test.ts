/** Catalog bundle loader. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  buildCatalogBundle,
  type CatalogBundle,
  hashCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';

const loaded = await loadCatalogBundle();

/** Returns the first crop or fails with a clear fixture error. */
function firstCrop(bundle: CatalogBundle) {
  const crop = bundle.crops.crops[0];
  if (crop === undefined) {
    throw new Error('Catalog fixture unexpectedly has no crops');
  }
  return crop;
}

/** Returns a named crop or fails with a clear fixture error. */
function cropById(bundle: CatalogBundle, id: string) {
  const crop = bundle.crops.crops.find((entry) => entry.id === id);
  if (crop === undefined) {
    throw new Error(`Catalog fixture is missing ${id}`);
  }
  return crop;
}

// @lat: [[unit-catalog#Catalog unit tests#catalog bundle loader]]
describe('catalog bundle loader', () => {
  test('loads every catalog and returns a stable content hash', async () => {
    expect(loaded.calendar.checkpoints).toHaveLength(20);
    expect(loaded.crops.crops).toHaveLength(17);
    expect(loaded.products.products.length).toBeGreaterThan(0);
    expect(loaded.grainHandling.profiles).toHaveLength(16);
    expect(loaded.equipment.machines.length).toBeGreaterThan(0);
    expect(loaded.equipment.starting_fleet).toHaveLength(10);
    expect(loaded.parcels.parcels).toHaveLength(6);
    expect(loaded.hash).toMatch(/^[0-9a-f]{64}$/);

    const again = await loadCatalogBundle();
    expect(again.hash).toBe(loaded.hash);
    expect(hashCatalogBundle(loaded)).toBe(loaded.hash);
  });

  test('hashes independently of object key insertion order', () => {
    const reordered = Object.fromEntries(
      Object.entries(loaded)
        .filter(([key]) => key !== 'hash')
        .reverse(),
    ) as CatalogBundle;
    expect(hashCatalogBundle(reordered)).toBe(loaded.hash);
  });

  test('hashes a partial legacy bundle without optional tables', () => {
    const partial: CatalogBundle = {
      calendar: loaded.calendar,
      crops: loaded.crops,
      products: loaded.products,
      equipment: loaded.equipment,
      parcels: loaded.parcels,
      animals: loaded.animals,
      markets: loaded.markets,
      certifications: loaded.certifications,
      community: loaded.community,
      labour: loaded.labour,
      apiary: loaded.apiary,
      finance: loaded.finance,
      lender: loaded.lender,
      grainHandling: loaded.grainHandling,
      events: loaded.events,
      documents: loaded.documents,
      realism: loaded.realism,
      sensors: loaded.sensors,
      varieties: loaded.varieties,
      water: loaded.water,
      landAuctions: loaded.landAuctions,
    };
    const hash = hashCatalogBundle(partial);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(loaded.hash);
  });

  test('rejects unknown, duplicate and missing canonical crop IDs', () => {
    const unknown = structuredClone(loaded);
    firstCrop(unknown).id = 'wheat' as never;
    expect(() => buildCatalogBundle(unknown)).toThrow(
      /references unknown crop "wheat"/,
    );

    const duplicate = structuredClone(loaded);
    const duplicateTarget = duplicate.crops.crops[1];
    if (duplicateTarget === undefined) {
      throw new Error('Catalog fixture unexpectedly has fewer than two crops');
    }
    duplicateTarget.id = firstCrop(duplicate).id;
    expect(() => buildCatalogBundle(duplicate)).toThrow(/duplicates crop/);

    const missing = structuredClone(loaded);
    missing.crops.crops.pop();
    expect(() => buildCatalogBundle(missing)).toThrow(
      /missing canonical crop IDs/,
    );
  });

  test('rejects inconsistent pollination and root-crop flags', () => {
    const pollination = structuredClone(loaded);
    cropById(pollination, 'corn').pollination_effect = 'light';
    expect(() => buildCatalogBundle(pollination)).toThrow(
      /pollination_dependent must match pollination_effect/,
    );

    const root = structuredClone(loaded);
    const notRoot = cropById(root, 'corn');
    notRoot.flags = [...notRoot.flags, 'root_crop'];
    expect(() => buildCatalogBundle(root)).toThrow(
      /root_crop is invalid for "corn"/,
    );
  });

  test('rejects product references to unknown indices and suppliers', () => {
    const unknownIndex = structuredClone(loaded);
    const indexedProduct = unknownIndex.products.products[0];
    if (indexedProduct === undefined) {
      throw new Error('Catalog fixture unexpectedly has no products');
    }
    indexedProduct.price_index = 'unknown' as never;
    expect(() => buildCatalogBundle(unknownIndex)).toThrow(
      /price_index references unknown index "unknown"/,
    );

    const unknownSupplier = structuredClone(loaded);
    const suppliedProduct = unknownSupplier.products.products[0];
    if (suppliedProduct === undefined) {
      throw new Error('Catalog fixture unexpectedly has no products');
    }
    suppliedProduct.supplier_id = 'unknown' as never;
    expect(() => buildCatalogBundle(unknownSupplier)).toThrow(
      /supplier_id references unknown supplier "unknown"/,
    );
  });

  test('changes the hash when catalog content changes', () => {
    const changed = structuredClone(loaded);
    const crop = firstCrop(changed);
    crop.name = `${crop.name} (edited)`;
    expect(hashCatalogBundle(changed)).not.toBe(loaded.hash);
  });

  test('includes provisional grain-handling data in the catalog hash', () => {
    const changed = structuredClone(loaded);
    const corn = changed.grainHandling.profiles.find(
      (profile) => profile.crop_id === 'corn',
    );
    if (corn === undefined) {
      throw new Error('Grain-handling fixture is missing corn');
    }
    const safeStorageMoisture = corn.safe_storage_moisture_pct;
    if (safeStorageMoisture === null) {
      throw new Error('Corn fixture is missing safe storage moisture');
    }
    safeStorageMoisture.min = 12;
    expect(hashCatalogBundle(changed)).not.toBe(loaded.hash);
  });
  test('reuses the process bundle until a fresh load is requested', async () => {
    const cached = await loadCatalogBundle();
    expect(await loadCatalogBundle()).toBe(cached);
    const fresh = await loadCatalogBundle({ fresh: true });
    expect(fresh).not.toBe(cached);
    expect(fresh.hash).toBe(cached.hash);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildCatalogBundle).not.toBeAny();
expectTypeOf(hashCatalogBundle).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
