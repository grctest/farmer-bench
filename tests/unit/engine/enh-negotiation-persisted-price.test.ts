/** Legacy negotiation sessions without a persisted fair price must not throw. */
import { describe, expect, test } from 'bun:test';
import { loadNegotiationCatalog } from '../../../src/farmbench/catalog/negotiation.ts';
import type { PersistedNegotiationSession } from '../../../src/farmbench/engine/negotiation.ts';
import {
  createNegotiationSession,
  negotiationAgreedPriceCents,
  reopenNegotiationSession,
  submitNegotiationOffer,
  withdrawNegotiationSession,
} from '../../../src/farmbench/engine/negotiation.ts';

// @lat: [[unit-engine#Engine unit tests#enh-negotiation-persisted-price]]
/** Strips the fair price to simulate a session persisted before it existed. */
function withoutPersistedFairPrice(
  session: PersistedNegotiationSession,
): PersistedNegotiationSession {
  const { fairPriceCents: _fairPriceCents, ...legacy } = session;
  return legacy;
}

describe('negotiation persisted price', () => {
  test('a session without a persisted fair price does not throw', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const opened = createNegotiationSession({
      seed: 'persisted-price',
      sessionId: 'N-PERSISTED-PRICE',
      profile,
      counterpartyId: 'buyer-1',
      subjectKind: 'output',
      fairPriceCents: 5_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 10,
    });
    const legacy = withoutPersistedFairPrice(opened);
    expect(legacy.fairPriceCents).toBeUndefined();
    const reservation = legacy.reservationPriceCents ?? 0;
    const round = () =>
      submitNegotiationOffer({
        session: legacy,
        profile,
        fairPriceCents: 0,
        priceCents: reservation,
        yearIndex: 0,
        day: 10,
      });
    const first = round();
    const second = round();
    expect(first.code).toBe('ACCEPTED');
    expect(second.code).toBe(first.code);
    expect(negotiationAgreedPriceCents(first.session)).toBe(reservation);
    expect(negotiationAgreedPriceCents(second.session)).toBe(
      negotiationAgreedPriceCents(first.session),
    );
  });

  test('walking away keeps the history and reopens under the same id', async () => {
    const catalog = await loadNegotiationCatalog();
    const profile = catalog.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const opened = createNegotiationSession({
      seed: 'withdraw',
      sessionId: 'N-WITHDRAW',
      profile,
      counterpartyId: 'buyer-1',
      subjectKind: 'output',
      fairPriceCents: 5_000,
      relationshipScore: 60,
      openedYearIndex: 0,
      openedDay: 10,
    });
    const countered = submitNegotiationOffer({
      session: opened,
      profile,
      fairPriceCents: 5_000,
      priceCents: 9_000,
      yearIndex: 0,
      day: 10,
    });
    expect(countered.code).toBe('COUNTERED');
    const withdrawn = withdrawNegotiationSession(countered.session);
    expect(withdrawn.status).toBe('withdrawn');
    expect(withdrawn.note).toBe('withdrawn');
    expect(withdrawn.offers).toHaveLength(countered.session.offers.length);
    expect(withdrawn.relationshipScore).toBe(
      countered.session.relationshipScore,
    );
    expect(negotiationAgreedPriceCents(withdrawn)).toBeNull();
    expect(withdrawNegotiationSession(withdrawn).status).toBe('withdrawn');
    const reopened = reopenNegotiationSession(withdrawn, profile, 0, 20);
    expect(reopened?.id).toBe('N-WITHDRAW');
    expect(reopened?.status).toBe('open');
    expect(reopened?.offers).toHaveLength(0);
  });
});
