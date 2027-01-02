/** Acceptance regressions for processing/post-harvest idempotence and retention fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  buildPostharvestLine,
  MAX_POSTHARVEST_LINES,
  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
  POSTHARVEST_MAX_RETAINED_DAY_KEYS,
  POSTHARVEST_PROCESSING_WINDOW_DAYS,
  processHarvestLot,
  pruneProcessedDays,
} from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  processValueAddedBatch,
} from '../../src/farmbench/engine/value-added-processing.ts';

const catalog = await loadCatalogBundle();

/** Starting state with enough cash to build any line and process any lot. */
async function richState(): Promise<FarmState> {
  const base = buildStartingState(catalog);
  const funding = 500_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: funding },
    { accountId: 'owner_equity', direction: 'credit', amountCents: funding },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** A post-harvest state with one wash/pack line and one oversized potato lot. */
async function postharvestState() {
  const state = await richState();
  const built = buildPostharvestLine(state, 'wash_pack', state.clock);
  if (!built.ok) throw new TypeError('line build failed');
  const lineId =
    built.state.extendedSystems?.postharvest?.lines[0]?.id ?? 'POST-0-1';
  const withLot: FarmState = {
    ...built.state,
    inventory: [
      {
        id: 'LOT-SPLIT',
        productId: 'potato',
        quantity: 10_000,
        unit: 'kg',
        valueCents: 100_000,
      },
      ...built.state.inventory,
    ],
  };
  return { state: withLot, lineId };
}

// @lat: [[unit-engine#Processing fix acceptance]]
describe('processing fixes: duplicate build guards', () => {
  test('a second value-added build of the same kind is refused without posting capital', async () => {
    const state = await richState();
    const first = buildProcessingLine(state, 'cheese', state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first build failed');
    const before = first.state;
    const ledgerBefore = before.ledger;
    const structuresBefore = before.structures;
    const repeat = buildProcessingLine(before, 'cheese', before.clock);
    expect(repeat).toMatchObject({ ok: false, code: 'ALREADY_INSTALLED' });
    expect('state' in repeat).toBe(false);
    expect(before.ledger).toBe(ledgerBefore);
    expect(before.structures).toBe(structuresBefore);
    const other = buildProcessingLine(before, 'butter', before.clock);
    expect(other.ok).toBe(true);
  });

  test('a second post-harvest build of the same kind is allowed and the shared cap is reachable', async () => {
    const state = await richState();
    const first = buildPostharvestLine(state, 'wash_pack', state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first build failed');
    const before = first.state;
    const second = buildPostharvestLine(before, 'wash_pack', before.clock);
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second build failed');
    const lines = second.state.extendedSystems?.postharvest?.lines ?? [];
    expect(lines).toHaveLength(2);
    expect(new Set(lines.map((line) => line.id)).size).toBe(2);
    expect(
      new Set(second.state.structures.map((structure) => structure.id)).size,
    ).toBe(second.state.structures.length);
    // Install up to MAX_POSTHARVEST_LINES (8) and confirm the ninth is refused.
    let capped = second.state;
    while (
      (capped.extendedSystems?.postharvest?.lines.length ?? 0) <
      MAX_POSTHARVEST_LINES
    ) {
      const next = buildPostharvestLine(capped, 'hydro_cooler', capped.clock);
      if (!next.ok) throw new TypeError(`fill build failed: ${next.code}`);
      capped = next.state;
    }
    const over = buildPostharvestLine(capped, 'wash_pack', capped.clock);
    expect(over).toMatchObject({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
    expect('state' in over).toBe(false);
  });
});

describe('processing fixes: graded lot identity and retention', () => {
  test('a second partial pass mints a unique graded id and passes invariants', async () => {
    const { state, lineId } = await postharvestState();
    const first = processHarvestLot(state, 'LOT-SPLIT', lineId, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first pass failed');
    const second = processHarvestLot(first.state, 'LOT-SPLIT', lineId, {
      ...state.clock,
      day: state.clock.day + 1,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second pass failed');
    const graded = second.state.inventory.filter((lot) =>
      lot.id.includes('-GRADED'),
    );
    expect(graded).toHaveLength(2);
    expect(new Set(graded.map((lot) => lot.id)).size).toBe(2);
    expect(graded.every((lot) => lot.grade === 'A')).toBe(true);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a fully consumed raw lot cannot be graded twice', async () => {
    const state = await richState();
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    if (!built.ok) throw new TypeError('line build failed');
    const lineId =
      built.state.extendedSystems?.postharvest?.lines[0]?.id ?? 'POST-0-1';
    const withLot: FarmState = {
      ...built.state,
      inventory: [
        {
          id: 'LOT-SMALL',
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        },
        ...built.state.inventory,
      ],
    };
    const first = processHarvestLot(withLot, 'LOT-SMALL', lineId, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first pass failed');
    const repeat = processHarvestLot(
      first.state,
      'LOT-SMALL',
      lineId,
      state.clock,
    );
    expect(repeat).toMatchObject({ ok: false, code: 'UNKNOWN_ID' });
    expect('state' in repeat).toBe(false);
  });

  test('processed-day retention caps at three keys inside the seven-day window', async () => {
    expect(POSTHARVEST_PROCESSING_WINDOW_DAYS).toBe(7);
    expect(POSTHARVEST_MAX_RETAINED_DAY_KEYS).toBe(3);
    expect(POSTHARVEST_GRADED_SHELF_LIFE_DAYS).toBe(7);
    const { state, lineId } = await postharvestState();
    const staged: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        postharvest: {
          lines: state.extendedSystems?.postharvest?.lines ?? [],
          processedKg: {
            '0:1': { [lineId]: 1 },
            '0:2': { [lineId]: 1 },
            '0:3': { [lineId]: 1 },
            '0:4': { [lineId]: 1 },
          },
        },
      },
    };
    const clock = { ...state.clock, day: 5 };
    const processed = processHarvestLot(staged, 'LOT-SPLIT', lineId, clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('processing failed');
    const keys = Object.keys(
      processed.state.extendedSystems?.postharvest?.processedKg ?? {},
    );
    expect(keys.length).toBeLessThanOrEqual(POSTHARVEST_MAX_RETAINED_DAY_KEYS);
    expect(keys).toContain('0:5');
    expect(() => assertStateInvariants(processed.state)).not.toThrow();
    const pruned = pruneProcessedDays(
      {
        '0:1': { [lineId]: 1 },
        '0:2': { [lineId]: 1 },
        '0:3': { [lineId]: 1 },
        '0:4': { [lineId]: 1 },
      },
      clock,
    );
    expect(Object.keys(pruned ?? {}).length).toBe(3);
  });

  test('a hand-built four-key state still fails the invariant', async () => {
    const { state } = await postharvestState();
    const invalid: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        postharvest: {
          lines: state.extendedSystems?.postharvest?.lines ?? [],
          processedKg: {
            '0:1': {},
            '0:2': {},
            '0:3': {},
            '0:4': {},
          },
        },
      },
    };
    expect(() => assertStateInvariants(invalid)).toThrow();
    expect(invalid.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('processing fixes: duplicate batch guard', () => {
  test('repeating a batch on the same live raw lot is refused once capacity is spent', async () => {
    const state = await richState();
    const built = buildProcessingLine(state, 'cheese', state.clock);
    if (!built.ok) throw new TypeError('line build failed');
    const lineId = built.state.extendedSystems?.valueAdded?.lines[0]?.id ?? '';
    const withLot: FarmState = {
      ...built.state,
      inventory: [
        {
          id: 'LOT-MILK',
          productId: 'milk',
          quantity: 200,
          unit: 'kg',
          valueCents: 1_000_000,
        },
        ...built.state.inventory,
      ],
    };
    const first = processValueAddedBatch(
      withLot,
      lineId,
      'LOT-MILK',
      withLot.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('batch failed');
    const before = first.state;
    // The first pass used the line's 120 kg daily capacity; the remainder is
    // not a duplicate batch, but the same-day repeat is refused on capacity.
    const repeat = processValueAddedBatch(
      first.state,
      lineId,
      'LOT-MILK',
      first.state.clock,
    );
    expect(repeat).toMatchObject({ ok: false, code: 'CAPACITY_EXCEEDED' });
    expect('state' in repeat).toBe(false);
    expect(before.ledger).toBe(first.state.ledger);
    expect(first.state.extendedSystems?.valueAdded?.batches.length).toBe(1);
  });
});

describe('processing fixes: ledger reconciliation', () => {
  test('a shelf-life spoilage pass posts one balanced cash-neutral write-down', async () => {
    const state = await richState();
    const built = buildProcessingLine(state, 'cheese', state.clock);
    if (!built.ok) throw new TypeError('line build failed');
    const lineId = built.state.extendedSystems?.valueAdded?.lines[0]?.id ?? '';
    const withLot: FarmState = {
      ...built.state,
      inventory: [
        {
          id: 'LOT-MILK-SPOIL',
          productId: 'milk',
          quantity: 50,
          unit: 'kg',
          valueCents: 500_000,
        },
        ...built.state.inventory,
      ],
    };
    const processed = processValueAddedBatch(
      withLot,
      lineId,
      'LOT-MILK-SPOIL',
      withLot.clock,
    );
    if (!processed.ok) throw new TypeError('batch failed');
    const output = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    if (output === undefined) throw new TypeError('no output lot');
    const cashBefore = processed.state.finance.cashCents;
    const laterClock = {
      ...withLot.clock,
      yearIndex: withLot.clock.yearIndex + 1,
    };
    const spoiled = advanceProcessingNight(processed.state, laterClock);
    const afterLot = spoiled.inventory.find((lot) => lot.id === output.id);
    expect(afterLot?.valueCents).toBe(Math.round(output.valueCents * 0.4));
    expect(spoiled.finance.cashCents).toBe(cashBefore);
    expect(spoiled.finance.cashCents).toBe(
      accountBalanceCents(spoiled.ledger, 'cash'),
    );
    const writeDowns = spoiled.ledger.postings.filter((posting) =>
      posting.memo.includes('shelf-life write-down'),
    );
    expect(writeDowns).toHaveLength(1);
    expect(writeDowns[0]?.entries).toEqual([
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: output.valueCents - Math.round(output.valueCents * 0.4),
      },
      {
        accountId: 'inventory',
        direction: 'credit',
        amountCents: output.valueCents - Math.round(output.valueCents * 0.4),
      },
    ]);
    const twice = advanceProcessingNight(spoiled, laterClock);
    expect(
      twice.inventory.find((lot) => lot.id === output.id)?.valueCents,
    ).toBe(afterLot?.valueCents);
    expect(twice.ledger.postings).toHaveLength(spoiled.ledger.postings.length);
  });
});
