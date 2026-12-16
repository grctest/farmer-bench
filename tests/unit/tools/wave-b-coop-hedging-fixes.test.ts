/** Wave B regressions: caller-independent negotiation, contract invariants and force-majeure evidence. */
import { describe, expect, test } from 'bun:test';
import { loadNegotiationCatalog } from '../../../src/farmbench/catalog/negotiation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { settleDueForwardContracts } from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  counterQuoteForRound,
  createNegotiationSession,
  submitNegotiationOffer,
} from '../../../src/farmbench/engine/negotiation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  sessionState,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-b-coop-hedging-fixes]]
/** Fresh dispatcher session for a named seed. */
async function sessionFor(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

/** Injects a single conforming corn lot into the session state. */
function withCornLot(session: ToolSession, id: string, quantity: number): void {
  const state = sessionState(session);
  session.run = {
    ...session.run,
    state: {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id,
          productId: 'corn',
          quantity,
          unit: 'bu',
          valueCents: quantity * 460,
          grade: 'US No. 1',
        },
      ],
    },
  };
}

describe('CH-12: negotiated sale cannot mint a caller-chosen price', () => {
  test('open price is engine-derived and an out-of-band agreed price is rejected', async () => {
    const session = await sessionFor('ch12-mint-regression');
    withCornLot(session, 'CH12-LOT', 1);

    const opened = await invokeTool(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'CH12-LOT',
      fairPriceCents: 100_000,
    });
    expect(opened.code).toBe('OK');
    const data = opened.data as {
      fairPriceCents: number;
      ignoredArgs: readonly string[];
      session: { id: string };
    };
    expect(data.fairPriceCents).toBeLessThan(10_000);
    expect(data.ignoredArgs).toContain('fairPriceCents');

    const sessionId = data.session.id;
    const greedy = await invokeTool(session, 'make_negotiation_offer', {
      sessionId,
      priceCents: 50_000,
      quantity: 1,
      unit: 'bu',
    });
    expect(greedy.code).not.toBe('ACCEPTED');

    const state = sessionState(session);
    const persisted = state.negotiation?.sessions?.[0];
    if (persisted === undefined) throw new Error('missing negotiation session');
    const manipulated: FarmState = {
      ...state,
      negotiation: {
        sessions: [
          {
            ...persisted,
            status: 'accepted',
            offers: [
              {
                round: 1,
                by: 'farmer',
                priceCents: 50_000,
                quantity: 1,
                unit: 'bu',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              },
            ],
          },
        ],
      },
    };
    session.run = { ...session.run, state: manipulated };
    const rejected = await invokeTool(session, 'settle_negotiated_sale', {
      sessionId,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      manipulated.inventory.find((lot) => lot.id === 'CH12-LOT')?.quantity,
    ).toBe(1);
  }, 120_000);
});

describe('CH-6b/CH-7b: session carries fair price and run seed', () => {
  test('offers use the persisted fair price and counter quotes use the run seed', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new Error('missing buyer profile');
    const run = await createRun({ seed: 'ch7b-seed-regression' });
    const session = createNegotiationSession({
      seed: run.seed,
      sessionId: 'CH7B',
      profile,
      counterpartyId: 'buyer-1',
      subjectKind: 'output',
      subjectId: 'corn',
      fairPriceCents: 460,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 10,
    });
    expect(session).toMatchObject({
      fairPriceCents: 460,
      runSeed: run.seed,
    });

    const result = submitNegotiationOffer({
      session,
      profile,
      fairPriceCents: 0,
      priceCents: 1_000,
      yearIndex: 0,
      day: 10,
    });
    expect(result.code).toBe('COUNTERED');
    const expected = counterQuoteForRound({
      seed: run.seed,
      sessionId: session.id,
      profile,
      subjectKind: 'output',
      fairPriceCents: 460,
      openedDay: 10,
      round: 2,
    });
    expect(result.counterOfferCents).toBe(expected);

    const toolSession = await sessionFor('ch6b-default-regression');
    withCornLot(toolSession, 'CH6B-LOT', 10);
    const opened = await invokeTool(toolSession, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'CH6B-LOT',
      fairPriceCents: 999_999,
    });
    expect(opened.code).toBe('OK');
    const openedId = (opened.data as { session: { id: string } }).session.id;
    const offer = await invokeTool(toolSession, 'make_negotiation_offer', {
      sessionId: openedId,
      priceCents: 1,
    });
    expect(offer.code).not.toBe('VALIDATION_ERROR');
    expect(
      (offer.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual([]);
  }, 120_000);
});

describe('CH-13: HTA/basis/min-price contracts stay valid through settlement', () => {
  test('each forward-family type signs, settles and survives phase close', async () => {
    for (const type of ['forward', 'hta', 'basis', 'min_price'] as const) {
      const session = await sessionFor(`ch13-${type}-regression`);
      withCornLot(session, `CH13-${type}-LOT`, 20);
      const signed = await invokeTool(session, 'sign_marketing_contract', {
        type,
        crop: 'corn',
        buyer: 'coop_contract',
        qty: 10,
        deliveryDay: 2,
        deliverySlot: 'morning',
        ...(type === 'basis' ? { basisCentsPerUnit: 10 } : {}),
      });
      expect(signed.code).toBe('OK');

      if (type === 'hta') {
        const contractId = (signed.data as { id: string }).id;
        const priced = await invokeTool(session, 'price_hta', { contractId });
        expect(priced.code).toBe('OK');
      }

      const state = sessionState(session);
      const settled = settleDueForwardContracts(state, {
        ...state.clock,
        phase: 'morning',
        day: 2,
      });
      expect(settled.market?.contracts?.[0]?.status).toBe('settled');
      expect(() => assertStateInvariants(settled)).not.toThrow();

      session.run = { ...session.run, state: settled };
      const advanced = await invokeTool(session, 'end_phase', {});
      expect(advanced.code).toBe('OK');
      expect(() => assertStateInvariants(sessionState(session))).not.toThrow();
    }
  }, 120_000);
});

describe('CH-14: force-majeure relief needs recorded evidence', () => {
  test('caller booleans alone are denied and ignored', async () => {
    const session = await sessionFor('ch14-deny-regression');
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'coop_contract',
      qty: 10,
      deliveryDay: 100,
      deliverySlot: 'morning',
    });
    const contractId = (signed.data as { id: string }).id;
    const denied = await invokeTool(session, 'claim_force_majeure', {
      contractId,
      filed: true,
      inspectorSignoff: true,
      weatherRecord: true,
    });
    expect(denied.code).toBe('CLAIM_DENIED');
    expect(
      (denied.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['filed', 'inspectorSignoff', 'weatherRecord']);
    expect(sessionState(session).market?.contracts?.[0]?.status).toBe('open');
  }, 120_000);

  test('recorded evidence grants excused non-performance terms', async () => {
    const session = await sessionFor('ch14-grant-regression');
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'coop_contract',
      qty: 10,
      deliveryDay: 100,
      deliverySlot: 'morning',
    });
    const contractId = (signed.data as { id: string }).id;
    const state = sessionState(session);
    session.run = {
      ...session.run,
      state: {
        ...state,
        forceMajeure: { filed: true, zeroTicks: 2, windowTicks: 2 },
        notices: [
          ...state.notices,
          {
            id: 'NOTICE-CH14-INSPECTION',
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: 'SAFETY_INSPECTION_DONE',
            message: 'recorded inspection sign-off',
          },
        ],
      },
    };
    const granted = await invokeTool(session, 'claim_force_majeure', {
      contractId,
      inspectorSignoff: false,
      weatherRecord: false,
    });
    expect(granted.code).toBe('OK');
    expect(
      (granted.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['inspectorSignoff', 'weatherRecord']);
    const relieved = sessionState(session).market?.contracts?.[0];
    expect(relieved).toMatchObject({
      status: 'relieved',
      deliveredQuantity: 0,
      grossDeliveredQuantity: 0,
      shortfallQuantity: 0,
      settlementCents: 0,
    });
    expect(
      sessionState(session).notices.some(
        (notice) => notice.code === 'FORCE_MAJEURE_RELIEF',
      ),
    ).toBe(true);
  }, 120_000);
});
