/** Waste collection due/missed reads stay year-aware across a rollover. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceWasteNightTick,
  collectionMissed,
  wasteCollectionDue,
} from '../../src/farmbench/engine/waste-system.ts';
import { operationsToolEntries } from '../../src/farmbench/tools/registry/operations.ts';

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

function withPickup(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        lastCollectionYearIndex: yearIndex,
        lastCollectionDay: day,
        spills: [],
      },
    },
  };
}

function missedNotices(state: FarmState) {
  return state.notices.filter((notice) => notice.code === 'COLLECTION_MISSED');
}

// @lat: [[unit#Unit test suite#waste-collection-year-aware]]
describe('waste collection across a year rollover', () => {
  test('due and missed comparisons use absolute run days', () => {
    expect(wasteCollectionDue(2, 2, 1, 1)).toBe(true);
    expect(wasteCollectionDue(1, 2, 1, 1)).toBe(false);
    expect(wasteCollectionDue(10, 367, 1, 0)).toBe(true);
    expect(collectionMissed(2, 2, 1, 1)).toBe(false);
    expect(collectionMissed(3, 2, 1, 1)).toBe(true);
  });

  test('a pickup missed before the rollover still raises one notice after it', () => {
    const base = atYearDay(
      withPickup(buildStartingState(catalog), 0, 360),
      1,
      10,
    );
    const next = advanceWasteNightTick(base, base.clock);
    const notices = missedNotices(next);
    expect(notices).toHaveLength(1);
    expect(notices[0]?.enablingTool).toBe('collect_waste');
    expect(next.programsState?.applications).toContain(
      'waste_collection_missed:366',
    );
    const again = advanceWasteNightTick(next, next.clock);
    expect(missedNotices(again)).toHaveLength(1);
    expect(
      again.programsState?.applications.filter(
        (entry) => entry === 'waste_collection_missed:366',
      ),
    ).toHaveLength(1);
  });

  test('the due day itself is not a miss and a fresh pickup clears the clock', () => {
    const dueDay = atYearDay(
      withPickup(buildStartingState(catalog), 0, 360),
      1,
      2,
    );
    expect(
      missedNotices(advanceWasteNightTick(dueDay, dueDay.clock)),
    ).toHaveLength(0);
    const collected = atYearDay(
      withPickup(buildStartingState(catalog), 1, 5),
      1,
      10,
    );
    expect(
      missedNotices(advanceWasteNightTick(collected, collected.clock)),
    ).toHaveLength(0);
  });

  test('waste status keeps a pre-rollover pickup due after the rollover', () => {
    const entry = operationsToolEntries.find(
      (item) => item.tool.name === 'get_waste_status',
    );
    if (entry === undefined) throw new Error('get_waste_status missing');
    const state = atYearDay(
      withPickup(buildStartingState(catalog), 0, 360),
      1,
      10,
    );
    const result = entry.tool.invoke(
      state,
      {},
      { catalog, seed: 'waste-year-aware' },
    );
    const data = result.data as {
      readonly due: boolean;
      readonly collectionDaySource: string;
      readonly nightSweep: {
        readonly due: boolean;
        readonly dueDay: number;
        readonly dueYearIndex: number;
        readonly scheduleAuthority: string;
      };
    };
    expect(data.collectionDaySource).toBe('state_last_collection');
    expect(data.nightSweep).toMatchObject({
      due: true,
      dueDay: 2,
      dueYearIndex: 1,
      scheduleAuthority: 'state_last_collection',
    });
    expect(data.due).toBe(true);
  });

  test('waste inspection still runs after the rollover', () => {
    const base = atYearDay(
      withPickup(buildStartingState(catalog), 0, 360),
      1,
      10,
    );
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        waste: {
          ...base.extendedSystems?.waste,
          lastCollectionYearIndex: 0,
          lastCollectionDay: 360,
          spills: [
            {
              id: 'SPILL-YEAR-AWARE',
              material: 'diesel',
              quantity: 3,
              unit: 'L',
              recordedAt: base.clock,
              reportingThresholdStatus: 'unconfigured',
            },
          ],
        },
      },
    };
    const result = advanceWasteNightTick(state, state.clock);
    expect(
      result.notices.filter((notice) => notice.code === 'WASTE_INSPECTION'),
    ).toHaveLength(1);
  });
});
