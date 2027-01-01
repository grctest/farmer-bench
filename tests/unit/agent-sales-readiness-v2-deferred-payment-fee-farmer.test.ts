/** Sales-readiness v2: deferred-payment storage-fee authority and reachability. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  MAX_DEFERRED_PAYMENT_DAYS,
  settleDueForwardContracts,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

function cornLot(quantity: number) {
  return {
    id: 'DEFERRED-TEST-CORN',
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 460,
  };
}

describe('deferred-payment fee farmer sales readiness', () => {
  test('deferred_pay signing charges the published storage fee, exposes the band and rejects caller fee args', async () => {
    const run = await createRun({ seed: 'deferred-fee-dispatcher' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    const offerBands = (offers.data as { feeBands: Array<{ kind: string }> })
      .feeBands;
    expect(
      offerBands.some((band) => band.kind === 'deferred_pay_storage'),
    ).toBe(true);
    const cashBefore = session.run.state.finance.cashCents;
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 1000,
      deliveryDay: 10,
      paymentDay: 40,
      deliverySlot: 'morning',
    });
    expect(signed.code).toBe('OK');
    const data = signed.data as {
      id: string;
      deferredStorageFeeCents: number;
      signingFeeCents: number;
    };
    // 1000 bu * 1 storage month * 5c.
    expect(data.deferredStorageFeeCents).toBe(5_000);
    expect(data.signingFeeCents).toBe(5_000);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 5_000);

    const terms = await invokeTool(session, 'get_contract_terms', {});
    expect(terms.code).toBe('OK');
    const bands = (
      terms.data as {
        feeBands: Array<{ kind: string; centsPerBuPerMonth?: number }>;
      }
    ).feeBands;
    const storage = bands.find((band) => band.kind === 'deferred_pay_storage');
    expect(storage?.centsPerBuPerMonth).toBe(5);

    const injected = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 1000,
      deliveryDay: 10,
      paymentDay: 40,
      deliverySlot: 'morning',
      storageFeeCents: 1,
    });
    expect(injected.code).toBe('VALIDATION_ERROR');
  });

  test('deferred_pay delivery books the gross receivable, carries the fee on the receipt and collects once', async () => {
    const run = await createRun({ seed: 'deferred-fee-flow' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 1000,
      deliveryDay: 10,
      paymentDay: 40,
      deliverySlot: 'morning',
    });
    expect(signed.code).toBe('OK');
    const signedData = signed.data as {
      id: string;
      priceCentsPerUnit: number;
    };
    const signedState = session.run.state;
    const deliveryClock = clockAtTick((10 - 1) * 4);
    const delivered = settleDueForwardContracts(
      {
        ...signedState,
        clock: deliveryClock,
        inventory: [...signedState.inventory, cornLot(1000)],
      },
      deliveryClock,
    );
    const deliveredContract = delivered.market?.contracts?.find(
      (contract) => contract.id === signedData.id,
    );
    expect(deliveredContract?.status).toBe('pending_payment');
    expect(deliveredContract?.receivableCents).toBe(
      1000 * signedData.priceCentsPerUnit,
    );
    expect(deliveredContract?.receipt?.feeCents).toBe(5_000);
    expect(accountBalanceCents(delivered.ledger, 'receivables')).toBe(
      accountBalanceCents(signedState.ledger, 'receivables') +
        1000 * signedData.priceCentsPerUnit,
    );
    assertStateInvariants(delivered);

    const paymentClock = clockAtTick((40 - 1) * 4 + 2);
    const paid = settleDueForwardContracts(
      { ...delivered, clock: paymentClock },
      paymentClock,
    );
    expect(accountBalanceCents(paid.ledger, 'cash')).toBe(
      accountBalanceCents(delivered.ledger, 'cash') +
        1000 * signedData.priceCentsPerUnit,
    );
    const settledContract = paid.market?.contracts?.find(
      (contract) => contract.id === signedData.id,
    );
    expect(settledContract?.status).toBe('settled');
    expect(settledContract?.receivableCents).toBe(0);
  });

  test('deferred_pay rejects a payment lag beyond the published deferral window', async () => {
    const run = await createRun({ seed: 'deferred-lag-bound' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 10,
      deliveryDay: 5,
      paymentDay: 4,
      deliverySlot: 'morning',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    const detail = rejected.data as {
      maxDeferralDays?: number;
      lagDays?: number;
    };
    expect(detail.maxDeferralDays).toBe(MAX_DEFERRED_PAYMENT_DAYS);
    expect(detail.lagDays ?? 0).toBeGreaterThan(MAX_DEFERRED_PAYMENT_DAYS);
  });

  test('roll_forward_contract accepts contractId for a deferred contract and advances payment terms', async () => {
    const run = await createRun({ seed: 'deferred-roll' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 90,
      paymentDay: 150,
      deliverySlot: 'morning',
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const rolled = await invokeTool(session, 'roll_forward_contract', {
      contractId,
      deliveryDay: 200,
    });
    expect(rolled.code).toBe('OK');
    const contract = session.run.state.market?.contracts?.find(
      (candidate) => candidate.id === contractId,
    );
    expect(contract?.deliveryDay).toBe(200);
    expect(contract?.paymentDay ?? 0).toBeGreaterThan(200);
  });
});
