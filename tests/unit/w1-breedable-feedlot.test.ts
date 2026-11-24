/** Species coverage for advanced reproduction breeding windows. */
import { describe, expect, test } from 'bun:test';
import { breedable } from '../../src/farmbench/engine/advanced-reproduction.ts';

// @lat: [[livestock-systems#Advanced reproduction]]
describe('breedable species coverage', () => {
  test('feedlot cattle map to the cow breeding window', () => {
    expect(breedable('feedlot')).toBe('cow');
  });

  test('existing species mappings are unchanged', () => {
    expect(breedable('dairy_cow')).toBe('cow');
    expect(breedable('beef_cow_calf')).toBe('cow');
    expect(breedable('sheep')).toBe('ewe');
    expect(breedable('swine')).toBeNull();
    expect(breedable('unknown')).toBeNull();
  });
});
