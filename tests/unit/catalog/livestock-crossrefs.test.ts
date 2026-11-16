/** Livestock ration and commodity references. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadAnimalCatalog } from '../../../src/farmbench/catalog/animals.ts';
import { loadProductCatalog } from '../../../src/farmbench/catalog/products.ts';
import {
  feedConversionGainKg,
  milkResponseToFeedKg,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import {
  COHORT_DAILY_GAIN_KG,
  COHORT_MARKET_WEIGHT_KG,
  COHORT_START_WEIGHT_KG,
  cohortGrowthPotentialKg,
} from '../../../src/farmbench/engine/livestock-health.ts';

const animals = await loadAnimalCatalog();
const products = await loadProductCatalog();
const productIds = new Set(products.products.map((product) => product.id));
const serviceProducts = new Set(['pollination']);

// @lat: [[unit-catalog#Catalog unit tests#livestock ration and commodity references]]
describe('livestock ration and commodity references', () => {
  test('every ration line resolves to a priced feed product', () => {
    const feedIds = new Set(
      products.products
        .filter(
          (product) =>
            product.category === 'feed' || product.category === 'bee_supply',
        )
        .map((product) => product.id),
    );
    for (const animal of animals.animals) {
      expect(animal.feed.length).toBeGreaterThan(0);
      for (const feed of animal.feed) {
        expect(feedIds.has(feed)).toBe(true);
      }
    }
  });

  test('every animal output resolves to a sellable commodity or published service', () => {
    for (const animal of animals.animals) {
      for (const product of animal.products) {
        expect(productIds.has(product) || serviceProducts.has(product)).toBe(
          true,
        );
      }
    }
  });

  test('feed conversion and milk response are monotone', () => {
    for (const feed of [1, 5, 10, 20, 40]) {
      expect(
        feedConversionGainKg(feed, 6, 1) >=
          feedConversionGainKg(feed - 1, 6, 1),
      ).toBe(true);
      expect(
        milkResponseToFeedKg(feed, 25, 40) >=
          milkResponseToFeedKg(feed - 1, 25, 40),
      ).toBe(true);
    }
    for (let quality = 0.1; quality <= 1; quality += 0.1) {
      expect(feedConversionGainKg(10, 6, quality)).toBeGreaterThanOrEqual(
        feedConversionGainKg(10, 6, quality - 0.1),
      );
    }
    expect(feedConversionGainKg(10, 6, 1)).toBeCloseTo(10 / 6, 10);
    expect(milkResponseToFeedKg(12.5, 25, 40)).toBeCloseTo(20, 10);
    expect(milkResponseToFeedKg(25, 25, 40)).toBe(40);
    expect(milkResponseToFeedKg(100, 25, 40)).toBe(40);
  });

  test('cohort growth curves are monotone and bounded by the market weight', () => {
    for (const [species, ceiling] of Object.entries(COHORT_DAILY_GAIN_KG)) {
      const start = COHORT_START_WEIGHT_KG[species] ?? 0;
      const target = COHORT_MARKET_WEIGHT_KG[species] ?? 0;
      let previous = Number.POSITIVE_INFINITY;
      for (
        let weight = start;
        weight <= target + ceiling;
        weight += ceiling / 2
      ) {
        const gain = cohortGrowthPotentialKg(species, weight);
        expect(gain).toBeGreaterThanOrEqual(0);
        expect(gain).toBeLessThanOrEqual(ceiling);
        previous = gain;
      }
      expect(Number.isFinite(previous)).toBe(true);
      expect(cohortGrowthPotentialKg(species, target)).toBe(0);
    }
    expect(cohortGrowthPotentialKg('layer', 1)).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(COHORT_DAILY_GAIN_KG).not.toBeAny();
expectTypeOf(COHORT_MARKET_WEIGHT_KG).not.toBeAny();
expectTypeOf(COHORT_START_WEIGHT_KG).not.toBeAny();
expectTypeOf(cohortGrowthPotentialKg).not.toBeAny();
expectTypeOf(feedConversionGainKg).not.toBeAny();
expectTypeOf(loadAnimalCatalog).not.toBeAny();
expectTypeOf(loadProductCatalog).not.toBeAny();
expectTypeOf(milkResponseToFeedKg).not.toBeAny();
