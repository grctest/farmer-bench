/** Multi-round negotiation, options and structured marketing: offers, reservation prices, option settlement. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadNegotiationCatalog } from '../../../src/farmbench/catalog/negotiation.ts';
import { loadOptionsCatalog } from '../../../src/farmbench/catalog/options.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createMarketState,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  counterQuoteForRound,
  createNegotiationSession,
  expireNegotiationSession,
  negotiatedSaleBand,
  negotiatedSalePriceWithinBand,
  negotiationAgreedPriceCents,
  openingCounterQuoteCents,
  seededReservationPriceCents,
  submitNegotiationOffer,
} from '../../../src/farmbench/engine/negotiation.ts';
import {
  openOptionPosition,
  optionIntrinsicValueCents,
  optionMarginCallCents,
  optionMarginCents,
  optionMarkValueCents,
  optionPremiumCentsPerUnit,
  optionPremiumTotalCents,
  settleOptionPosition,
  shouldExerciseOption,
  structuredMarketingPayoffCents,
} from '../../../src/farmbench/engine/options.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
};

// @lat: [[unit-engine#Engine unit tests#multi-round negotiation]]
describe('multi-round negotiation', () => {
  test('reservation prices are seeded and relationship-sensitive', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'supplier',
    );
    if (profile === undefined) throw new TypeError('missing supplier profile');
    const base = {
      seed: 'negotiation-seed',
      sessionId: 'N-1',
      profile,
      subjectKind: 'input' as const,
      fairPriceCents: 100_000,
      openedDay: 10,
    };
    const friendly = seededReservationPriceCents({
      ...base,
      relationshipScore: 90,
    });
    const hostile = seededReservationPriceCents({
      ...base,
      relationshipScore: 10,
    });
    // Buying: a better relationship lowers the counterparty's minimum
    // acceptance price, so the hidden walk-away moves in the farmer's favour.
    expect(friendly).toBeLessThan(hostile);
    // Selling: a better buyer relationship raises the buyer's maximum.
    const sellFriendly = seededReservationPriceCents({
      ...base,
      subjectKind: 'output',
      relationshipScore: 90,
    });
    const sellHostile = seededReservationPriceCents({
      ...base,
      subjectKind: 'output',
      relationshipScore: 10,
    });
    expect(sellFriendly).toBeGreaterThan(sellHostile);
    expect(
      seededReservationPriceCents({ ...base, relationshipScore: 90 }),
    ).toBe(friendly);
    const session = createNegotiationSession({
      ...base,
      counterpartyId: 'supplier-1',
      relationshipScore: 90,
      openedYearIndex: 0,
    });
    expect(session.reservationPriceCents).toBe(friendly);
    expect(session.expiresDay).toBe(13);
    expect(session.status).toBe('open');
  });

  test('the settlement band is published around the engine mark', () => {
    expect(negotiatedSaleBand(10_000)).toEqual({
      minCents: 5_000,
      maxCents: 20_000,
      minMultiple: 0.5,
      maxMultiple: 2,
    });
    expect(negotiatedSaleBand(0)).toBeNull();
    expect(negotiatedSaleBand(Number.NaN)).toBeNull();
    const band = negotiatedSaleBand(10_000);
    if (band === null) throw new TypeError('missing band');
    expect(negotiatedSalePriceWithinBand(10_000, band.minCents)).toBe(true);
    expect(negotiatedSalePriceWithinBand(10_000, band.maxCents)).toBe(true);
    expect(negotiatedSalePriceWithinBand(10_000, band.minCents - 1)).toBe(
      false,
    );
    expect(negotiatedSalePriceWithinBand(10_000, band.maxCents + 1)).toBe(
      false,
    );
  });

  test('offers counter, accept at the hidden reservation and then refuse', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const session = createNegotiationSession({
      seed: 'negotiation-buyer',
      sessionId: 'N-2',
      profile,
      counterpartyId: 'buyer-1',
      subjectKind: 'output',
      fairPriceCents: 50_000,
      relationshipScore: 60,
      openedYearIndex: 0,
      openedDay: 20,
    });
    const reservation = session.reservationPriceCents ?? 0;
    const first = submitNegotiationOffer({
      session,
      profile,
      fairPriceCents: 50_000,
      priceCents: reservation + 10_000,
      yearIndex: 0,
      day: 20,
    });
    expect(first.code).toBe('COUNTERED');
    expect(first.counterOfferCents).toBeDefined();
    const accepted = submitNegotiationOffer({
      session: first.session,
      profile,
      fairPriceCents: 50_000,
      priceCents: reservation,
      yearIndex: 0,
      day: 20,
    });
    expect(accepted.code).toBe('ACCEPTED');
    expect(negotiationAgreedPriceCents(accepted.session)).toBe(reservation);

    let refusedSession = createNegotiationSession({
      seed: 'negotiation-refuse',
      sessionId: 'N-3',
      profile,
      counterpartyId: 'buyer-1',
      subjectKind: 'output',
      fairPriceCents: 50_000,
      relationshipScore: 60,
      openedYearIndex: 0,
      openedDay: 20,
    });
    const hidden = refusedSession.reservationPriceCents ?? 0;
    for (let round = 0; round < profile.max_rounds; round += 1) {
      const result = submitNegotiationOffer({
        session: refusedSession,
        profile,
        fairPriceCents: 50_000,
        priceCents: hidden * 2,
        yearIndex: 0,
        day: 20,
      });
      refusedSession = result.session;
      if (round < profile.max_rounds - 1) {
        expect(result.code).toBe('COUNTERED');
      } else {
        expect(result.code).toBe('REFUSED');
      }
    }
    expect(refusedSession.status).toBe('refused');
    expect(expireNegotiationSession(session, 0, 99).status).toBe('expired');
    expect(
      openingCounterQuoteCents({
        seed: 'quote-seed',
        sessionId: 'Q-1',
        profile,
        subjectKind: 'output',
        fairPriceCents: 50_000,
        openedDay: 20,
      }),
    ).toBeLessThan(50_000);
    expect(
      counterQuoteForRound({
        seed: 'quote-seed',
        sessionId: 'Q-1',
        profile,
        subjectKind: 'output',
        fairPriceCents: 50_000,
        openedDay: 20,
        round: 3,
      }),
    ).toBeGreaterThanOrEqual(
      openingCounterQuoteCents({
        seed: 'quote-seed',
        sessionId: 'Q-1',
        profile,
        subjectKind: 'output',
        fairPriceCents: 50_000,
        openedDay: 20,
      }),
    );
  });

  test('counteroffers do not invert to the hidden reservation', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const base = {
      seed: 'negotiation-inversion',
      sessionId: 'N-INVERT',
      profile,
      subjectKind: 'output' as const,
      fairPriceCents: 50_000,
      relationshipScore: 60,
      openedDay: 20,
    };
    const session = createNegotiationSession({
      ...base,
      counterpartyId: 'buyer-1',
      openedYearIndex: 0,
    });
    const reservation = session.reservationPriceCents ?? 0;
    const opening = openingCounterQuoteCents(base);
    const concession = Math.min(0.95, profile.per_round_concession_pct / 100);
    const progress = (round: number) =>
      Math.min(1, 1 - (1 - concession) ** (round - 1));
    const rounds = [2, 3, 4, 5];
    const quotes = rounds.map((round) =>
      counterQuoteForRound({ ...base, round }),
    );
    const implied = quotes.map(
      (quote, index) =>
        opening + (quote - opening) / progress(rounds[index] ?? 2),
    );
    expect(new Set(implied).size).toBeGreaterThan(1);
    expect(implied).not.toContain(reservation);
    for (let index = 0; index + 2 < quotes.length; index += 1) {
      const q1 = quotes[index] ?? 0;
      const q2 = quotes[index + 1] ?? 0;
      const q3 = quotes[index + 2] ?? 0;
      const p1 = progress(rounds[index] ?? 2);
      const p2 = progress(rounds[index + 1] ?? 3);
      const p3 = progress(rounds[index + 2] ?? 4);
      expect(opening + (q2 - q1) / (p2 - p1)).not.toBe(reservation);
      expect(opening + (q3 - q1) / (p3 - p1)).not.toBe(reservation);
    }
  });

  test('lease subjects open as landlord negotiations', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'supplier',
    );
    if (profile === undefined) throw new TypeError('missing supplier profile');
    const session = createNegotiationSession({
      seed: 'lease-subject',
      sessionId: 'N-LEASE',
      profile,
      counterpartyId: 'landlord-hansen',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
      fairPriceCents: 4_000_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 10,
    });
    expect(session.counterpartyKind).toBe('landlord');
  });

  test('the status tool never leaks the reservation price', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles[0];
    if (profile === undefined) throw new TypeError('missing profile');
    const session = createNegotiationSession({
      seed: 'negotiation-tool',
      sessionId: 'N-TOOL',
      profile,
      counterpartyId: 'supplier-1',
      subjectKind: 'input',
      fairPriceCents: 10_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 5,
    });
    const run = await createRun({ seed: 'negotiation-tool-run' });
    const state = {
      ...run.state,
      negotiation: { sessions: [session] },
    };
    const result = tool(
      'get_negotiation_status',
      state,
      {},
      { catalog: run.catalog },
    );
    const encoded = JSON.stringify(result.data);
    expect(encoded).not.toContain('reservationPriceCents');
    expect(result.data).toMatchObject({
      sessions: [
        expect.objectContaining({
          id: 'N-TOOL',
          status: 'open',
          markCents: 10_000,
          acceptedBand: {
            minCents: 5_000,
            maxCents: 20_000,
            minMultiple: 0.5,
            maxMultiple: 2,
          },
        }),
      ],
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('options and structured marketing', () => {
  test('premiums, margin, intrinsic value and exercise/expiry settle', async () => {
    const catalog = await loadOptionsCatalog();
    const contract = catalog.contracts.find(
      (candidate) => candidate.id === 'opt-corn-call-dec',
    );
    if (contract === undefined) throw new TypeError('missing corn call');
    expect(optionPremiumCentsPerUnit(contract, 500)).toBe(20);
    expect(optionPremiumTotalCents(contract, 500, 5_000)).toBe(100_000);
    expect(
      optionMarginCents({
        contract,
        side: 'long',
        strikeCentsPerUnit: 500,
        quantity: 5_000,
      }),
    ).toBe(0);
    const short = openOptionPosition({
      id: 'O-SHORT',
      contract,
      side: 'short',
      quantity: 5_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 100,
      expiresYearIndex: 0,
      expiresDay: 320,
    });
    expect(short.marginCents).toBe(375_000);
    expect(short.status).toBe('open');

    const long = openOptionPosition({
      id: 'O-LONG',
      contract,
      side: 'long',
      quantity: 5_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 100,
      expiresYearIndex: 0,
      expiresDay: 320,
    });
    expect(optionIntrinsicValueCents(long, 560)).toBe(300_000);
    expect(shouldExerciseOption(long, 560)).toBe(true);
    expect(optionMarkValueCents(long, 560, 0, 300)).toBeGreaterThanOrEqual(
      300_000,
    );
    const exercised = settleOptionPosition({
      position: long,
      underlyingPriceCents: 560,
      yearIndex: 0,
      day: 320,
      exercise: true,
    });
    expect(exercised).toMatchObject({
      cashCents: 300_000,
      reason: 'exercised',
    });
    const expired = settleOptionPosition({
      position: long,
      underlyingPriceCents: 450,
      yearIndex: 0,
      day: 320,
      exercise: false,
    });
    expect(expired).toMatchObject({
      cashCents: -100_000,
      reason: 'expired',
    });
    const shortExpired = settleOptionPosition({
      position: short,
      underlyingPriceCents: 450,
      yearIndex: 0,
      day: 320,
      exercise: false,
    });
    expect(shortExpired.cashCents).toBe(100_000);
    expect(
      optionMarginCallCents({
        position: short,
        underlyingPriceCents: 650,
        maintenancePct: 20,
      }),
    ).toBe(275_000);
    expect(
      structuredMarketingPayoffCents({
        quantity: 1_000,
        floorPriceCentsPerUnit: 500,
        finalPriceCentsPerUnit: 460,
        premiumCentsPerUnit: 15,
      }),
    ).toBe(515_000);
    expect(
      structuredMarketingPayoffCents({
        quantity: 1_000,
        floorPriceCentsPerUnit: 500,
        finalPriceCentsPerUnit: 550,
      }),
    ).toBe(550_000);

    const run = await createRun({ seed: 'options-tool-run' });
    const state = {
      ...run.state,
      options: { positions: [long, short] },
    };
    const result = tool('get_options', state, {}, { catalog: run.catalog });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      openPositions: 2,
      positions: expect.arrayContaining([
        expect.objectContaining({
          id: 'O-LONG',
          markValueCents: expect.any(Number),
        }),
      ]),
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#/ action-tool execution]]
describe('/ action-tool execution', () => {
  test('negotiation tools open, offer, accept and expose only public data', async () => {
    const run = await createRun({ seed: 'negotiation-tools' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = tool(
      'open_negotiation',
      run.state,
      {
        profileId: 'neg-supplier-standard',
        counterpartyId: 'supplier-1',
        subjectId: 'corn',
        subjectKind: 'input',
        fairPriceCents: 100_000,
        relationshipScore: 70,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new TypeError('missing session');
    const reservation = session.reservationPriceCents ?? 0;
    const offer = tool(
      'make_negotiation_offer',
      opened.state,
      {
        sessionId: session.id,
        fairPriceCents: 100_000,
        priceCents: reservation,
      },
      context,
    );
    expect(offer.code).toBe('ACCEPTED');
    expect(offer.data).toMatchObject({
      session: expect.objectContaining({ status: 'accepted' }),
    });
    expect(JSON.stringify(offer.data)).not.toContain('reservationPriceCents');
    expect(
      tool(
        'make_negotiation_offer',
        offer.state,
        { sessionId: 'missing', priceCents: 1 },
        context,
      ).code,
    ).toBe('UNKNOWN_SESSION');
  });

  test('option tools post premium, exercise cash and balanced ledger entries', async () => {
    const run = await createRun({ seed: 'options-tools' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = tool(
      'open_option',
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
        expiresDay: 320,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    expect(opened.data).toMatchObject({
      premiumCents: 100_000,
      marginCents: 0,
    });
    const openFeeCents = (opened.data as { feeCents: number }).feeCents;
    expect(openFeeCents).toBeGreaterThan(0);
    expect(opened.state.finance.cashCents).toBe(
      run.state.finance.cashCents - 100_000 - openFeeCents,
    );
    assertLedgerBalanced(opened.state.ledger);
    const positionId = (
      opened.state.options?.positions?.[0] as { id?: string } | undefined
    )?.id;
    if (positionId === undefined) throw new TypeError('missing option');
    // Settlement marks to the engine market: a caller-supplied underlying
    // price is accepted but ignored (benchmark integrity over caller marks).
    const marketPriceCents = marketPrice(
      opened.state.market ?? createMarketState(),
      'corn',
    );
    const expectedIntrinsic = Math.max(0, marketPriceCents - 500) * 5_000;
    const marked = tool(
      'settle_option',
      opened.state,
      {
        positionId,
        underlyingPriceCents: 560,
        exercise: true,
      },
      context,
    );
    expect(marked.code).toBe('OK');
    expect(marked.data).toMatchObject({
      ignoredArgs: ['underlyingPriceCents', 'exercise'],
    });
    const settled = tool(
      'settle_option',
      opened.state,
      { positionId, exercise: true },
      context,
    );
    expect(settled.code).toBe('OK');
    expect(settled.data).toMatchObject({
      lifetimeCashCents: expectedIntrinsic - 100_000,
      reason: 'expired',
    });
    const settleFeeCents = (settled.data as { feeCents: number }).feeCents;
    expect(settleFeeCents).toBeGreaterThan(0);
    expect(settled.state.finance.cashCents).toBe(
      opened.state.finance.cashCents - settleFeeCents,
    );
    assertLedgerBalanced(settled.state.ledger);
    expect(
      tool(
        'open_option',
        run.state,
        { contractId: 'missing', quantity: 1, strikeCentsPerUnit: 500 },
        context,
      ).code,
    ).toBe('UNKNOWN_CONTRACT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(counterQuoteForRound).not.toBeAny();
expectTypeOf(createMarketState).not.toBeAny();
expectTypeOf(createNegotiationSession).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(expireNegotiationSession).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadNegotiationCatalog).not.toBeAny();
expectTypeOf(loadOptionsCatalog).not.toBeAny();
expectTypeOf(marketPrice).not.toBeAny();
expectTypeOf(negotiationAgreedPriceCents).not.toBeAny();
expectTypeOf(openOptionPosition).not.toBeAny();
expectTypeOf(openingCounterQuoteCents).not.toBeAny();
expectTypeOf(optionIntrinsicValueCents).not.toBeAny();
expectTypeOf(optionMarginCallCents).not.toBeAny();
expectTypeOf(optionMarginCents).not.toBeAny();
expectTypeOf(optionMarkValueCents).not.toBeAny();
expectTypeOf(optionPremiumCentsPerUnit).not.toBeAny();
expectTypeOf(optionPremiumTotalCents).not.toBeAny();
expectTypeOf(seededReservationPriceCents).not.toBeAny();
expectTypeOf(settleOptionPosition).not.toBeAny();
expectTypeOf(shouldExerciseOption).not.toBeAny();
expectTypeOf(structuredMarketingPayoffCents).not.toBeAny();
expectTypeOf(submitNegotiationOffer).not.toBeAny();
