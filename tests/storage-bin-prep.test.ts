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
  test('a stamp prices only the completed year it was written in', () => {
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
    expect(binPrepStampMatchesYear(baited, { yearIndex: 1, day: 10 })).toBe(
      false,
    );
    expect(binPrepSpoilageMultiplier(baited, { yearIndex: 1, day: 10 })).toBe(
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

describe('prep_bin once-per-year stamp', () => {
  test('a repeat in the same year is a no-op carrying the persisted stamp', () => {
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
      baited: true,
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

  test('a carried-over stamp no longer matches after the year rolls', () => {
    const before = baseState();
    const prepped = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    const rolled: FarmState = {
      ...prepped.state,
      clock: {
        ...prepped.state.clock,
        yearIndex: prepped.state.clock.yearIndex + 1,
        day: 1,
      },
    };
    const status = manageStorage(rolled, {
      action: 'bin_prep_status',
      structureId: 'grain_bin_hopper',
    });
    expect(statusRow(status)['stampMatchesYear']).toBe(false);
    expect(statusRow(status)['prepStamp']).toBe(
      `${before.clock.yearIndex}:${before.clock.day}`,
    );
  });
});

describe('cross-year stamp does not cut Night shrink', () => {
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

  test('a carried-over baited stamp takes the unprepped decay path', () => {
    const carried = keptAfterNight(nightState({ yearIndex: 0, day: 360 }));
    const neverPrepped = keptAfterNight(nightState(undefined));
    const currentYear = keptAfterNight(nightState({ yearIndex: 1, day: 2 }));
    expect(carried).toBe(neverPrepped);
    expect(currentYear).toBeGreaterThan(carried);
    expect(carried).toBeLessThan(10_000);
  });
});
