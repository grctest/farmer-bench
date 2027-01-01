/** Redaction of hidden negotiation reservation prices before tool responses. */

import {
  expireNegotiationSession,
  negotiatedSaleBand,
  negotiationAgreedPriceCents,
  type PersistedNegotiationSession,
} from '../../engine/negotiation.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[tool-domains#Tool domains#Negotiation session redaction#Public negotiation sessions]]
/** Redacts hidden reservation prices before any session reaches the agent. */
export function publicNegotiationSessions(
  state: FarmState,
  sessionId?: string,
) {
  return (state.negotiation?.sessions ?? [])
    .map((session) =>
      expireNegotiationSession(session, state.clock.yearIndex, state.clock.day),
    )
    .filter((session) => sessionId === undefined || session.id === sessionId)
    .map((session) => {
      const latestCounterpartyRound = session.offers.reduce(
        (latest, offer) =>
          offer.by === 'counterparty' ? Math.max(latest, offer.round) : latest,
        -1,
      );
      const persisted = session as PersistedNegotiationSession;
      const markCents = persisted.markCents ?? persisted.fairPriceCents;
      const band =
        markCents === undefined ? null : negotiatedSaleBand(markCents);
      return {
        id: session.id,
        counterpartyId: session.counterpartyId,
        counterpartyKind: session.counterpartyKind,
        subjectKind: session.subjectKind,
        subjectId: session.subjectId,
        status: session.status,
        openedYearIndex: session.openedYearIndex,
        openedDay: session.openedDay,
        expiresYearIndex: session.expiresYearIndex,
        expiresDay: session.expiresDay,
        maxRounds: session.maxRounds,
        relationshipScore: session.relationshipScore,
        relationshipFactor: persisted.relationshipFactor,
        ...(markCents === undefined || band === null
          ? {}
          : { markCents, acceptedBand: band }),
        offers: session.offers.filter(
          (offer) =>
            offer.by === 'farmer' || offer.round === latestCounterpartyRound,
        ),
        agreedPriceCents: negotiationAgreedPriceCents(session),
      };
    });
}
