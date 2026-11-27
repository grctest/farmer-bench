/** Market sale guards and settlement: lien lock, friction, buyer-side default. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultKey,
  settleDueForwardContracts,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SPOT_SALE_FEE_BPS,
  SPOT_SALE_SLIPPAGE_BPS,
  spotSaleFrictionCents,
  transactionRoundTripLossCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';

/** Invokes a markets tool by name through the dispatcher. */
async function sell(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  return invokeTool(session, name, args);
}

/** Moves a session state to the evening phase for M/A/E + E tools. */
function eveningState(state: FarmState): FarmState {
  return { ...state, clock: { ...state.clock, phase: 'evening' } };
}

// @lat: [[unit-engine#Engine unit tests#SALE_REQUIRES_LIEN_RELEASE guard]]
describe('SALE_REQUIRES_LIEN_RELEASE guard', () => {
  test('blocks pledged grain without consent and passes with release', async () => {
    const run = await createRun({ seed: 'lien-guard-spot' });
    const pledged: FarmState = eveningState({
      ...run.state,
      programsState: {
        applications: ['collateral_pledge:corn'],
        funds: {},
      },
    });
    const blockedSession = createSession({ ...run, state: pledged });
    const blocked = await sell(blockedSession, 'sell_spot', {
      crop: 'corn',
      quantity: 1,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');

    const released: FarmState = eveningState({
      ...run.state,
      programsState: {
        applications: ['collateral_pledge:corn', 'lien_release:corn'],
        funds: {},
      },
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-CORN-1',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 4_600,
        },
      ],
    });
    const releasedSession = createSession({ ...run, state: released });
    const passed = await sell(releasedSession, 'sell_spot', {
      crop: 'corn',
      quantity: 1,
    });
    expect(passed.code).toBe('OK');
  });

  test('sell_product enforces the same guard', async () => {
    const run = await createRun({ seed: 'lien-guard-product' });
    const pledgedSession = createSession({
      ...run,
      state: {
        ...run.state,
        programsState: {
          applications: ['collateral_pledge:eggs'],
          funds: {},
        },
      },
    });
    const blocked = await sell(pledgedSession, 'sell_product', {
      product: 'eggs',
      qty: 1,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

// @lat: [[unit-engine#Engine unit tests#sale friction]]
describe('sale friction', () => {
  test('spread, fee and slippage reduce proceeds', () => {
    const friction = spotSaleFrictionCents({
      quantity: 4,
      bidUnitCents: 725,
      askUnitCents: 725,
      revenueCents: 2_900,
    });
    expect(friction.spreadCents).toBe(0);
    expect(friction.feeCents).toBe(
      Math.round((2_900 * SPOT_SALE_FEE_BPS) / 10_000),
    );
    expect(friction.slippageCents).toBe(
      Math.round((4 * 725 * SPOT_SALE_SLIPPAGE_BPS) / 10_000),
    );
    expect(friction.totalCents).toBe(
      friction.spreadCents + friction.feeCents + friction.slippageCents,
    );
  });

  test('crossed markets report no spread', () => {
    expect(
      spotSaleFrictionCents({
        quantity: 10,
        bidUnitCents: 800,
        askUnitCents: 700,
        revenueCents: 8_000,
      }).spreadCents,
    ).toBe(0);
  });

  test('friction posts to the marketing account and balances', async () => {
    const run = await createRun({ seed: 'friction-posting' });
    const session = createSession({
      ...run,
      state: eveningState({
        ...run.state,
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-CORN-F',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            valueCents: 4_600,
          },
        ],
      }),
    });
    const before = accountBalanceCents(session.run.state.ledger, 'marketing');
    const sold = await sell(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    const frictionCents = (sold.data as Record<string, unknown>)[
      'frictionCents'
    ] as number;
    expect(frictionCents).toBeGreaterThan(0);
    expect(accountBalanceCents(session.run.state.ledger, 'marketing')).toBe(
      before + frictionCents,
    );
  });

  test('canonical round-trip helper is shared with the friction module', () => {
    expect(transactionRoundTripLossCents(100, 90, 5)).toBe(15);
  });
});

// @lat: [[unit-engine#Engine unit tests#buyer-side default on deferred_pay receivables]]
describe('buyer-side default on deferred_pay receivables', () => {
  /** State with one deferred_pay receivable due on day 35 evening. */
  function receivableState(run: FarmState): FarmState {
    const contract: ForwardMarketingContract = {
      id: 'FWD-0-10-0001',
      type: 'deferred_pay',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      priceCentsPerUnit: 500,
      deliveryYearIndex: 0,
      deliveryDay: 10,
      paymentYearIndex: 0,
      paymentDay: 35,
      status: 'pending_payment',
      deliveredQuantity: 10,
      receivableCents: 5_000,
      shortfallQuantity: 0,
      settlementCents: 0,
    };
    const market = run.market ?? {
      pricesCents: {},
      contracts: [],
    };
    return {
      ...run,
      market: { ...market, contracts: [...(market.contracts ?? []), contract] },
    };
  }

  test('full payment lands when the buyer performs', async () => {
    const run = await createRun({ seed: 'buyer-performs' });
    const state = receivableState(run.state);
    const clock = { ...state.clock, day: 35, phase: 'evening' as const };
    const next = settleDueForwardContracts({ ...state, clock }, clock);
    expect(accountBalanceCents(next.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash') + 5_000,
    );
    expect(
      next.market?.contracts?.find(
        (contract) => contract.id === 'FWD-0-10-0001',
      )?.status,
    ).toBe('settled');
  });

  test('default takes a haircut, hits standing and blacklists', async () => {
    const run = await createRun({ seed: 'buyer-defaults' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const clock = { ...marked.clock, day: 35, phase: 'evening' as const };
    const cashBefore = accountBalanceCents(marked.ledger, 'cash');
    const next = settleDueForwardContracts({ ...marked, clock }, clock);
    const haircut = Math.round(5_000 * BUYER_DEFAULT_HAIRCUT_PCT);
    expect(accountBalanceCents(next.ledger, 'cash')).toBe(
      cashBefore + 5_000 - haircut,
    );
    expect(next.extendedSystems?.marketSalePaths?.blacklistedBuyers).toContain(
      'spot_elevator',
    );
    expect(
      next.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'spot_elevator'
      ],
    ).toBe(70 - 25);
    expect(next.notices.some((notice) => notice.code === 'BUYER_DEFAULT')).toBe(
      true,
    );
  });

  test('appeal path mirrors the seller side after a buyer default', async () => {
    const run = await createRun({ seed: 'buyer-default-appeal' });
    const marked: FarmState = {
      ...receivableState(run.state),
      programsState: {
        applications: [buyerDefaultKey('FWD-0-10-0001')],
        funds: {},
      },
    };
    const clock = { ...marked.clock, day: 35, phase: 'evening' as const };
    const next = settleDueForwardContracts({ ...marked, clock }, clock);
    const session = createSession({ ...run, state: next });
    // Blacklisted buyers appeal through the same tool as seller defaults;
    // the recorded buyer_default marker backs the required evidence argument.
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'spot_elevator',
      evidence: 'buyer default on deferred payment FWD-0-10-0001',
    });
    expect(appeal.code).toBe('OK');
    expect(session.run.state.programsState?.applications ?? []).not.toContain(
      'buyer_default:FWD-0-10-0001',
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#market channels lien guard]]
describe('market channels lien guard', () => {
  test('sell_direct refuses pledged collateral', async () => {
    const run = await createRun({ seed: 'lien-guard-direct' });
    const entry = marketChannelsToolEntries.find(
      (candidate) => candidate.tool.name === 'sell_direct',
    );
    if (entry === undefined) throw new Error('missing sell_direct');
    void marketsToolEntries;
    // The lien guard keys on the resolved lot id, not the crop description,
    // and a direct channel must belong to the loaded catalog.
    const lotId = 'L-LIEN-PUMPKIN';
    const pledged: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'pumpkin',
          quantity: 100,
          unit: 'lb',
          valueCents: 100_000,
          grade: 'grade_1',
        },
      ],
      programsState: {
        applications: [`collateral_pledge:${lotId}`],
        funds: {},
      },
    };
    const result = entry.tool.invoke(
      pledged,
      { channel: 'direct_local', crop: 'pumpkin', quantity: 10 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BUYER_DEFAULT_HAIRCUT_PCT).not.toBeAny();
expectTypeOf(SPOT_SALE_FEE_BPS).not.toBeAny();
expectTypeOf(SPOT_SALE_SLIPPAGE_BPS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(buyerDefaultKey).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(marketChannelsToolEntries).not.toBeAny();
expectTypeOf(marketsToolEntries).not.toBeAny();
expectTypeOf(settleDueForwardContracts).not.toBeAny();
expectTypeOf(spotSaleFrictionCents).not.toBeAny();
expectTypeOf(transactionRoundTripLossCents).not.toBeAny();
