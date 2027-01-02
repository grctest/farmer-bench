/** Spill liability accrues its capped remainder across Nights without re-charging. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceWasteNightTick,
  WASTE_NIGHT_LIABILITY_CAP_CENTS,
  wasteLiabilityPostedKey,
} from '../../src/farmbench/engine/waste-system.ts';

const catalog = await loadCatalogBundle();

function atYearDay(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  const clock = {
    ...state.clock,
    yearIndex,
    day,
    phase: 'night' as const,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return { ...state, clock };
}

function withSpill(state: FarmState, quantity: number): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        spills: [
          {
            id: 'SPILL-CAP',
            material: 'diesel',
            quantity,
            unit: 'L',
            recordedAt: { ...state.clock },
            reportingThresholdStatus: 'unconfigured',
          },
        ],
      },
    },
  };
}

// @lat: [[unit#Unit test suite#waste-spill-liability-accrual]]
describe('waste spill liability accrual', () => {
  test('successive Nights post the remainder under the per-tick cap, never more than the liability', () => {
    const start = atYearDay(withSpill(buildStartingState(catalog), 200), 0, 1);
    const finesBefore = accountBalanceCents(start.ledger, 'fines');

    const day1 = advanceWasteNightTick(start, start.clock);
    expect(accountBalanceCents(day1.ledger, 'fines') - finesBefore).toBe(
      WASTE_NIGHT_LIABILITY_CAP_CENTS,
    );

    const atDay2 = atYearDay(day1, 0, 2);
    const day2 = advanceWasteNightTick(atDay2, atDay2.clock);
    expect(accountBalanceCents(day2.ledger, 'fines') - finesBefore).toBe(
      100_000,
    );
    expect(
      day2.programsState?.funds[wasteLiabilityPostedKey('SPILL-CAP')],
    ).toBe(100_000);
    expect(
      day2.notices.filter((notice) => notice.code === 'SPILL_PENALTY'),
    ).toHaveLength(2);

    const atDay3 = atYearDay(day2, 0, 3);
    const day3 = advanceWasteNightTick(atDay3, atDay3.clock);
    expect(accountBalanceCents(day3.ledger, 'fines') - finesBefore).toBe(
      100_000,
    );
    expect(
      day3.notices.filter((notice) => notice.code === 'SPILL_PENALTY'),
    ).toHaveLength(2);

    const atNextYear = atYearDay(day3, 1, 1);
    const rolled = advanceWasteNightTick(atNextYear, atNextYear.clock);
    // The spill liability stays capped at the penalty across the rollover; a
    // separate overdue notice-to-comply fine may accrue on the same Night.
    expect(
      rolled.programsState?.funds[wasteLiabilityPostedKey('SPILL-CAP')],
    ).toBe(100_000);
    expect(
      rolled.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Spill penalty:'),
      ),
    ).toHaveLength(
      day3.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Spill penalty:'),
      ).length,
    );
  });

  test('containment stops accrual and keeps prior postings', () => {
    const start = atYearDay(withSpill(buildStartingState(catalog), 200), 0, 1);
    const finesBefore = accountBalanceCents(start.ledger, 'fines');
    const first = advanceWasteNightTick(start, start.clock);
    const contained: FarmState = {
      ...first,
      extendedSystems: {
        ...first.extendedSystems,
        waste: {
          ...first.extendedSystems?.waste,
          spills: (first.extendedSystems?.waste?.spills ?? []).map((spill) => ({
            ...spill,
            containedAt: { ...first.clock },
          })),
        },
      },
    };
    const atDay2 = atYearDay(contained, 0, 2);
    const second = advanceWasteNightTick(atDay2, atDay2.clock);
    expect(accountBalanceCents(second.ledger, 'fines') - finesBefore).toBe(
      WASTE_NIGHT_LIABILITY_CAP_CENTS,
    );
  });
});
