/** A beneficial release is active for exactly its persistence window. */
import { describe, expect, test } from 'bun:test';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  isActiveBeneficialRelease,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

// @lat: [[unit-engine#Engine unit tests#beneficial-window]]
const catalog = await loadCatalogBundle();
const clock = { yearIndex: 0, day: 100, phase: 'morning' as const, ticks: 396 };

describe('beneficial persistence window', () => {
  test('the release lasts exactly persistenceDays, inclusive', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const withStand = {
      ...state,
      fields: [
        { ...field, cropStand: { cropId: 'soybean' } } as (typeof state.fields)[number],
        ...state.fields.slice(1),
      ],
    };
    const result = releaseBeneficials(withStand, field.id, 'lady_beetle', clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const released = result.state.fields
      .find((item) => item.id === field.id)
      ?.beneficials?.[0];
    expect(released).toBeDefined();
    if (released === undefined) return;
    const persistenceDays = BENEFICIAL_PROFILES.lady_beetle.persistenceDays;
    expect(released.untilDay).toBe(clock.day + persistenceDays - 1);

    const lastDay = { ...clock, day: released.untilDay };
    expect(isActiveBenefitRelease(lastDay, released)).toBe(true);
    expect(
      activeBeneficialReleaseView(
        result.state.fields.find((item) => item.id === field.id)!,
        lastDay,
      )[0]?.daysRemaining,
    ).toBe(1);

    const expired = { ...clock, day: released.untilDay + 1 };
    expect(isActiveBenefitRelease(expired, released)).toBe(false);
  });

  function isActiveBenefitRelease(
    clockValue: typeof clock,
    release: { untilDay: number },
  ) {
    return isActiveBeneficialRelease(
      {
        id: 'B',
        beneficialId: 'lady_beetle',
        releasedYearIndex: clock.yearIndex,
        releasedDay: clock.day,
        untilDay: release.untilDay,
      },
      clockValue,
    );
  }
});
