# Stage 3 - Concessions

Does `counterQuoteForRound` produce a geometric concession schedule a round
actually uses?

## What works

- `counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:256-276`)
  interpolates from the opening quote toward the reservation with
  `progress = 1 - (1 - per_round)^(round-1)`, a true geometric schedule.
- It is used by a live round: `submitNegotiationOffer` calls it for the
  counterparty's next-round counter (`negotiation.ts:446-455`) when the offer is
  not accepted and rounds remain.
- The schedule is deterministic from seed/session/day/profile and is returned
  as `counterOfferCents` (`negotiation.ts:478-482`), then surfaced in the public
  session offers (`advanced-systems-negotiation.ts:37-48`).
- Each conceded round raises the relationship score by 2, bounded at 100
  (`negotiation.ts:463-477`).

## What is broken or missing

- **The concession target drifts from the acceptance threshold.**
  `submitNegotiationOffer` accepts against the persisted
  `session.reservationPriceCents` (`negotiation.ts:401-425`), but
  `counterQuoteForRound` recomputes `seededReservationPriceCents` from the
  current `relationshipScore` (`negotiation.ts:266-267`, `446-455`). After the
  first round the score is +2, so the counter converges to a slightly different
  number than the one that decides acceptance. The agent's only observable
  signal no longer points at the real threshold.
- **No monotonicity requirement on farmer offers.** A repeated or worse offer
  is accepted into the round history and consumes a round.
- **The opening quote is recomputed every round** through
  `openingCounterQuoteCents`, so any later change in relationship score also
  moves the anchor (not just the target).

## How to fix

1. Carry the session's persisted reservation into `counterQuoteForRound`
   (pass it explicitly) instead of recomputing from the score.
2. Store the opening quote on the session so the interpolation anchor is fixed.
3. Reject a farmer offer that does not improve on the previous farmer offer
   (for the farmer's direction) with a readable code.
