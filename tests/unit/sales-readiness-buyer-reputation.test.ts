/**
 * Regression coverage for the buyer-reputation sales-readiness lens:
 * spot standing premium, live counterparty price helper, observation
 * visibility, whole-graph reputation read, blacklist refusal code and terms,
 * buyer default cascade, and wet-lot forward settlement.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  applyDeliveryWindowMisses,
  counterpartySalePriceCents,
} from '../../src/farmbench/engine/market-system.ts';
import {
  buyerDefaultKey,
  type ForwardMarketingContract,
  settleDueForwardContracts,
  signForwardContract,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import { SALES_SLICE_CHAR_BUDGET } from '../../src/farmbench/engine/observe-views-slices.ts';
import { COUNTERPARTY } from '../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

const harvestLot = {
  id: 'L-REP-CORN',
  productId: 'corn',
  quantity: 10000,
  unit: 'bu',
  valueCents: 4600000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 10000,
  },
};

function withElevatorScore(state: FarmState, score: number): FarmState {
  const counterparties = {
    ...(state.reputation?.counterparties ?? {}),
  };
  for (const id of Object.keys(counterparties)) {
    counterparties[id] = { ...counterparties[id], score };
  }
  counterparties[COUNTERPARTY.elevator] = {
    ...(counterparties[COUNTERPARTY.elevator] ?? {
      score,
      defaults: 0,
      violations: 0,
      lastUpdateYearIndex: 0,
      lastUpdateDay: 1,
      lastReason: 'no history',
    }),
    score,
  };
  return {
    ...state,
    reputation: {
      counterparties,
    },
  };
}

async function sellArm(score: number) {
  const run = await createRun({ seed: '1' });
  const state = withElevatorScore(
    {
      ...run.state,
      clock: clockAtTick(2),
      inventory: [...run.state.inventory, harvestLot],
    },
    score,
  );
  const session = createSession({ ...run, state });
  const preSaleQuote = counterpartySalePriceCents(
    state,
    COUNTERPARTY.elevator,
    'corn',
  );
  const result = await invokeTool(
    session,
    'sell_spot',
    {
      crop: 'corn',
      lotId: harvestLot.id,
      quantity: 5000,
      enforceDelivery: false,
    },
    `rep-${score}`,
  );
  return { result, preSaleQuote, state };
}

describe('buyer reputation sales readiness', () => {
  test('F1/F2 trusted spot premium pays above the lot book value and uses the published helper', async () => {
    const neutral = await sellArm(50);
    const trusted = await sellArm(100);
    expect(neutral.result.code).toBe('OK');
    expect(trusted.result.code).toBe('OK');
    const neutralData = neutral.result.data as {
      priceCentsPerUnit: number;
      effectivePriceCentsPerUnit: number;
      revenueCents: number;
      marketQuoteCentsPerUnit: number;
    };
    const trustedData = trusted.result.data as {
      priceCentsPerUnit: number;
      effectivePriceCentsPerUnit: number;
      revenueCents: number;
      marketQuoteCentsPerUnit: number;
    };
    expect(trustedData.priceCentsPerUnit).toBeGreaterThan(
      neutralData.priceCentsPerUnit,
    );
    expect(trustedData.effectivePriceCentsPerUnit).toBe(
      trustedData.priceCentsPerUnit,
    );
    expect(trustedData.revenueCents).toBeGreaterThan(neutralData.revenueCents);
    expect(trustedData.marketQuoteCentsPerUnit).toBe(trusted.preSaleQuote);
    expect(neutralData.priceCentsPerUnit).toBe(460);
  });

  test('F6 observation keeps buyerStanding and blacklist within budget', async () => {
    const run = await createRun({ seed: '1' });
    const blocked: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          blacklistedBuyers: ['spot_elevator'],
        },
      },
    };
    const session = createSession({ ...run, state: blocked });
    const result = await invokeTool(session, 'get_observation', {}, 'rep-obs');
    expect(result.code).toBe('OK');
    const sales = (result.data as { sales?: Record<string, unknown> }).sales;
    expect(sales).toBeDefined();
    const standing = sales?.['buyerStanding'] as
      | {
          counterparties: { counterpartyId: string; priceMultiplier: number }[];
        }
      | undefined;
    expect(
      standing?.counterparties.some((row) => row.counterpartyId === 'elevator'),
    ).toBe(true);
    expect(standing?.counterparties.length ?? 0).toBeGreaterThanOrEqual(1);
    const contracts = sales?.['contracts'] as
      | { blacklistedBuyers: string[] }
      | undefined;
    expect(contracts?.blacklistedBuyers).toContain('spot_elevator');
    expect(JSON.stringify(sales).length).toBeLessThanOrEqual(
      SALES_SLICE_CHAR_BUDGET,
    );
    const slices = buildSalesObservationSlices(blocked, true);
    expect(slices?.buyerStanding).toBeDefined();
  });

  test('F7 get_reputation without an id returns the whole graph', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const whole = await invokeTool(session, 'get_reputation', {}, 'rep-all');
    expect(whole.code).toBe('OK');
    const data = whole.data as { counterparties: { id: string }[] };
    expect(data.counterparties.length).toBeGreaterThanOrEqual(14);
    expect(data.counterparties.some((row) => row.id === 'elevator')).toBe(true);
    const one = await invokeTool(
      session,
      'get_reputation',
      { counterpartyId: 'elevator' },
      'rep-one',
    );
    expect(one.code).toBe('OK');
  });

  test('F8 blacklisted and band-blacklisted buyers are refused with a registered code', async () => {
    const run = await createRun({ seed: '1' });
    const listed: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          blacklistedBuyers: ['spot_elevator'],
        },
      },
    };
    const listedSession = createSession({ ...run, state: listed });
    const listedResult = await invokeTool(
      listedSession,
      'sign_marketing_contract',
      {
        crop: 'corn',
        buyer: 'spot_elevator',
        quantity: 1000,
        deliveryDay: 10,
        type: 'forward',
      },
      'rep-list-sign',
    );
    expect(listedResult.code).toBe('BUYER_BLACKLISTED');
    expect(listedSession.harnessErrors).toHaveLength(0);
    const banded = withElevatorScore(run.state, 0);
    const bandSession = createSession({ ...run, state: banded });
    const bandResult = await invokeTool(
      bandSession,
      'sign_marketing_contract',
      {
        crop: 'corn',
        buyer: 'spot_elevator',
        quantity: 1000,
        deliveryDay: 10,
        type: 'forward',
      },
      'rep-band-sign',
    );
    expect(bandResult.code).toBe('BUYER_BLACKLISTED');
    expect(bandSession.harnessErrors).toHaveLength(0);
  });

  test('F9 trusted buyer earns strictly better signing terms than neutral', async () => {
    const run = await createRun({ seed: '1' });
    const sign = (score: number, type: 'forward' | 'deferred_pay') =>
      signForwardContract(withElevatorScore(run.state, score), {
        cropId: 'corn',
        buyer: 'spot_elevator',
        quantity: 1000,
        unit: 'bu',
        basePriceCentsPerUnit: 460,
        deliveryDay: 10,
        ...(type === 'deferred_pay' ? { paymentDay: 40 } : {}),
        type,
      });
    const neutral = sign(50, 'forward');
    const trusted = sign(100, 'forward');
    expect(neutral.code).toBe('OK');
    expect(trusted.code).toBe('OK');
    const neutralData = neutral.data as {
      priceCentsPerUnit: number;
      termsMultiplier: number;
      signingFeeMultiplier: number;
      shortfallAdderCentsPerUnit: number;
    };
    const trustedData = trusted.data as typeof neutralData;
    expect(neutralData.priceCentsPerUnit).toBe(481);
    expect(trustedData.priceCentsPerUnit).toBeGreaterThan(
      neutralData.priceCentsPerUnit,
    );
    expect(trustedData.termsMultiplier).toBeGreaterThan(
      neutralData.termsMultiplier,
    );
    expect(trustedData.signingFeeMultiplier).toBeLessThan(
      neutralData.signingFeeMultiplier,
    );
    expect(trustedData.shortfallAdderCentsPerUnit).toBeLessThan(
      neutralData.shortfallAdderCentsPerUnit,
    );
    const deferredNeutral = sign(50, 'deferred_pay').data as {
      deferredStorageFeeCents: number;
    };
    const deferredTrusted = sign(100, 'deferred_pay').data as {
      deferredStorageFeeCents: number;
    };
    expect(deferredTrusted.deferredStorageFeeCents).toBeLessThan(
      deferredNeutral.deferredStorageFeeCents,
    );
  });

  test('F10 get_market_standing publishes per-buyer scores and multipliers', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession({
      ...run,
      state: withElevatorScore(run.state, 100),
    });
    const result = await invokeTool(
      session,
      'get_market_standing',
      {},
      'rep-market-standing',
    );
    expect(result.code).toBe('OK');
    const buyers = (
      result.data as {
        buyers: Record<
          string,
          { score: number; priceMultiplier: number; termsMultiplier: number }
        >;
      }
    ).buyers;
    expect(buyers['elevator']?.score).toBe(100);
    expect(buyers['elevator']?.priceMultiplier).toBeGreaterThan(1);
    expect(buyers['elevator']?.termsMultiplier).toBeGreaterThan(1);
  });

  test('F3/F4 delivery-miss collapse defaults a deferred-pay buyer and blocks the sale', async () => {
    const run = await createRun({ seed: '1' });
    const contract: ForwardMarketingContract = {
      id: 'FWD-REP-DEFAULT',
      type: 'deferred_pay',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      priceCentsPerUnit: 500,
      deliveryYearIndex: 0,
      deliveryDay: 1,
      paymentYearIndex: 0,
      paymentDay: 3,
      status: 'pending_payment',
      deliveredQuantity: 10,
      receivableCents: 5000,
      shortfallQuantity: 0,
      settlementCents: 0,
    };
    const missedBookings = [1, 2, 3, 4, 5].map((index) => ({
      id: `DELIVERY-REP-${index}`,
      dueDay: 1,
      dueYearIndex: 0,
      kind: 'delivery' as const,
      amountCents: null,
      productId: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
    }));
    const atDay3: FarmState = {
      ...withElevatorScore(run.state, 50),
      clock: { ...run.state.clock, day: 3, phase: 'night' },
      scheduled: [...run.state.scheduled, ...missedBookings],
      market: {
        ...(run.state.market ?? { pricesCents: {} }),
        contracts: [contract],
      },
    };
    const missed = applyDeliveryWindowMisses(atDay3, atDay3.clock);
    const defaulted = settleDueForwardContracts(
      missed,
      clockAtTick((3 - 1) * 4 + 2),
    );
    expect(defaulted.programsState?.applications ?? []).toContain(
      buyerDefaultKey(contract.id),
    );
    expect(
      defaulted.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).toContain('spot_elevator');
    expect(defaulted.extendedSystems?.marketSalePaths?.defaults).toBe(1);
    const blockedState: FarmState = {
      ...defaulted,
      clock: clockAtTick((3 - 1) * 4 + 2),
      inventory: [...defaulted.inventory, harvestLot],
    };
    const blockedSession = createSession({ ...run, state: blockedState });
    const blockedSale = await invokeTool(
      blockedSession,
      'sell_spot',
      { crop: 'corn', lotId: harvestLot.id, quantity: 100 },
      'rep-blocked-sale',
    );
    expect(blockedSale.code).toBe('BUYER_SUSPENDED');

    const controlState: FarmState = {
      ...withElevatorScore(run.state, 50),
      clock: clockAtTick(2),
      inventory: [...run.state.inventory, harvestLot],
    };
    const controlSession = createSession({ ...run, state: controlState });
    const controlSale = await invokeTool(
      controlSession,
      'sell_spot',
      { crop: 'corn', lotId: harvestLot.id, quantity: 100 },
      'rep-control-sale',
    );
    expect(controlSale.code).toBe('OK');
  });

  test('F5 wet-lot forward delivery settles without breaking the contract invariant', async () => {
    const run = await createRun({ seed: '1' });
    const wetLot = { ...harvestLot, id: 'L-REP-WET', moisturePct: 16.5 };
    const start: FarmState = {
      ...run.state,
      clock: clockAtTick(0),
      inventory: [...run.state.inventory, wetLot],
    };
    const signed = signForwardContract(start, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 1000,
      unit: 'bu',
      basePriceCentsPerUnit: 460,
      deliveryDay: 3,
      type: 'forward',
    });
    expect(signed.code).toBe('OK');
    const day3Clock = clockAtTick((3 - 1) * 4 + 2);
    const dueState: FarmState = { ...signed.state, clock: day3Clock };
    const settled = settleDueForwardContracts(
      dueState,
      day3Clock,
      catalog.grainHandling,
    );
    const contract = (settled.market?.contracts ?? []).find((candidate) =>
      candidate.id.startsWith('FWD-'),
    );
    expect(contract?.status).toBe('settled');
    expect(contract?.shortfallQuantity).toBe(0);
    expect(contract?.deliveredQuantity).toBeGreaterThan(0);
    expect(contract?.scaleShrinkQuantity).toBeGreaterThan(0);
    expect(
      (contract?.deliveredQuantity ?? 0) + (contract?.scaleShrinkQuantity ?? 0),
    ).toBe(contract?.quantity);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});
