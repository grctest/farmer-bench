/** Enhanced audit: a same-year second crop must not violate the field-history invariant. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  mergeFieldZoneHistoriesToField,
  rotationAcceptance,
  withFieldHistory,
  withFieldHistoryOncePerCropYear,
} from '../../../src/farmbench/engine/field-history.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertHistoryAndGradedLots } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-field-history-invariant]]
const catalog = await loadCatalogBundle();

function firstField(): FarmState['fields'][number] {
  const field = buildStartingState(catalog).fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return field;
}

function stateWithFirstField(field: FarmState['fields'][number]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((candidate, index) =>
      index === 0 ? field : candidate,
    ),
  };
}

describe('field history year authority', () => {
  test('a wheat harvest then double-crop soybean in one year passes', () => {
    const wheat = withFieldHistory(firstField(), 'winter_wheat', 0, 90);
    const doubleCropped = withFieldHistory(wheat, 'soybean', 0, 55);
    const state = stateWithFirstField(doubleCropped);
    expect(() => assertHistoryAndGradedLots(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
    const history = state.fields[0]?.fieldHistory ?? [];
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ cropId: 'soybean', yearIndex: 0 });
  });

  test('a terminated cover then a cash harvest in one year passes', () => {
    const terminated = withFieldHistoryOncePerCropYear(
      firstField(),
      'cover_mix',
      0,
      40,
    );
    const harvested = withFieldHistory(terminated, 'corn', 0, 180);
    const state = stateWithFirstField(harvested);
    expect(() => assertStateInvariants(state)).not.toThrow();
    expect(state.fields[0]?.fieldHistory).toEqual([
      { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
    ]);
  });

  test('a zero-interval crop planted twice in one year keeps a finite penalty', () => {
    const acceptance = rotationAcceptance({
      history: [{ cropId: 'cover_mix', yearIndex: 0 }],
      cropId: 'cover_mix',
      currentYearIndex: 0,
    });
    expect(acceptance.requiredIntervalYears).toBe(0);
    expect(Number.isFinite(acceptance.penaltyFactor)).toBe(true);
    expect(acceptance.penaltyFactor).toBe(0.96);
  });

  test('the zoned merge keeps the latest crop per year', () => {
    expect(
      mergeFieldZoneHistoriesToField({
        'Z-01': [{ cropId: 'winter_wheat', yearIndex: 0 }],
        'Z-02': [{ cropId: 'soybean', yearIndex: 0 }],
      }),
    ).toEqual([{ cropId: 'soybean', yearIndex: 0 }]);
  });
});

describe('corrupt field history is still rejected', () => {
  test('a duplicated identical record throws', () => {
    const field = withFieldHistory(firstField(), 'corn', 0, 150);
    const duplicated = {
      ...field,
      fieldHistory: [
        { cropId: 'corn', yearIndex: 0, yieldPerAcre: 150 },
        { cropId: 'corn', yearIndex: 0, yieldPerAcre: 150 },
      ],
    };
    expect(() =>
      assertHistoryAndGradedLots(stateWithFirstField(duplicated)),
    ).toThrow(/field history/);
  });

  test('a backwards year throws', () => {
    const backwards = {
      ...firstField(),
      fieldHistory: [
        { cropId: 'corn', yearIndex: 1, yieldPerAcre: 150 },
        { cropId: 'soybean', yearIndex: 0, yieldPerAcre: 50 },
      ],
    };
    expect(() =>
      assertHistoryAndGradedLots(stateWithFirstField(backwards)),
    ).toThrow(/field history/);
  });

  test('a negative yield throws', () => {
    const negative = {
      ...firstField(),
      fieldHistory: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: -1 }],
    };
    expect(() =>
      assertHistoryAndGradedLots(stateWithFirstField(negative)),
    ).toThrow(/field history/);
  });
});
