# Stage 2 — Reservation

Question: is `seededReservationPriceCents` derived from seed and state, never from caller input?

## What works

- **source-verified** `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:206-241`) computes `fairPrice × (1 + effectiveSpread + noise)` with:
  - `relationshipFactor` from the profile and a 0..100 relationship score,
  - `spread = profile.reservation_spread_pct/100 × relationshipFactor`,
  - `noise` from a seeded `uniform` on the `negotiation` stream keyed by opened day and `sessionId:reservation`, scaled by 0.4 × spread,
  - sign flipped for `farmer_buys`, floored at 1 cent.
- **source-verified** It is called inside `createNegotiationSession`, `counterQuoteForRound` and `reopenNegotiationSession` (`negotiation.ts:330`, `:428`, `:563`), and the result is persisted on the session, never returned to the agent.
- **source-verified** The fair price base is engine-derived at session open (market mark, persisted lot value or catalog base), and a caller `fairPriceCents` is ignored and reported (`advanced-systems.ts:366-425`).

## What is missing for an agent

- **source-verified** Nothing in the tool lets the agent learn the reservation after the fact either (by design), so the only feedback is counteroffer movement.
- **source-verified** The noise makes the reservation depend on `openedDay`, so reopening a session on another day shifts it; the agent is not told that.

Fix: document the reopen-shifts-reservation behavior in the tool description.
