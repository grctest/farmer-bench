/** Wave C regressions: computed co-op/hedging economics must reach cash and state. */
import { describe, expect, test } from 'bun:test';
import { buyerStandingKey } from '../../../src/farmbench/engine/buyer-standing.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  settleDueCoopCapitalCalls,
  writeDownCoopFailure,
} from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  createMarketState,
  type ForwardMarketingContractType,
} from '../../../src/farmbench/engine/markets.ts';
import {
  adjustReputation,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-c-coop]]
const BUYER = 'buyer-wavec';

/** Opens a fresh dispatcher session. */
async function sessionFor(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

/** A single conforming grain lot used by every staged scenario. */
function lot(): FarmState['inventory'][number] {
  return {
    id: 'LOT-WAVEC',
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 50_000,
    grade: 'US No. 1',
  };
}

/** Cash actually posted by the ledger for the supplied state. */
function ledgerCash(state: FarmState): number {
  return accountBalanceCents(state.ledger, 'cash');
}

describe('Wave C: accepted negotiation settles at the agreed price', () => {
  test('settle_negotiated_sale consumes the lot and posts the agreed price, ignoring caller prices', async () => {
    const session = await sessionFor('wavec-negotiation');
    session.run = {
      ...session.run,
      state: { ...session.run.state, inventory: [lot()] },
    };

    const opened = await invokeTool(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      counterpartyId: BUYER,
      subjectKind: 'output',
      subjectId: 'LOT-WAVEC',
      fairPriceCents: 500,
      relationshipScore: 50,
    });
    expect(opened.code).toBe('OK');
    const openedSession = session.run.state.negotiation?.sessions?.[0];
    if (openedSession === undefined) throw new Error('missing session');
    const reservation = openedSession.reservationPriceCents;
    if (reservation === undefined) throw new Error('missing reservation');

    const offered = await invokeTool(session, 'make_negotiation_offer', {
      sessionId: openedSession.id,
      fairPriceCents: 500,
      priceCents: reservation,
      quantity: 10,
      unit: 'bu',
    });
    expect(offered.code).toBe('ACCEPTED');
    const agreed = (offered.data as { session: { agreedPriceCents: number } })
      .session.agreedPriceCents;
    expect(agreed).toBe(reservation);

    const cashBefore = ledgerCash(session.run.state);
    const settled = await invokeTool(session, 'settle_negotiated_sale', {
      sessionId: openedSession.id,
      priceCents: 1,
    });
    expect(settled.code).toBe('OK');
    expect(settled.data).toMatchObject({
      sessionId: openedSession.id,
      lotId: 'LOT-WAVEC',
      quantity: 10,
      priceCents: agreed,
      ignoredPriceCents: 1,
    });
    expect(settled.data).not.toMatchObject({ priceCents: 1 });

    const after = session.run.state;
    expect(ledgerCash(after) - cashBefore).toBe(agreed * 10);
    expect(after.finance.cashCents).toBe(ledgerCash(after));
    expect(after.inventory[0]?.quantity).toBe(90);
    const buyer = (settled.data as { counterpartyId: string }).counterpartyId;
    expect(getReputationScore(after, buyerStandingKey(buyer))).toBeGreaterThan(
      50,
    );
    assertLedgerBalanced(after.ledger);

    const again = await invokeTool(session, 'settle_negotiated_sale', {
      sessionId: openedSession.id,
    });
    expect(again.code).toBe('ALREADY_SETTLED');
  }, 120_000);
});

describe('Wave C: reputation changes forward/HTA payout and is recorded on delivery', () => {
  async function settleWithScore(
    seed: string,
    type: ForwardMarketingContractType,
    score: number,
  ): Promise<{
    readonly settlementCents: number;
    readonly scoreAfter: number;
    readonly state: FarmState;
  }> {
    const run = await createRun({ seed });
    let state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, phase: 'evening' },
      market: {
        ...(run.state.market ?? createMarketState()),
        pricesCents: { corn: 500 },
      },
      inventory: [lot()],
    };
    if (score !== 50) {
      state = adjustReputation(state, BUYER, score - 50, 'wave-c setup');
    }
    const signed = signForwardContract(state, {
      cropId: 'corn',
      buyer: BUYER,
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: state.clock.day,
      deliverySlot: 'evening',
      type,
    });
    if (signed.code !== 'OK') throw new Error(`sign failed: ${signed.code}`);
    const settled = settleDueForwardContracts(signed.state, state.clock);
    return {
      settlementCents: settled.market?.contracts?.[0]?.settlementCents ?? 0,
      scoreAfter: getReputationScore(settled, BUYER),
      state: settled,
    };
  }

  test('a trusted buyer pays more at forward and HTA settlement and delivery lifts reputation', async () => {
    const forwardNeutral = await settleWithScore(
      'wavec-fwd-neutral',
      'forward',
      50,
    );
    const forwardTrusted = await settleWithScore(
      'wavec-fwd-trusted',
      'forward',
      85,
    );
    expect(forwardTrusted.settlementCents).toBeGreaterThan(
      forwardNeutral.settlementCents,
    );
    expect(forwardNeutral.scoreAfter).toBeGreaterThan(50);
    expect(forwardTrusted.scoreAfter).toBeGreaterThan(85);
    assertLedgerBalanced(forwardNeutral.state.ledger);
    assertLedgerBalanced(forwardTrusted.state.ledger);
    expect(forwardTrusted.state.finance.cashCents).toBe(
      ledgerCash(forwardTrusted.state),
    );

    const htaNeutral = await settleWithScore('wavec-hta-neutral', 'hta', 50);
    const htaTrusted = await settleWithScore('wavec-hta-trusted', 'hta', 85);
    expect(htaTrusted.settlementCents).toBeGreaterThan(
      htaNeutral.settlementCents,
    );
    expect(htaTrusted.scoreAfter).toBeGreaterThan(85);
    assertLedgerBalanced(htaTrusted.state.ledger);
  }, 120_000);
});

describe('Wave C: co-op capital calls and failures reach the Night path', () => {
  test('a scheduled call appears in obligations and settles, then failure zeroes equity and the stale asset', async () => {
    const session = await sessionFor('wavec-coop');
    const joined = await invokeTool(session, 'join_coop', { shares: 2 });
    expect(joined.code).toBe('OK');
    const equityBefore =
      session.run.state.extendedSystems?.coop?.equityCents ?? 0;
    expect(equityBefore).toBeGreaterThan(0);
    const cashBefore = ledgerCash(session.run.state);

    // The annual issuer only opens from the published issue day (day 30).
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 30,
          ticks: session.run.state.clock.yearIndex * 1460 + 29 * 4,
        },
      },
    };
    const scheduled = await invokeTool(session, 'schedule_coop_capital_call', {
      callPct: 0.1,
    });
    expect(scheduled.code).toBe('OK');
    const callCents = (scheduled.data as { callCents: number }).callCents;
    expect(callCents).toBeGreaterThan(0);
    expect(
      session.run.state.scheduled.some(
        (item) => item.kind === COOP_CAPITAL_CALL_KIND,
      ),
    ).toBe(true);
    expect(ledgerCash(session.run.state)).toBe(cashBefore);

    const obligations = await invokeTool(session, 'get_upcoming_obligations', {
      horizonDays: 30,
    });
    expect(obligations.code).toBe('OK');
    const items = (obligations.data as { items: readonly { kind: string }[] })
      .items;
    expect(items.some((item) => item.kind === COOP_CAPITAL_CALL_KIND)).toBe(
      true,
    );

    const callDueDay = (scheduled.data as { dueDay: number }).dueDay;
    const callDueYearIndex = (scheduled.data as { dueYearIndex: number })
      .dueYearIndex;
    const nightClock = {
      ...session.run.state.clock,
      day: callDueDay,
      yearIndex: callDueYearIndex,
      phase: 'night' as const,
      ticks: callDueYearIndex * 1460 + (callDueDay - 1) * 4 + 3,
    };
    const afterCall = settleDueCoopCapitalCalls(session.run.state, nightClock);
    expect(afterCall.extendedSystems?.coop?.capitalCallCents).toBe(callCents);
    expect(afterCall.extendedSystems?.coop?.equityCents).toBe(
      equityBefore + callCents,
    );
    expect(accountBalanceCents(afterCall.ledger, 'coop_equity')).toBe(
      equityBefore + callCents,
    );
    expect(ledgerCash(afterCall)).toBe(cashBefore - callCents);
    expect(
      afterCall.scheduled.some((item) => item.kind === COOP_CAPITAL_CALL_KIND),
    ).toBe(false);
    assertLedgerBalanced(afterCall.ledger);

    session.run = { ...session.run, state: afterCall };
    const recorded = await invokeTool(session, 'record_coop_failure', {});
    expect(recorded.code).toBe('OK');
    const lossesBefore = accountBalanceCents(afterCall.ledger, 'losses');
    const failed = writeDownCoopFailure(session.run.state, nightClock);
    expect(failed.extendedSystems?.coop?.equityCents).toBe(0);
    expect(accountBalanceCents(failed.ledger, 'coop_equity')).toBe(0);
    expect(accountBalanceCents(failed.ledger, 'losses')).toBe(
      lossesBefore + equityBefore + callCents,
    );
    expect(
      failed.notices.some((notice) => notice.code === 'COOP_FAILURE'),
    ).toBe(true);
    expect(ledgerCash(failed)).toBe(cashBefore - callCents);
    assertLedgerBalanced(failed.ledger);

    const repeated = writeDownCoopFailure(failed, nightClock);
    expect(repeated).toBe(failed);
  }, 120_000);
});
