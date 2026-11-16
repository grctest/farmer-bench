/** Catalog economics. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  grossRevenueCentsPerAcre,
  provenanceGaps,
} from '../../../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';

const bundle = await loadCatalogBundle();

/** Returns a catalog crop or fails with a clear fixture error. */
function cropById(id: string) {
  const crop = bundle.crops.crops.find((entry) => entry.id === id);
  if (crop === undefined) {
    throw new Error(`Catalog fixture is missing ${id}`);
  }
  return crop;
}

// @lat: [[unit-catalog#Catalog unit tests#catalog economics]]
describe('catalog economics', () => {
  test('computes gross revenue from matching yield and price units', () => {
    expect(grossRevenueCentsPerAcre(cropById('corn'))).toBe(220 * 460);
  });

  test('uses per-acre contract prices directly', () => {
    // Pumpkin is priced per lb (25,000 lb/ac x 4c); cover_mix has no market revenue.
    expect(grossRevenueCentsPerAcre(cropById('pumpkin'))).toBe(25000 * 4);
  });

  test('returns null when the crop has no market revenue', () => {
    expect(grossRevenueCentsPerAcre(cropById('cover_mix'))).toBeNull();
  });

  test('reports estimate and low-confidence provenance rows', () => {
    const gaps = provenanceGaps(cropById('corn'));
    expect(gaps.length).toBeGreaterThan(0);
    expect(
      gaps.every(
        (gap) => gap.source === 'estimate' || gap.confidence === 'low',
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(grossRevenueCentsPerAcre).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(provenanceGaps).not.toBeAny();
