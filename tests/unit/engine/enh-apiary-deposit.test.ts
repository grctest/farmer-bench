/** Booking-deposit regressions for apiary pollination contracts (F100-03/BK-3). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createApiarySystem } from '../../../src/farmbench/engine/bees.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-apiary-deposit]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-apiary-deposit';

type Offer = {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly endDay: number;
};

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function establish(state: FarmState): FarmState {
  const tool = findTool('manage_bees');
  if (tool === undefined) throw new Error('missing manage_bees tool');
  const result = tool.invoke(
    state,
    { action: 'establish' },
    { catalog, seed: SEED },
  );
  expect(result.code).toBe('OK');
  return result.state;
}

function offersOf(state: FarmState): Offer[] {
  const result = manageApiaryContracts(
    state,
    { action: 'offers' },
    { catalog, seed: SEED },
  );
  if (result.code !== 'OK') throw new Error('offers failed');
  return (result.data as { offers: Offer[] }).offers;
}

function acceptOf(state: FarmState, offerId: string) {
  return manageApiaryContracts(
    state,
    { action: 'accept_contract', offerId, hiveCount: 1 },
    { catalog, seed: SEED },
  );
}

describe('apiary booking deposit', () => {
  test('cancel reverses the advance once and the same offer cannot re-post it', () => {
    const state = establish(buildStartingState(catalog));
    const offer = offersOf(state)[0];
    if (offer === undefined) throw new Error('missing pollination offer');

    const accepted = acceptOf(state, offer.offerId);
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    if (contract === undefined) throw new Error('missing contract');
    const deposit = contract.feeDepositCents ?? 0;
    expect(deposit).toBeGreaterThan(0);
    const cashAfterAccept = accountBalanceCents(accepted.state.ledger, 'cash');
    const incomeAfterAccept = accountBalanceCents(
      accepted.state.ledger,
      'custom_work',
    );
    expect(cashAfterAccept).toBe(state.finance.cashCents + deposit);

    const cancelled = manageApiaryContracts(
      accepted.state,
      { action: 'cancel_contract', contractId: contract.id },
      { catalog, seed: SEED },
    );
    expect(cancelled.code).toBe('CONTRACT_CANCELLED');
    expect(dataOf(cancelled)['refundedCents']).toBe(deposit);
    expect(dataOf(cancelled)['feePolicy']).toBe('deposit_refunded');
    expect(
      cancelled.state.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Apiary pollination booking deposit:'),
      ),
    ).toHaveLength(1);
    expect(
      cancelled.state.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Apiary pollination booking deposit refund'),
      ),
    ).toHaveLength(1);
    expect(accountBalanceCents(cancelled.state.ledger, 'cash')).toBe(
      cashAfterAccept - deposit,
    );
    expect(accountBalanceCents(cancelled.state.ledger, 'custom_work')).toBe(
      incomeAfterAccept - deposit,
    );
    expect(cancelled.state.finance.cashCents).toBe(
      accountBalanceCents(cancelled.state.ledger, 'cash'),
    );
    expect(() => assertStateInvariants(cancelled.state)).not.toThrow();

    const reaccepted = acceptOf(cancelled.state, offer.offerId);
    expect(reaccepted.code).toBe('DUPLICATE_YEAR');
    expect(reaccepted.state).toBe(cancelled.state);
    expect(accountBalanceCents(reaccepted.state.ledger, 'cash')).toBe(
      accountBalanceCents(cancelled.state.ledger, 'cash'),
    );
  });

  test('a settled contract keeps exactly one deposit and settles once', () => {
    const state = establish(buildStartingState(catalog));
    const offer = offersOf(state)[0];
    if (offer === undefined) throw new Error('missing pollination offer');

    const accepted = acceptOf(state, offer.offerId);
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    if (contract === undefined) throw new Error('missing contract');
    const deposit = contract.feeDepositCents ?? 0;
    expect(deposit).toBeGreaterThan(0);

    const settled = createApiarySystem(catalog.apiary).run(accepted.state, {
      completedClock: {
        ...accepted.state.clock,
        day: contract.endDay,
        phase: 'night',
      },
      seed: SEED,
    }) as FarmState;
    const settledContract = (settled.apiaryContracts ?? []).find(
      (candidate) => candidate.id === contract.id,
    );
    expect(settledContract?.status).toBe('settled');
    expect(settledContract?.depositAppliedCents).toBe(deposit);

    const depositPostings = settled.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Apiary pollination booking deposit:'),
    );
    expect(depositPostings).toHaveLength(1);
    expect(
      settled.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Apiary pollination booking deposit refund'),
      ),
    ).toHaveLength(0);
    expect(settled.finance.cashCents).toBe(
      accountBalanceCents(settled.ledger, 'cash'),
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});
