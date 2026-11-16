/** Parcel areas and soils. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadParcelCatalog,
  SOIL_CLASSES,
  STARTING_LEASED_ACRES,
  totalParcelAcres,
} from '../../../src/farmbench/catalog/parcels.ts';

/** Parcel areas reconcile and soil classes validate. */
// @lat: [[unit-catalog#Catalog unit tests#parcel areas and soils]]
describe('parcel areas and soils', () => {
  test('starting-lease acres reconcile and total acres stay positive', async () => {
    const catalog = await loadParcelCatalog();
    expect(totalParcelAcres(catalog, true)).toBe(STARTING_LEASED_ACRES);
    expect(totalParcelAcres(catalog)).toBeGreaterThan(STARTING_LEASED_ACRES);
    const summed = catalog.parcels.reduce(
      (total, parcel) => total + parcel.acres,
      0,
    );
    expect(totalParcelAcres(catalog)).toBe(summed);
    for (const parcel of catalog.parcels) {
      expect(parcel.acres).toBeGreaterThan(0);
      expect(SOIL_CLASSES.has(parcel.soil_class)).toBe(true);
    }
  });

  test('every parcel publishes rent or purchase terms', async () => {
    const catalog = await loadParcelCatalog();
    for (const parcel of catalog.parcels) {
      expect(
        parcel.annual_rent_cents_per_acre !== null ||
          parcel.purchase_price_cents_per_acre !== null,
      ).toBe(true);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SOIL_CLASSES).not.toBeAny();
expectTypeOf(STARTING_LEASED_ACRES).not.toBeAny();
expectTypeOf(loadParcelCatalog).not.toBeAny();
expectTypeOf(totalParcelAcres).not.toBeAny();
