/** Round-99 agent-2 sweep: perennial training yield factor on the block view. */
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
    'R99 working capital',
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

describe('perennial training yield factor', () => {
  test('publishes the factor on the perennial block observation', () => {
    const state = fundedBase();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const established = establishBlock(
      state,
      field.id,
      'apple',
      'pergola',
      state.clock,
    );
    if (!established.ok) throw new Error(established.code);
    const observation = buildObservation(established.state, { seed: 'r99' });
    const block = observation.fields.find(
      (row) => row.perennialBlock !== undefined,
    )?.perennialBlock;
    expect(block?.trainingSystem).toBe('pergola');
    expect(block?.trainingSystemYieldFactor).toBe(1.15);
  });
});
