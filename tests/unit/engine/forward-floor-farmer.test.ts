/**
 * Regression coverage for the forward-floor-farmer testing-readiness report:
 * calibrated term-band clamping, engine-level ignored-argument disclosure,
 * the state-derived buyer-default haircut, blacklisted signing refusal, and
 * the blocked-buyer due-contract notice.
 */
import { describe, expect, test } from 'bun:test';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import { FORWARD_TERM_BANDS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buyerDefaultKey,
  type ForwardMarketingContract,
  type SignForwardContractInput,
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import { COUNTERPARTY } from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function clockFor(day: number, phaseIndex: number) {
  return clockAtTick((day - 1) * 4 + phaseIndex);
}

function withElevatorScore(state: FarmState, score: number): FarmState {
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [COUNTERPARTY.elevator]: {
          ...(state.reputation?.counterparties?.[COUNTERPARTY.elevator] ?? {
            score,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'no history',
          }),
          score,
        },
      },
    },
  };
}

function pendingDeferredContract(): ForwardMarketingContract {
  return {
    id: 'FWD-0-1-0001',
    type: 'deferred_pay',
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: 10,
    unit: 'bu',
    priceCentsPerUnit: 460,
    deliveryYearIndex: 0,
    deliveryDay: 1,
    paymentYearIndex: 0,
    paymentDay: 5,
    status: 'pending_payment',
    deliveredQuantity: 10,
    receivableCents: 4600,
    shortfallQuantity: 0,
    settlementCents: 0,
  };
}

function deferredDueState(
  run: Awaited<ReturnType<typeof createRun>>,
  standing: number,
): FarmState {
  const contract = pendingDeferredContract();
  const market = run.state.market ?? { pricesCents: {}, contracts: [] };
  return {
    ...run.state,
    clock: clockFor(5, 2),
    market: { ...market, contracts: [...(market.contracts ?? []), contract] },
    extendedSystems: {
      ...run.state.extendedSystems,
      marketSalePaths: {
        contracts: 0,
        counterpartyStanding: { spot_elevator: standing },
      },
    },
  };
}

describe('forward-floor-farmer', () => {
  test('FORWARD_TERM_BANDS clamps forged floors and basis', async () => {
    const run = await createRun({ seed: '1' });
    expect(FORWARD_TERM_BANDS.floorBandBps).toBe(1000);
    expect(FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu).toBe(50);
    const sign = (overrides: Partial<SignForwardContractInput>) =>
      signForwardContract(run.state, {
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 100,
        unit: 'bu',
        basePriceCentsPerUnit: 460,
        deliveryDay: 10,
        ...overrides,
      });
    const high = sign({ type: 'min_price', floorPriceCentsPerUnit: 999999 });
    expect(high.code).toBe('OK');
    expect((high.data as { priceCentsPerUnit: number }).priceCentsPerUnit).toBe(
      529,
    );
    expect(
      (high.data as { ignoredArgs?: string[] }).ignoredArgs ?? [],
    ).toContain('floorPriceCentsPerUnit');
    const low = sign({ type: 'min_price', floorPriceCentsPerUnit: 1 });
    expect((low.data as { priceCentsPerUnit: number }).priceCentsPerUnit).toBe(
      433,
    );
    const highBasis = sign({ type: 'basis', basisCentsPerUnit: 9999 });
    expect(
      (highBasis.data as { basisCentsPerUnit: number }).basisCentsPerUnit,
    ).toBe(50);
    const lowBasis = sign({ type: 'basis', basisCentsPerUnit: -9999 });
    expect(
      (lowBasis.data as { basisCentsPerUnit: number }).basisCentsPerUnit,
    ).toBe(-50);
  });

  test('signForwardContract echoes floor/basis keys it never consumes', async () => {
    const run = await createRun({ seed: '1' });
    for (const type of ['forward', 'hta', 'deferred_pay'] as const) {
      const signed = signForwardContract(run.state, {
        type,
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 100,
        unit: 'bu',
        basePriceCentsPerUnit: 460,
        deliveryDay: 10,
        ...(type === 'deferred_pay' ? { paymentDay: 20 } : {}),
        floorPriceCentsPerUnit: 999999,
        basisCentsPerUnit: 9999,
      });
      expect(signed.code).toBe('OK');
      const ignored = (signed.data as { ignoredArgs?: string[] }).ignoredArgs;
      expect(ignored).toEqual([
        'floorPriceCentsPerUnit',
        'floor',
        'basisCentsPerUnit',
        'basis',
        // The engine quote differs from the caller base on forward (450 bps
        // premium) but equals it on spot-priced variants.
        ...(type === 'forward' ? ['basePriceCentsPerUnit'] : []),
      ]);
    }
  });

  test('a due deferred-pay buyer with collapsed delivery standing defaults with the published haircut', async () => {
    const run = await createRun({ seed: '1' });
    const state = deferredDueState(run, 30);
    const session = createSession({ ...run, state });
    const endPhase = await invokeTool(session, 'end_phase');
    expect(endPhase.code).toBe('OK');
    const next = session.run.state;
    expect(next.programsState?.applications ?? []).toContain(
      buyerDefaultKey('FWD-0-1-0001'),
    );
    expect(
      next.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).toContain('spot_elevator');
    const settled = next.market?.contracts?.find(
      (contract) => contract.id === 'FWD-0-1-0001',
    );
    expect(settled?.status).toBe('settled');
    expect(settled?.receivableCents).toBe(0);
    expect(getBuyerStanding(next, 'spot_elevator').blacklisted).toBe(true);
    const posting = next.ledger.postings.find(
      (entry) => entry.onceKey === 'DEFERRED-PAY:FWD-0-1-0001',
    );
    expect(posting?.entries).toEqual(
      expect.arrayContaining([
        { accountId: 'cash', direction: 'debit', amountCents: 2300 },
        { accountId: 'marketing', direction: 'debit', amountCents: 2300 },
        { accountId: 'receivables', direction: 'credit', amountCents: 4600 },
      ]),
    );
    expect(next.notices.map((notice) => notice.code)).toContain(
      'BUYER_DEFAULT',
    );

    const fresh = createSession({ ...run, state: next });
    const resign = await invokeTool(fresh, 'sign_marketing_contract', {
      crop: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      deliveryDay: 10,
      type: 'forward',
    });
    expect(resign.code).toBe('BUYER_BLACKLISTED');
    expect((resign.data as { harness?: boolean }).harness).toBeUndefined();
    expect(fresh.harnessErrors).toEqual([]);
    expect(fresh.run.state.market?.contracts?.length).toBe(
      next.market?.contracts?.length,
    );
  });

  test('a score-band-blacklisted buyer is refused at signing', async () => {
    const run = await createRun({ seed: '1' });
    const state = withElevatorScore(run.state, 0);
    expect(getBuyerStanding(state, 'spot_elevator').blacklisted).toBe(true);
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'sign_marketing_contract', {
      crop: 'corn',
      buyer: 'spot_elevator',
      quantity: 1000,
      deliveryDay: 10,
      type: 'forward',
    });
    expect(result.code).toBe('BUYER_BLACKLISTED');
    expect((result.data as { harness?: boolean }).harness).toBeUndefined();
    expect(session.harnessErrors).toEqual([]);
    expect(session.run.state.market?.contracts?.length ?? 0).toBe(0);
  });

  test('a due contract for a blacklisted buyer stays open with a blocking notice', async () => {
    const run = await createRun({ seed: '1' });
    const blacklisted: FarmState = {
      ...run.state,
      clock: clockFor(5, 2),
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          blacklistedBuyers: ['spot_elevator'],
        },
      },
    };
    const due: ForwardMarketingContract = {
      id: 'FWD-0-2-0001',
      type: 'forward',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      priceCentsPerUnit: 460,
      deliveryYearIndex: 0,
      deliveryDay: 5,
      deliverySlot: 'evening',
      status: 'open',
      deliveredQuantity: 0,
      shortfallQuantity: 0,
      settlementCents: null,
    };
    const withContract: FarmState = {
      ...blacklisted,
      market: {
        ...(blacklisted.market ?? { pricesCents: {} }),
        contracts: [due],
      },
    };
    const settled = settleDueForwardContracts(withContract, clockFor(5, 2));
    const notice = settled.notices.find(
      (entry) => entry.code === 'CONTRACT_BUYER_BLOCKED',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('appeal_contract_default');
    expect(
      settled.market?.contracts?.find((c) => c.id === due.id)?.status,
    ).toBe('open');
  });
});
