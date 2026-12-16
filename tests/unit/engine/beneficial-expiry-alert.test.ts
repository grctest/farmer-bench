/** A beneficial release nearing expiry raises one actionable alert. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { beneficialExpiryAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#beneficial-expiry-alert]]
const catalog = await loadCatalogBundle();
const clock = { yearIndex: 0, day: 100, phase: 'morning' as const, ticks: 396 };

function stateWithRelease(untilDay: number): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  return {
    ...state,
    clock,
    fields: [
      {
        ...field,
        beneficials: [
          {
            id: 'B-ALERT',
            beneficialId: 'lady_beetle',
            releasedYearIndex: 0,
            releasedDay: 1,
            untilDay,
          },
        ],
      },
      ...state.fields.slice(1),
    ] as FarmState['fields'],
  };
}

describe('beneficial expiry alert', () => {
  test('an expiring release alerts once with the release tool', () => {
    const alerts = beneficialExpiryAlerts(stateWithRelease(clock.day + 2));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.id).toBe('beneficial:F-001:B-ALERT');
    expect(alerts[0]?.severity).toBe('medium');
    expect(alerts[0]?.enablingTool).toBe('release_beneficials');
  });

  test('the last active day is high severity', () => {
    const alerts = beneficialExpiryAlerts(stateWithRelease(clock.day));
    expect(alerts[0]?.severity).toBe('high');
  });

  test('a release with more than three days left does not alert', () => {
    expect(beneficialExpiryAlerts(stateWithRelease(clock.day + 10))).toEqual(
      [],
    );
  });

  test('an expired release does not alert', () => {
    expect(beneficialExpiryAlerts(stateWithRelease(clock.day - 1))).toEqual([]);
  });
});
