/** Beneficial settlement credits a release targeting any pressured guild. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldPestSuppression } from '../../../src/farmbench/engine/agronomy.ts';
import { pestProfileIdsForPressure } from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#pest-profile-pressure-ids]]
const catalog = await loadCatalogBundle();
const clock = { yearIndex: 0, day: 50, phase: 'morning' as const, ticks: 196 };

function cornFieldWithLacewing(): FarmState['fields'][number] {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  return {
    ...field,
    cropStand: {
      cropId: 'corn',
    } as NonNullable<(typeof field)['cropStand']>,
    beneficials: [
      {
        id: 'B-TEST',
        beneficialId: 'lacewing',
        releasedYearIndex: 0,
        releasedDay: 1,
        untilDay: 365,
      },
    ],
  } as (typeof field);
}

describe('pest profile pressure ids', () => {
  test('every pressured guild of the crop is included', () => {
    const ids = pestProfileIdsForPressure('corn', {
      weeds: 0,
      insects: 0.4,
      disease: 0.2,
    });
    expect(ids).toContain('corn_rootworm');
    expect(ids).toContain('gray_leaf_spot');
  });

  test('a persisted settled profile is retained even at zero pressure', () => {
    expect(
      pestProfileIdsForPressure(
        'corn',
        { weeds: 0, insects: 0, disease: 0 },
        { settledProfileId: 'corn_rootworm' },
      ),
    ).toEqual(['corn_rootworm']);
  });

  test('a release targeting the non-settled guild is credited', () => {
    const field = cornFieldWithLacewing();
    const ids = pestProfileIdsForPressure('corn', {
      weeds: 0,
      insects: 0.4,
      disease: 0.2,
    });
    // The settled profile is gray leaf spot; the lacewing targets rootworm.
    const settledOnly = fieldPestSuppression(field, 'corn', clock, [
      'gray_leaf_spot',
    ]);
    const everyPressuredGuild = fieldPestSuppression(field, 'corn', clock, ids);
    expect(settledOnly).toBe(1);
    expect(everyPressuredGuild).toBeLessThan(1);
  });
});
