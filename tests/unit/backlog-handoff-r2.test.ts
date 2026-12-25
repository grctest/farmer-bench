/** Round-2 handoff drain: published observation projections. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { establishBlock } from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function appleState() {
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
  const funded = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const result = establishBlock(
    funded,
    'F-001',
    'apple',
    'open_center',
    funded.clock,
  );
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

// @lat: [[unit-engine#Observation surfaces]]
describe('round-2 handoff projections', () => {
  test('perennial block observation publishes chill requirement, health, disease and training system', () => {
    const observation = buildObservation(appleState(), {
      seed: 'handoff-r2',
    });
    const field = observation.fields.find((entry) => entry.id === 'F-001');
    expect(field?.perennialBlock).toBeDefined();
    const block = field?.perennialBlock;
    expect(block?.chillRequiredHours).toBe(900);
    expect(block?.trainingSystem).toBe('open_center');
    expect(typeof block?.standHealthPct).toBe('number');
    expect(typeof block?.diseasePressurePct).toBe('number');
  });
});
