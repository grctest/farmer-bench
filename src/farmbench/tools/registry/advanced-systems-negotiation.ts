/** Redaction of hidden negotiation reservation prices before tool responses. */

import { negotiationAgreedPriceCents } from '../../engine/negotiation.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[tool-domains#Negotiation session redaction#Public negotiation sessions]]
/** Redacts hidden reservation prices before any session reaches the agent. */
export function publicNegotiationSessions(
  state: FarmState,
  sessionId?: string,
) {
  return (state.negotiation?.sessions ?? [])
    .filter((session) => sessionId === undefined || session.id === sessionId)
    .map((session) => {
      const latestCounterpartyRound = session.offers.reduce(
        (latest, offer) =>
          offer.by === 'counterparty' ? Math.max(latest, offer.round) : latest,
        -1,
      );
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
        relationshipFactor: (
          session as { readonly relationshipFactor?: number }
        ).relationshipFactor,
        offers: session.offers.filter(
          (offer) =>
            offer.by === 'farmer' || offer.round === latestCounterpartyRound,
        ),
        agreedPriceCents: negotiationAgreedPriceCents(session),
      };
    });
}
