# Stage 3 — Concessions

Question: does `counterQuoteForRound` produce a geometric concession schedule a round actually uses?

## What works

- **source-verified** `counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:281-301`) returns the opening counter for round <= 1 and otherwise `opening + (reservation - opening) × progress`, where `progress = 1 - (1 - min(0.95, per_round_concession_pct/100))^(round-1)`. That is a geometric approach to the reservation.
- **source-verified** The opening counter comes from `openingCounterQuoteCents` (relationship and profile based).
- **source-verified** `submitNegotiationOffer` computes the reservation and the counter for the round and returns `counterOfferCents` (`negotiation.ts:391-520`), which the tool exposes as `counterOfferCents` (`advanced-systems.ts:590-600`).
- **source-verified** The concession rate is capped below 1 (0.95), so the counter never fully reaches the reservation in one step.

## What is broken

- **source-verified** The progress formula can overshoot for a `farmer_buys` session because the effective spread is negative (reservation below fair), while the opening counter direction is set separately; the interpolation is still monotone toward the reservation, so no overshoot of the reservation occurs, but the counter can cross the fair price.
- **source-verified** The schedule is not persisted per round; it is recomputed from the session, so a profile change mid-session would shift past counters.

No caller control found: the concession pct is catalog data.
