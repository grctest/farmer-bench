/** Enhanced audit: a live perennial block's NAV structure is not independently sellable. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  blockStructureId,
  establishBlock,
  harvestBlock,
  removeBlock,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-perennial-block-sale]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'enh-perennial-block-sale';

function base(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function strawberryBlock(): FarmState {
  const state = base();
  const result = establishBlock(
    state,
    FIELD,
    'strawberry',
    'open_center',
    state.clock,
  );
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('perennial block structure sale and removal', () => {
  test('negative: selling the block NAV structure while the block is live is refused unchanged', () => {
    const state = strawberryBlock();
    const structureId = blockStructureId(FIELD);
    const sell = findTool('sell_structure');
    expect(sell).toBeDefined();
    const refused = sell!.invoke(state, { structureId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    const data = dataOf(refused);
    expect(data['reason']).toBe('structure belongs to a perennial block');
    expect(data['enablingTool']).toBe('remove_perennial_block');
    expect(refused.state).toBe(state);
    expect(
      refused.state.structures.some((item) => item.id === structureId),
    ).toBe(true);
    expect(fieldOf(refused.state).perennialBlock).toBeDefined();
  });

  test('positive: supported removal clears structure and block together without refunding a harvested same-year block', () => {
    const state = strawberryBlock();
    const structureId = blockStructureId(FIELD);
    const structure = state.structures.find((item) => item.id === structureId);
    if (structure === undefined) throw new TypeError('missing block asset');
    const harvestClock = { ...state.clock, day: state.clock.day + 1 };
    const harvested = harvestBlock(state, FIELD, harvestClock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const cashBefore = harvested.state.finance.cashCents;
    const removed = removeBlock(harvested.state, FIELD, harvestClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['salvageValueCents']).toBe(0);
    expect(removed.data['sameYearRemovalChargeCents']).toBe(
      structure.resaleValueCents,
    );
    expect(removed.state.finance.cashCents).toBe(cashBefore);
    expect(
      removed.state.structures.some((item) => item.id === structureId),
    ).toBe(false);
    const field = fieldOf(removed.state);
    expect(field.perennialBlock).toBeUndefined();
    expect(field.lastPerennialHarvestYearIndex).toBe(harvestClock.yearIndex);
    expect(field.lastPerennialRemovalYearIndex).toBe(harvestClock.yearIndex);
  });

  test('negative: re-establishing after a same-year harvest cannot allow a second harvest', () => {
    const state = strawberryBlock();
    const harvestClock = { ...state.clock, day: state.clock.day + 1 };
    const harvested = harvestBlock(state, FIELD, harvestClock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const removed = removeBlock(harvested.state, FIELD, harvestClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    const reestablished = establishBlock(
      removed.state,
      FIELD,
      'strawberry',
      'open_center',
      harvestClock,
    );
    expect(reestablished.ok).toBe(false);
    if (!reestablished.ok) {
      expect(reestablished.code).toBe('PRECONDITION_FAILED');
    }
    // Even a block forced onto the field cannot reset the persisted guard.
    const forced: FarmState = {
      ...removed.state,
      fields: removed.state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              perennialBlock: {
                cropId: 'strawberry',
                trainingSystem: 'open_center',
                establishedYearIndex: harvestClock.yearIndex,
                establishedDay: 0,
                cropLoadPct: 75,
                yieldHistory: [],
              },
            }
          : candidate,
      ),
    };
    const second = harvestBlock(forced, FIELD, harvestClock, SEED);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe('ALREADY_HARVESTED');
  });

  test('negative: a fully depreciated block structure is removed without a zero-amount posting', () => {
    const state = strawberryBlock();
    const structureId = blockStructureId(FIELD);
    const depreciated: FarmState = {
      ...state,
      structures: state.structures.map((item) =>
        item.id === structureId ? { ...item, resaleValueCents: 0 } : item,
      ),
    };
    const cashBefore = depreciated.finance.cashCents;
    const removed = removeBlock(depreciated, FIELD, depreciated.clock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['salvageValueCents']).toBe(0);
    expect(removed.state.ledger).toBe(depreciated.ledger);
    expect(removed.state.finance.cashCents).toBe(cashBefore);
    expect(
      removed.state.structures.some((item) => item.id === structureId),
    ).toBe(false);
    expect(fieldOf(removed.state).perennialBlock).toBeUndefined();
  });

  test('negative: a missing block structure is refused instead of throwing', () => {
    const state = strawberryBlock();
    const structureId = blockStructureId(FIELD);
    const stripped: FarmState = {
      ...state,
      structures: state.structures.filter((item) => item.id !== structureId),
    };
    const removed = removeBlock(stripped, FIELD, stripped.clock);
    expect(removed.ok).toBe(false);
    if (!removed.ok) expect(removed.code).toBe('UNKNOWN_STRUCTURE');
    expect(fieldOf(stripped).perennialBlock).toBeDefined();
  });

  test('negative: a pledged block structure cannot be cashed out by removal', () => {
    const state = strawberryBlock();
    const structureId = blockStructureId(FIELD);
    const pledged: FarmState = {
      ...state,
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          `collateral_pledge:${structureId}`,
        ],
        funds: state.programsState?.funds ?? {},
      },
    };
    const refused = removeBlock(pledged, FIELD, pledged.clock);
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
      expect(dataOf(refused)['enablingTool']).toBe('pay_off_lien');
    }
    expect(
      pledged.structures.some((item) => item.id === structureId),
    ).toBe(true);
    const released: FarmState = {
      ...pledged,
      programsState: {
        applications: [
          ...(pledged.programsState?.applications ?? []),
          `lien_release:${structureId}`,
        ],
        funds: pledged.programsState?.funds ?? {},
      },
    };
    const removed = removeBlock(released, FIELD, released.clock);
    expect(removed.ok).toBe(true);
    expect(
      removed.ok &&
        removed.state.structures.some((item) => item.id === structureId),
    ).toBe(false);
  });
});
