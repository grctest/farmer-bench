import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { createMarketSystem } from '../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  binPrepSpoilageMultiplier,
  binPrepStampMatchesYear,
} from '../src/farmbench/engine/storage-logistics.ts';
import { storageToolEntries } from '../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-root#Top-level tests#storage-bin-prep]]
const catalog = await loadCatalogBundle();
const SEED = 'storage-bin-prep';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function manageStorage(state: FarmState, args: unknown) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function statusRow(result: { data: unknown }): Record<string, unknown> {
  const rows = dataOf(result)['structures'];
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('bin_prep_status returned no structures');
  }
  return rows[0] as Record<string, unknown>;
}

describe('bin-prep spoilage stamp', () => {
  test('a stamp prices any run day within the 180-day freshness window', () => {
    const baited = {
      lastBinPrepYearIndex: 0,
      lastBinPrepDay: 360,
      binBaited: true,
    };
    expect(binPrepStampMatchesYear(baited, { yearIndex: 0, day: 360 })).toBe(
      true,
    );
    expect(binPrepSpoilageMultiplier(baited, { yearIndex: 0, day: 360 })).toBe(
      BIN_PREP_MULTIPLIER_BAITED,
    );
    // Freshness is measured on absolute run days, so a November prep still
    // prices the January bin inside the 180-day window (F-04).
    expect(binPrepStampMatchesYear(baited, { yearIndex: 1, day: 10 })).toBe(
      true,
    );
    expect(binPrepSpoilageMultiplier(baited, { yearIndex: 1, day: 10 })).toBe(
      BIN_PREP_MULTIPLIER_BAITED,
    );
    // Past the freshness window the stamp prices as unprepped again.
    expect(binPrepStampMatchesYear(baited, { yearIndex: 1, day: 200 })).toBe(
      false,
    );
    expect(binPrepSpoilageMultiplier(baited, { yearIndex: 1, day: 200 })).toBe(
      BIN_PREP_MULTIPLIER_UNPREPPED,
    );
    expect(
      binPrepSpoilageMultiplier(
        { ...baited, binBaited: false },
        { yearIndex: 0, day: 360 },
      ),
    ).toBe(BIN_PREP_MULTIPLIER_PREPPED);
  });
});

describe('prep_bin idempotency keys on the full day and bait flag', () => {
  test('an identical same-day prep is a no-op carrying the persisted stamp', () => {
    const before = baseState();
    const first = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: false,
    });
    expect(first.code).toBe('OK');
    expect(first.state).not.toBe(before);
    const firstStamp = dataOf(first)['prepStamp'];
    expect(typeof firstStamp).toBe('string');

    const second = manageStorage(first.state, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: false,
    });
    expect(second.code).toBe('OK');
    expect(second.state).toBe(first.state);
    expect(dataOf(second)).toMatchObject({
      alreadyPrepped: true,
      baited: false,
      costCents: 0,
      ownerHours: 0,
      prepStamp: firstStamp,
    });
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
    expect(second.state.ledger.postings.length).toBe(
      first.state.ledger.postings.length,
    );
  });

  test('a later-day bait upgrade charges again and arms the baited multiplier', () => {
    const before = baseState();
    const first = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: false,
    });
    expect(first.code).toBe('OK');
    const nextDay: FarmState = {
      ...first.state,
      clock: {
        ...first.state.clock,
        day: first.state.clock.day + 1,
      },
    };
    const upgrade = manageStorage(nextDay, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: true,
    });
    expect(upgrade.code).toBe('OK');
    expect(dataOf(upgrade)).not.toHaveProperty('alreadyPrepped', true);
    expect(dataOf(upgrade)).toMatchObject({
      baited: true,
      costCents: BIN_PREP_COST_CENTS,
    });
    expect(upgrade.state.finance.cashCents).toBe(
      nextDay.finance.cashCents - BIN_PREP_COST_CENTS,
    );
    const stamped = upgrade.state.structures.find(
      (structure) => structure.id === 'grain_bin_hopper',
    );
    expect(stamped).toMatchObject({
      lastBinPrepYearIndex: nextDay.clock.yearIndex,
      lastBinPrepDay: nextDay.clock.day,
      binBaited: true,
    });
    expect(binPrepSpoilageMultiplier(stamped, upgrade.state.clock)).toBe(
      BIN_PREP_MULTIPLIER_BAITED,
    );
  });

  test('caller-supplied date keys never author the stamp', () => {
    const before = baseState();
    const result = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      yearIndex: 42,
      day: 300,
      lastBinPrepYearIndex: 42,
      lastBinPrepDay: 300,
      preppedYearIndex: 42,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)).toMatchObject({
      preppedYearIndex: before.clock.yearIndex,
      preppedDay: before.clock.day,
    });
    expect(
      result.state.structures.find(
        (structure) => structure.id === 'grain_bin_hopper',
      ),
    ).toMatchObject({
      lastBinPrepYearIndex: before.clock.yearIndex,
      lastBinPrepDay: before.clock.day,
    });
  });

  test('a new year permits a fresh stamp and a fresh charge', () => {
    const before = baseState();
    const first = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    const nextYear: FarmState = {
      ...first.state,
      clock: {
        ...first.state.clock,
        yearIndex: first.state.clock.yearIndex + 1,
        day: 1,
      },
    };
    const second = manageStorage(nextYear, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(second.code).toBe('OK');
    expect(dataOf(second)).not.toHaveProperty('alreadyPrepped', true);
    expect(second.state.finance.cashCents).toBe(
      nextYear.finance.cashCents - BIN_PREP_COST_CENTS,
    );
    expect(
      second.state.structures.find(
        (structure) => structure.id === 'grain_bin_hopper',
      ),
    ).toMatchObject({
      lastBinPrepYearIndex: nextYear.clock.yearIndex,
      lastBinPrepDay: nextYear.clock.day,
    });
  });
});

describe('bin_prep_status', () => {
  test('publishes the persisted stamp and whether it prices the current year', () => {
    const before = baseState();
    const empty = manageStorage(before, {
      action: 'bin_prep_status',
      structureId: 'grain_bin_hopper',
    });
    expect(empty.code).toBe('OK');
    expect(empty.state).toBe(before);
    expect(statusRow(empty)).toMatchObject({
      structureId: 'grain_bin_hopper',
      prepStamp: null,
      stampMatchesYear: false,
    });

    const prepped = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    const status = manageStorage(prepped.state, {
      action: 'bin_prep_status',
      structureId: 'grain_bin_hopper',
    });
    expect(statusRow(status)).toMatchObject({
      structureId: 'grain_bin_hopper',
      lastBinPrepYearIndex: before.clock.yearIndex,
      lastBinPrepDay: before.clock.day,
      prepStamp: `${before.clock.yearIndex}:${before.clock.day}`,
      stampMatchesYear: true,
    });
    expect(dataOf(status)['currentYearIndex']).toBe(before.clock.yearIndex);
  });

  test('a carried-over stamp still matches after the year rolls inside 180 d', () => {
    const before = baseState();
    const lateSeason: FarmState = {
      ...before,
      clock: { ...before.clock, yearIndex: 0, day: 300 },
    };
    const prepped = manageStorage(lateSeason, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    const rolled: FarmState = {
      ...prepped.state,
      clock: {
        ...prepped.state.clock,
        yearIndex: 1,
        day: 1,
      },
    };
    const status = manageStorage(rolled, {
      action: 'bin_prep_status',
      structureId: 'grain_bin_hopper',
    });
    expect(statusRow(status)['stampMatchesYear']).toBe(true);
    expect(statusRow(status)['prepStamp']).toBe('0:300');
  });
});

describe('cross-year stamp keeps cutting Night shrink inside the freshness window', () => {
  function nightState(
    prep: { readonly yearIndex: number; readonly day: number } | undefined,
  ): FarmState {
    const base = baseState();
    return {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 10, phase: 'night' as const },
      runConfig: { rulesetId: 'realism_v1' },
      structures: [
        ...base.structures,
        {
          id: 'BIN-CARRY',
          name: 'Carried-over prep bin',
          capacity: 20_000,
          capacityUnit: 'bu',
          condition: 80,
          resaleValueCents: 800_000,
          ...(prep === undefined
            ? {}
            : {
                lastBinPrepYearIndex: prep.yearIndex,
                lastBinPrepDay: prep.day,
                binBaited: true,
              }),
        },
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-CARRY',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 15,
          storageStructureId: 'BIN-CARRY',
        },
      ],
    };
  }

  function keptAfterNight(state: FarmState): number {
    const after = createMarketSystem().run(state, {
      completedClock: state.clock,
      seed: SEED,
    }) as FarmState;
    return (
      after.inventory.find((lot) => lot.id === 'L-CARRY')?.quantity ??
      Number.NaN
    );
  }

  test('a carried-over baited stamp still takes the baited decay path', () => {
    const carried = keptAfterNight(nightState({ yearIndex: 0, day: 360 }));
    const neverPrepped = keptAfterNight(nightState(undefined));
    const currentYear = keptAfterNight(nightState({ yearIndex: 1, day: 2 }));
    expect(carried).toBe(currentYear);
    expect(currentYear).toBeGreaterThan(neverPrepped);
    expect(carried).toBeLessThan(10_000);
  });
});
