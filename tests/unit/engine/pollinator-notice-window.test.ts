/** A late-season pollinator notice survives the crop-year boundary. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  POLLINATOR_NOTICE_VALID_DAYS,
  pollinatorNoticeActive,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#pollination]]
const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const fieldId = base.fields[0]?.id ?? 'F-001';

const clockAt = (yearIndex: number, day: number) => ({
  ...base.clock,
  yearIndex,
  day,
  ticks: yearIndex * 1460 + (day - 1) * 4,
});

const withNotice = (yearIndex: number, day: number): FarmState =>
  ({
    ...base,
    apiary: [
      {
        colony: {
          id: 'APIARY-1',
          healthPct: 80,
          population: 20_000,
          honeyKg: 0,
          miteLevel: 0.1,
        },
        valueCents: 25_000,
      },
    ],
    extendedSystems: {
      ...(base.extendedSystems ?? {}),
      sprayerHygiene: {
        machines: [],
        notices: [
          {
            id: `POLL-${yearIndex}-${day}-${fieldId}-0`,
            fieldId,
            apiaryId: 'APIARY-1',
            yearIndex,
            day,
          },
        ],
      },
    },
  }) as unknown as FarmState;

describe('pollinator notice validity window', () => {
  test('a notice posted on the last day stays valid into the next year', () => {
    const state = withNotice(0, 365);
    // Absolute-day window, not same-year equality.
    expect(pollinatorNoticeActive(state, fieldId, clockAt(1, 1))).toBe(true);
    expect(
      pollinatorNoticeActive(
        state,
        fieldId,
        clockAt(1, Math.min(365, POLLINATOR_NOTICE_VALID_DAYS + 2)),
      ),
    ).toBe(false);
  });
});
