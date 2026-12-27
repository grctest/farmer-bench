/** Round-109 agent-2 sweep: bearings year and structure value on the block view. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { establishBlock } from '../../src/farmbench/engine/perennial-blocks.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function fundedBase(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'R109 working capital',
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
    finance: { ...state.finance, cashCents: accountBalanceCents(ledger, 'cash') },
  };
}

describe('perennial bearing year and structure value', () => {
  test('publishes the bearing year and structure value on the block view', () => {
    const state = fundedBase();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const established = establishBlock(
      state,
      field.id,
      'apple',
      'open_center',
      state.clock,
    );
    if (!established.ok) throw new Error(established.code);
    const observation = buildObservation(established.state, { seed: 'r109' });
    const block = observation.fields.find(
      (row) => row.perennialBlock !== undefined,
    )?.perennialBlock;
    expect(block?.bearingYearIndex).toBe(3);
    expect(block?.structureValueCents).toBeGreaterThan(0);
  });
});
