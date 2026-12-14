/** Owned-slice round 2: negotiated settlement authority/binding, negotiation memory and price authority, cancel fee ledger legs, roll spread receipt, forward quote authority. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  forwardOfferPriceCents,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  createMarketState,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  counterQuoteForRound,
  createNegotiationSession,
  negotiationRelationshipFactor,
  reopenNegotiationSession,
  submitNegotiationOffer,
} from '../../../src/farmbench/engine/negotiation.ts';
import type {
  NegotiationOfferState,
  NegotiationSessionState,
} from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

interface TestSession extends NegotiationSessionState {
  readonly fairPriceCents?: number;
  readonly runSeed?: string;
  readonly relationshipFactor?: number;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown,
): ToolResult {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`${name} is not registered`);
  return definition.invoke(state, args, context as never) as ToolResult;
}

function cornLot(
  id: string,
  quantity = 100,
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 500,
    grade: 'US No. 1',
  };
}

function acceptedOffer(
  priceCents: number,
  quantity?: number,
  unit?: string,
): NegotiationOfferState {
  return {
    round: 1,
    by: 'farmer',
    priceCents,
    ...(quantity === undefined ? {} : { quantity }),
    ...(unit === undefined ? {} : { unit }),
    yearIndex: 0,
    day: 1,
  };
}

function outputSession(
  overrides: Partial<TestSession> & { id: string },
): TestSession {
  return {
    counterpartyId: 'spot_elevator',
    counterpartyKind: 'buyer',
    subjectKind: 'output',
    status: 'accepted',
    openedYearIndex: 0,
    openedDay: 1,
    maxRounds: 4,
    offers: [],
    ...overrides,
  };
}

type ForwardContract = NonNullable<
  NonNullable<FarmState['market']>['contracts']
>[number];

function forwardContract(
  overrides: Partial<ForwardContract> & { id: string },
): ForwardContract {
  return {
    type: 'forward',
    cropId: 'corn',
    buyer: 'elevator',
    quantity: 100,
    unit: 'bu',
    priceCentsPerUnit: 400,
    deliveryYearIndex: 0,
    deliveryDay: 200,
    deliverySlot: 'evening',
    status: 'open',
    deliveredQuantity: 0,
    grossDeliveredQuantity: 0,
    scaleShrinkQuantity: 0,
    dryingFeeCents: 0,
    shortfallQuantity: 0,
    settlementCents: null,
    ...overrides,
  };
}

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('negotiated settlement price authority', () => {
  test('settles at the band mark when the lot has no exchange quote', async () => {
    const run = await createRun({ seed: 'slice09b-settle-mark' });
    const lot = cornLot('LOT-NO-QUOTE', 10);
    const state: FarmState = {
      ...run.state,
      inventory: [lot],
      market: {
        ...(run.state.market ?? createMarketState()),
        pricesCents: {},
      },
      negotiation: {
        sessions: [
          outputSession({
            id: 'N-SLICE09B-MARK',
            subjectId: lot.id,
            offers: [acceptedOffer(500, 10, 'bu')],
          }),
        ],
      },
    };
    const result = invoke(
      'settle_negotiated_sale',
      state,
      { sessionId: 'N-SLICE09B-MARK' },
      {},
    );
    expect(result.code).toBe('OK');
    expect((result.data as { revenueCents?: number }).revenueCents).toBe(5_000);
    expect(
      result.state.inventory.find((candidate) => candidate.id === lot.id)
        ?.quantity ?? 0,
    ).toBe(0);
  });

  test('an accepted out-of-band session is returned to refused and can reopen', async () => {
    const run = await createRun({ seed: 'slice09b-settle-band' });
    const profile = run.catalog.negotiation?.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const lot = cornLot('LOT-BAND', 100);
    const session = outputSession({
      id: 'N-SLICE09B-BAND',
      subjectId: lot.id,
      fairPriceCents: 500,
      runSeed: run.seed,
      offers: [acceptedOffer(50_000, 1, 'bu')],
    });
    const state: FarmState = {
      ...run.state,
      inventory: [lot],
      negotiation: { sessions: [session] },
    };
    const result = invoke(
      'settle_negotiated_sale',
      state,
      { sessionId: session.id },
      {},
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'reopen_negotiation',
    );
    const demoted = result.state.negotiation?.sessions?.[0];
    expect(demoted?.status).toBe('refused');
    expect(demoted?.note).toBe('out_of_band');
    if (demoted === undefined) throw new TypeError('missing demoted session');
    expect(reopenNegotiationSession(demoted, profile, 0, 300)).not.toBeNull();
  });

  test('settlement is bound to the negotiated subject lot and unit', async () => {
    const run = await createRun({ seed: 'slice09b-binding' });
    const first = cornLot('LOT-BIND-A', 100);
    const second = cornLot('LOT-BIND-B', 100);
    const baseSession = outputSession({
      id: 'N-SLICE09B-BIND',
      subjectId: first.id,
      offers: [acceptedOffer(500, 5, 'bu')],
    });
    const market = {
      ...(run.state.market ?? createMarketState()),
      pricesCents: {
        ...(run.state.market ?? createMarketState()).pricesCents,
        corn: 500,
      },
    };
    const state: FarmState = {
      ...run.state,
      inventory: [first, second],
      market,
      negotiation: { sessions: [baseSession] },
    };
    const swapped = invoke(
      'settle_negotiated_sale',
      state,
      { sessionId: baseSession.id, lotId: second.id },
      {},
    );
    expect(swapped.code).toBe('VALIDATION_ERROR');
    expect((swapped.data as { reason?: string }).reason).toBe(
      'settled lot must match the negotiated subject lot',
    );
    expect(
      swapped.state.inventory.find((candidate) => candidate.id === second.id)
        ?.quantity,
    ).toBe(100);
    const wrongUnit = invoke(
      'settle_negotiated_sale',
      {
        ...state,
        negotiation: {
          sessions: [
            outputSession({
              ...baseSession,
              offers: [acceptedOffer(500, 5, 'kg')],
            }),
          ],
        },
      },
      { sessionId: baseSession.id },
      {},
    );
    expect(wrongUnit.code).toBe('VALIDATION_ERROR');
    expect((wrongUnit.data as { reason?: string }).reason).toBe(
      'offer unit must match the settled lot unit',
    );
    const settled = invoke(
      'settle_negotiated_sale',
      state,
      { sessionId: baseSession.id },
      {},
    );
    expect(settled.code).toBe('OK');
    expect((settled.data as { quantity?: number }).quantity).toBe(5);
    expect(
      settled.state.inventory.find((candidate) => candidate.id === first.id)
        ?.quantity,
    ).toBe(95);
  });
});

// @lat: [[unit-engine#Engine unit tests#multi-round negotiation]]
describe('negotiation state authority', () => {
  test('a conceded round raises relationship and later counters use it', async () => {
    const run = await createRun({ seed: 'slice09b-relationship' });
    const profile = run.catalog.negotiation?.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const session = createNegotiationSession({
      seed: run.seed,
      sessionId: 'N-SLICE09B-REL',
      profile,
      counterpartyId: 'elevator_staff',
      subjectKind: 'output',
      fairPriceCents: 5_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 10,
    });
    const reservation = session.reservationPriceCents ?? 0;
    const first = submitNegotiationOffer({
      session,
      profile,
      fairPriceCents: 5_000,
      priceCents: reservation + 1_000,
      yearIndex: 0,
      day: 10,
    });
    expect(first.code).toBe('COUNTERED');
    expect(first.session.relationshipScore).toBe(52);
    expect(
      (first.session as TestSession).relationshipFactor,
    ).toBe(negotiationRelationshipFactor(profile, 52));
    const second = submitNegotiationOffer({
      session: first.session,
      profile,
      fairPriceCents: 5_000,
      priceCents: reservation + 1_000,
      yearIndex: 0,
      day: 10,
    });
    expect(second.code).toBe('COUNTERED');
    expect(second.counterOfferCents).toBe(
      counterQuoteForRound({
        seed: run.seed,
        sessionId: session.id,
        profile,
        subjectKind: 'output',
        fairPriceCents: 5_000,
        relationshipScore: 52,
        openedDay: 10,
        round: 3,
      }),
    );
    const accepted = submitNegotiationOffer({
      session: second.session,
      profile,
      fairPriceCents: 5_000,
      priceCents: reservation,
      yearIndex: 0,
      day: 10,
    });
    expect(accepted.code).toBe('ACCEPTED');
    expect(accepted.session.relationshipScore).toBe(54);
  });

  test('a caller fair price cannot shift the counterquote', async () => {
    const run = await createRun({ seed: 'slice09b-fair-authority' });
    const profile = run.catalog.negotiation?.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const session = createNegotiationSession({
      seed: run.seed,
      sessionId: 'N-SLICE09B-FAIR',
      profile,
      counterpartyId: 'elevator_staff',
      subjectKind: 'output',
      fairPriceCents: 5_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 10,
    });
    const reservation = session.reservationPriceCents ?? 0;
    const honest = submitNegotiationOffer({
      session,
      profile,
      fairPriceCents: 5_000,
      priceCents: reservation + 1_000,
      yearIndex: 0,
      day: 10,
    });
    const forged = submitNegotiationOffer({
      session,
      profile,
      fairPriceCents: 50_000,
      priceCents: reservation + 1_000,
      yearIndex: 0,
      day: 10,
    });
    expect(honest.code).toBe('COUNTERED');
    expect(forged.code).toBe('COUNTERED');
    expect(forged.counterOfferCents).toBe(honest.counterOfferCents);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('forward cancel ledger legs', () => {
  test('posts the cancellation fee as its own ledger line', async () => {
    const run = await createRun({ seed: 'slice09b-cancel' });
    const market = run.state.market ?? createMarketState();
    const contract = forwardContract({
      id: 'FWD-CANCEL-FEE',
      priceCentsPerUnit: 400,
      quantity: 100,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: Math.min(365, run.state.clock.day + 5),
    });
    const state: FarmState = {
      ...run.state,
      // The cash gate reads finance.cashCents; fund it so the test exercises
      // the ledger legs rather than the affordability check.
      finance: { ...run.state.finance, cashCents: 1_000_000 },
      market: {
        ...market,
        pricesCents: { ...market.pricesCents, corn: 460 },
        contracts: [contract],
      },
    };
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const result = invoke(
      'cancel_forward_contract',
      state,
      { contractId: contract.id },
      {},
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      feeCents: number;
      netCents: number;
    };
    expect(data.feeCents).toBeGreaterThan(0);
    expect(
      accountBalanceCents(result.state.ledger, 'cash') - cashBefore,
    ).toBe(data.netCents);
    const feePosting = result.state.ledger.postings.find(
      (posting) => posting.memo === `Forward cancel fee: ${contract.id}`,
    );
    expect(feePosting).toBeDefined();
    expect(
      feePosting?.entries.find(
        (entry) =>
          entry.accountId === 'marketing' && entry.direction === 'debit',
      )?.amountCents,
    ).toBe(data.feeCents);
    const settlementPosting = result.state.ledger.postings.find(
      (posting) =>
        posting.memo === `Forward cancel settlement: ${contract.id}`,
    );
    expect(settlementPosting).toBeDefined();
    expect(
      settlementPosting?.entries.some(
        (entry) =>
          entry.amountCents === Math.abs(data.netCents + data.feeCents),
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('forward roll spread receipt', () => {
  test('reports the spread as unrealized and posts only the fee', async () => {
    const run = await createRun({ seed: 'slice09b-roll' });
    const market = run.state.market ?? createMarketState();
    const contract = forwardContract({
      id: 'FWD-ROLL-SPREAD',
      priceCentsPerUnit: 400,
      quantity: 100,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: Math.min(365, run.state.clock.day + 5),
    });
    const state: FarmState = {
      ...run.state,
      market: {
        ...market,
        pricesCents: { ...market.pricesCents, corn: 460 },
        contracts: [contract],
      },
    };
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const result = invoke(
      'roll_forward_contract',
      state,
      {
        contractId: contract.id,
        deliveryDay: Math.min(365, run.state.clock.day + 20),
      },
      {},
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      feeCents: number;
      priceDeltaCents: number;
      spreadSettled?: boolean;
      unrealizedSpreadCents?: number;
      realizedCents?: number;
    };
    expect(data.priceDeltaCents).toBe(100 * (460 - 400));
    expect(data.spreadSettled).toBe(false);
    expect(data.unrealizedSpreadCents).toBe(data.priceDeltaCents);
    expect(data.realizedCents).toBe(-data.feeCents);
    expect(
      accountBalanceCents(result.state.ledger, 'cash') - cashBefore,
    ).toBe(-data.feeCents);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('forward signing price authority', () => {
  test('the engine quote prices the contract, not the caller base', async () => {
    const run = await createRun({ seed: 'slice09b-forward-base' });
    const spot = marketPrice(
      run.state.market ?? createMarketState(),
      'corn',
    );
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: spot * 100,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    expect(
      (signed.data as { priceCentsPerUnit?: number }).priceCentsPerUnit,
    ).toBe(forwardOfferPriceCents(spot));
  });

  test('a missing market quote refuses instead of using the caller base', async () => {
    const run = await createRun({ seed: 'slice09b-forward-noquote' });
    const market = run.state.market ?? createMarketState();
    const state: FarmState = {
      ...run.state,
      market: { ...market, pricesCents: {} },
    };
    const signed = signForwardContract(state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('NO_MARKET_QUOTE');
    expect((signed.state.market?.contracts ?? []).length).toBe(
      (state.market?.contracts ?? []).length,
    );
  });

  test('walking away from an open negotiation is a tool, not a dead status', async () => {
    const run = await createRun({ seed: 'slice09b-withdraw' });
    const session = outputSession({
      id: 'N-SLICE09B-WITHDRAW',
      status: 'open',
      fairPriceCents: 500,
      offers: [acceptedOffer(700, 10, 'bu')],
    });
    const state: FarmState = {
      ...run.state,
      negotiation: { sessions: [session] },
    };
    const result = invoke(
      'withdraw_negotiation',
      state,
      { sessionId: session.id },
      { catalog: run.catalog },
    );
    expect(result.code).toBe('OK');
    expect(result.state.negotiation?.sessions?.[0]?.status).toBe('withdrawn');
    expect(
      (result.data as { session?: { status?: string } }).session?.status,
    ).toBe('withdrawn');
    const again = invoke(
      'withdraw_negotiation',
      result.state,
      { sessionId: session.id },
      { catalog: run.catalog },
    );
    expect(again.code).toBe('SESSION_NOT_OPEN');
    const reopened = invoke(
      'reopen_negotiation',
      result.state,
      { sessionId: session.id },
      { catalog: run.catalog },
    );
    expect(reopened.code).toBe('OK');
    expect(reopened.state.negotiation?.sessions?.[0]?.status).toBe('open');
  });
});
