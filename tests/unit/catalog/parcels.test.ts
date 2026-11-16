/** Parcel catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadParcelCatalog,
  parseParcelCatalog,
  STARTING_LEASED_ACRES,
} from '../../../src/farmbench/catalog/parcels.ts';

const catalogInput = await loadParcelCatalog();

// @lat: [[unit-catalog#Catalog unit tests#parcel catalog]]
describe('parcel catalog', () => {
  test('loads the base listings and the canonical starting lease', () => {
    const catalog = parseParcelCatalog(catalogInput);
    expect(catalog.parcels).toHaveLength(6);
    expect(catalog.listing_policy.weekly_additions).toBe(2);

    const starting = catalog.parcels.filter((parcel) => parcel.starting_lease);
    expect(starting).toHaveLength(1);
    expect(starting.reduce((total, parcel) => total + parcel.acres, 0)).toBe(
      STARTING_LEASED_ACRES,
    );
    expect(starting[0]?.annual_rent_cents_per_acre).toBe(22500);
  });

  test('rejects duplicate parcel IDs', () => {
    const duplicate = structuredClone(catalogInput);
    const first = duplicate.parcels[0];
    const second = duplicate.parcels[1];
    if (first === undefined || second === undefined) {
      throw new Error('Parcel fixture has too few parcels');
    }
    second.id = first.id;
    expect(() => parseParcelCatalog(duplicate)).toThrow(/Duplicate parcel ID/);
  });

  test('rejects a starting lease that does not match canonical acres', () => {
    const wrongAcres = structuredClone(catalogInput);
    const home = wrongAcres.parcels.find(
      (parcel) => parcel.id === 'home_place_40',
    );
    if (home === undefined) {
      throw new Error('Parcel fixture is missing the home place');
    }
    home.acres = 41;
    expect(() => parseParcelCatalog(wrongAcres)).toThrow(
      /starting lease acres must equal 40/,
    );
  });

  test('rejects a starting lease without an annual rent', () => {
    const noRent = structuredClone(catalogInput);
    const home = noRent.parcels.find((parcel) => parcel.id === 'home_place_40');
    if (home === undefined) {
      throw new Error('Parcel fixture is missing the home place');
    }
    home.annual_rent_cents_per_acre = null;
    expect(() => parseParcelCatalog(noRent)).toThrow(
      /annual_rent_cents_per_acre is required for the starting lease/,
    );
  });

  test('rejects parcels with neither a rent nor a purchase price', () => {
    const unpriced = structuredClone(catalogInput);
    const listing = unpriced.parcels.find(
      (parcel) => parcel.id === 'river_bottom_80',
    );
    if (listing === undefined) {
      throw new Error('Parcel fixture is missing the river bottom listing');
    }
    listing.purchase_price_cents_per_acre = null;
    expect(() => parseParcelCatalog(unpriced)).toThrow(
      /must publish a rent or purchase price/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(STARTING_LEASED_ACRES).not.toBeAny();
expectTypeOf(loadParcelCatalog).not.toBeAny();
expectTypeOf(parseParcelCatalog).not.toBeAny();
