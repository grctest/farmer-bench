/**
 * Regression coverage for the partial-delivery audit findings:
 * every live-head and livestock-product outlet refuses a blacklisted
 * counterparty, the spot quote refuses a blacklisted buyer, and the spot
 * quote applies the single buyer-standing accessor (compliance factor).
 */
import { describe, expect, test } from 'bun:test';
import { getBuyerStanding } from '../../src/farmbench/engine/buyer-standing.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { spotQuoteForLot } from '../../src/farmbench/engine/markets.ts';
import {
  COUNTERPARTY,
  defaultCounterpartyReputation,
  processorReputationKey,
} from '../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const EGG_LOT = {
  id: 'L-EGG-PROBE',
  productId: 'eggs',
  quantity: 60,
  unit: 'egg',
  valueCents: 19_200,
  origin: { herdId: 'H-001' },
};

const CORN_LOT = {
  id: 'L-CORN-PROBE',
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 450_000,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
};

let seq = 0;
async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `partial-delivery-${seq}`);
}

function withSalePaths(
  state: FarmState,
  paths: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: {
        contracts: state.extendedSystems?.marketSalePaths?.contracts ?? 0,
        ...state.extendedSystems?.marketSalePaths,
        ...paths,
      },
    },
  };
}

function withBuyerScore(
  state: FarmState,
  key: string,
  score: number,
): FarmState {
  return {
    ...state,
    reputation: {
      ...state.reputation,
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [key]: { ...defaultCounterpartyReputation(), score },
      },
    },
  };
}

async function runWithLots(): Promise<FarmState> {
  const run = await createRun({ seed: '1' });
  return {
    ...run.state,
    clock: clockAtTick(2),
    inventory: [...run.state.inventory, EGG_LOT, CORN_LOT],
  };
}

async function sessionFor(state: FarmState) {
  const run = await createRun({ seed: '1' });
  return createSession({ ...run, state });
}

describe('partial-delivery blacklist gates', () => {
  test('sell_product refuses a listed or band-blacklisted processor', async () => {
    const base = await runWithLots();
    const processorId = (await createRun({ seed: '1' })).catalog.markets
      .processors?.[0]?.id;
    const processorKey = processorReputationKey(processorId);
    for (const state of [
      withSalePaths(base, { blacklistedBuyers: [processorKey] }),
      withBuyerScore(base, processorKey, 0),
    ]) {
      const session = await sessionFor(state);
      for (const args of [
        { product: 'eggs', quantity: 12, channel: 'processor' },
        { product: 'eggs', quantity: 12, channel: 'processor', pickupDay: 5 },
      ]) {
        const result = await call(session, 'sell_product', args);
        expect(result.code).toBe('BUYER_SUSPENDED');
        expect(result.status).toBe('rejected');
      }
    }
  });

  test('sell_product refuses a blacklisted elevator', async () => {
    const base = await runWithLots();
    const session = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: [COUNTERPARTY.elevator] }),
    );
    const result = await call(session, 'sell_product', {
      product: 'eggs',
      quantity: 12,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
  });

  test('manage_livestock action=sell refuses a blacklisted livestock buyer', async () => {
    const base = await runWithLots();
    for (const state of [
      withSalePaths(base, { blacklistedBuyers: ['livestock_buyer'] }),
      withBuyerScore(base, 'livestock_buyer', 0),
    ]) {
      const session = await sessionFor(state);
      const result = await call(session, 'manage_livestock', {
        action: 'sell',
        herdId: 'H-001',
        head: 1,
      });
      expect(result.code).toBe('BUYER_SUSPENDED');
      expect(result.status).toBe('rejected');
    }
  });

  test('cull_livestock refuses a blacklisted livestock buyer', async () => {
    const base = await runWithLots();
    const session = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: ['livestock_buyer'] }),
    );
    const result = await call(session, 'cull_livestock', {
      herdId: 'H-001',
      headCount: 1,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
    expect(result.status).toBe('rejected');
  });

  test('live-head auction and processor delivery refuse a blacklisted buyer', async () => {
    const base = await runWithLots();
    const auctionSession = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: ['livestock_buyer'] }),
    );
    const auction = await call(auctionSession, 'manage_livestock', {
      action: 'auction',
      herdId: 'H-001',
      headCount: 1,
    });
    expect(auction.code).toBe('BUYER_SUSPENDED');
    expect(auction.status).toBe('rejected');

    const run = await createRun({ seed: '1' });
    const processorKey = processorReputationKey(
      run.catalog.markets.processors?.[0]?.id,
    );
    const processorSession = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: [processorKey] }),
    );
    const delivery = await call(processorSession, 'manage_livestock', {
      action: 'processor_delivery',
      herdId: 'H-001',
      headCount: 1,
    });
    expect(delivery.code).toBe('BUYER_SUSPENDED');
    expect(delivery.status).toBe('rejected');
  });

  test('get_spot_quote refuses a blacklisted buyer instead of quoting', async () => {
    const base = await runWithLots();
    const session = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: [COUNTERPARTY.elevator] }),
    );
    for (const args of [
      { lotId: CORN_LOT.id },
      { lotId: CORN_LOT.id, buyerId: COUNTERPARTY.elevator },
    ]) {
      const result = await call(session, 'get_spot_quote', args);
      expect(result.code).toBe('BUYER_SUSPENDED');
      expect(result.status).toBe('rejected');
    }
  });

  test('spotQuoteForLot applies the single standing accessor multiplier', async () => {
    const base = await runWithLots();
    const neutralQuote = spotQuoteForLot(base, CORN_LOT.id);
    const lowRegulator = withBuyerScore(base, COUNTERPARTY.regulator, 0);
    const lowQuote = spotQuoteForLot(lowRegulator, CORN_LOT.id);
    expect(
      getBuyerStanding(lowRegulator, COUNTERPARTY.elevator).priceMultiplier,
    ).toBe(0.9875);
    expect(lowQuote.priceCentsPerUnit).toBeLessThan(
      neutralQuote.priceCentsPerUnit,
    );
    expect(lowQuote.priceCentsPerUnit).toBe(
      Math.max(1, Math.round(neutralQuote.priceCentsPerUnit * 0.9875)),
    );
  });

  test('spotQuoteForLot and sell_spot agree at a low regulator score', async () => {
    const base = await runWithLots();
    const lowRegulator = withBuyerScore(base, COUNTERPARTY.regulator, 0);
    const quote = spotQuoteForLot(lowRegulator, CORN_LOT.id);
    const session = await sessionFor(lowRegulator);
    const sold = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: CORN_LOT.id,
      quantity: 1,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as { priceCentsPerUnit?: number };
    expect(data.priceCentsPerUnit).toBe(quote.priceCentsPerUnit);
  });

  test('blacklist refusal leaves the state unchanged and invariants clean', async () => {
    const base = await runWithLots();
    const session = await sessionFor(
      withSalePaths(base, { blacklistedBuyers: ['livestock_buyer'] }),
    );
    const before = session.run.state;
    const result = await call(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
    expect(session.run.state).toBe(before);
    expect(result.stateHashBefore).toBe(result.stateHash);
  });
});
