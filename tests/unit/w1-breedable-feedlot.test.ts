/** Species coverage for advanced reproduction breeding windows. */
import { describe, expect, test } from 'bun:test';
import { breedable } from '../../src/farmbench/engine/advanced-reproduction.ts';
import { herdBreedingSpecies } from '../../src/farmbench/engine/livestock-breeding.ts';

// @lat: [[livestock-systems#Advanced reproduction]]
describe('breedable species coverage', () => {
  test('feedlot finishing cattle do not enter the breeding window', () => {
    expect(breedable('feedlot')).toBeNull();
    expect(herdBreedingSpecies('feedlot')).toBeNull();
  });

  test('existing species mappings are unchanged', () => {
    expect(breedable('dairy_cow')).toBe('cow');
    expect(breedable('beef_cow_calf')).toBe('cow');
    expect(breedable('sheep')).toBe('ewe');
    expect(breedable('swine')).toBeNull();
    expect(breedable('unknown')).toBeNull();
  });
});
