/** Lb/bu seed-count metadata and population acceptance (A2-02). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  assertSeedPopulations,
  seedCountMetadataFor,
  seedPopulationBandFor,
  seedPopulationForCrop,
  seedPoundsPerBushel,
  seedRateSeedsPerAcre,
} from '../../../src/farmbench/catalog/seed-populations.ts';

const bundle = await loadCatalogBundle();

// @lat: [[unit-catalog#Catalog unit tests#lb/bu seed-count metadata and population acceptance (A2-02)]]
describe('lb/bu seed-count metadata and population acceptance (A2-02)', () => {
  test('every crop resolves a planted population inside its acceptance band', () => {
    assertSeedPopulations(bundle.crops.crops);
    for (const crop of bundle.crops.crops) {
      const result = seedPopulationForCrop(crop);
      expect(result.cropId).toBe(crop.id);
      expect(result.unresolved).toEqual([]);
      expect(result.accepted).toBe(true);
      expect(result.plantedSeedsPerAcre).not.toBeNull();
      expect(result.plantedSeedsPerAcre ?? 0).toBeGreaterThan(0);
      if (result.finalStandSeedsPerAcre !== null) {
        expect(result.finalStandSeedsPerAcre).toBeLessThanOrEqual(
          result.plantedSeedsPerAcre ?? 0,
        );
      }
      const band = seedPopulationBandFor(crop.id);
      const checked =
        band.basis === 'planted'
          ? (result.plantedSeedsPerAcre ?? 0)
          : (result.finalStandSeedsPerAcre ?? 0);
      expect(checked).toBeGreaterThanOrEqual(band.minSeedsPerAcre);
      expect(checked).toBeLessThanOrEqual(band.maxSeedsPerAcre);
    }
  });

  test('non-count rate units convert through seeds per pound and bushel weight', () => {
    const oats = bundle.crops.crops.find((crop) => crop.id === 'oats');
    const canola = bundle.crops.crops.find((crop) => crop.id === 'canola');
    const potato = bundle.crops.crops.find((crop) => crop.id === 'potato');
    expect(oats).toBeDefined();
    expect(canola).toBeDefined();
    expect(potato).toBeDefined();
    if (oats === undefined || canola === undefined || potato === undefined) {
      throw new Error('missing crop fixture');
    }
    const oatsRate = oats.planting.seed_rates[0];
    const canolaRate = canola.planting.seed_rates[0];
    if (oatsRate === undefined || canolaRate === undefined) {
      throw new Error('missing seed rate fixture');
    }
    expect(seedPoundsPerBushel('oats')).toBe(32);
    expect(seedRateSeedsPerAcre('oats', oatsRate)).toBeCloseTo(
      2.5 * 32 * 15_500,
      6,
    );
    expect(seedRateSeedsPerAcre('canola', canolaRate)).toBeCloseTo(
      5.5 * 110_000,
      6,
    );
    expect(seedPopulationForCrop(potato).finalStandSeedsPerAcre).toBeNull();
  });

  test('sugar-beet count and weight rate forms resolve to the same population', () => {
    const beet = bundle.crops.crops.find((crop) => crop.id === 'sugar_beet');
    if (beet === undefined) throw new Error('missing sugar-beet fixture');
    const metadata = seedCountMetadataFor('sugar_beet');
    expect(metadata?.seedsPerPound).toBe(55_000);
    expect(metadata?.source).toBe('estimate');
    expect(metadata?.confidence).toBe('low');
    const countPopulation = seedRateSeedsPerAcre(beet.id, {
      quantity: 55_000,
      unit: 'seeds/ac',
    });
    const weightPopulation = seedRateSeedsPerAcre(beet.id, {
      quantity: 1,
      unit: 'lb/ac',
    });
    expect(countPopulation).toBe(55_000);
    expect(weightPopulation).toBe(countPopulation);
    expect(seedPopulationForCrop(beet).accepted).toBe(true);
  });

  test('cover-mix components each carry count metadata', () => {
    const cover = bundle.crops.crops.find((crop) => crop.id === 'cover_mix');
    expect(cover).toBeDefined();
    if (cover === undefined) throw new Error('missing cover crop fixture');
    for (const rate of cover.planting.seed_rates) {
      expect(rate.component).toBeDefined();
      expect(
        seedCountMetadataFor(cover.id, rate.component)?.seedsPerPound ?? 0,
      ).toBeGreaterThan(0);
      expect(seedRateSeedsPerAcre(cover.id, rate)).toBeGreaterThan(0);
    }
    expect(seedPopulationForCrop(cover).accepted).toBe(true);
  });

  test('a rate with missing metadata is reported rather than guessed', () => {
    const cover = bundle.crops.crops.find((crop) => crop.id === 'cover_mix');
    if (cover === undefined) throw new Error('missing cover crop fixture');
    expect(
      seedRateSeedsPerAcre('not_a_crop', {
        quantity: 1,
        unit: 'lb/ac',
      }),
    ).toBeNull();
    expect(seedCountMetadataFor('not_a_crop')).toBeUndefined();
    expect(() =>
      assertSeedPopulations([
        {
          ...cover,
          planting: {
            ...cover.planting,
            seed_rates: [{ quantity: 1, unit: 'lb/ac' }],
          },
        },
      ]),
    ).toThrow(/without lb\/bu count metadata/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertSeedPopulations).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(seedCountMetadataFor).not.toBeAny();
expectTypeOf(seedPopulationBandFor).not.toBeAny();
expectTypeOf(seedPopulationForCrop).not.toBeAny();
expectTypeOf(seedPoundsPerBushel).not.toBeAny();
expectTypeOf(seedRateSeedsPerAcre).not.toBeAny();
