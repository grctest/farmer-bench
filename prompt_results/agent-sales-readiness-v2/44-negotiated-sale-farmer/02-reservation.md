# Stage 2 - Reservation

Question: is `seededReservationPriceCents` derived from seed and state, never from caller input?

## What works

- **source-verified** `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:206-242`)
  computes `fairPrice x (1 + effectiveSpread + noise)`:
  - relationship factor from the catalog profile weight and the persisted 0..100 score
    (`negotiationRelationshipFactor`, `:187-203`, clamped to the published 0.5..1.5 band);
  - `spread = reservation_spread_pct/100 x relationshipFactor`;
  - noise from `uniform(seed, 'negotiation', openedDay, '<sessionId>:reservation', 0)`, scaled by
    `0.4 x spread`;
  - sign flipped for `farmer_buys` (reservation below fair), floored at 1 cent.
- **source-verified** The only production callers are inside the negotiation domain:
  `createNegotiationSession` (`:397-405`), `counterQuoteForRound` (`:341`),
  `submitNegotiationOffer`'s legacy fallback (`:497-507`) and `reopenNegotiationSession`
  (`:642-650`). They are reached by `open_negotiation` (`advanced-systems.ts:378-518`),
  `make_negotiation_offer` (`:520-604`) and `reopen_negotiation` (`leases.ts:679-766`).
- **source-verified** `open_negotiation` derives the fair price from engine state only: current
  market price for the subject crop, else the persisted lot book value, else the catalog base price
  or lease/wage band (`advanced-systems.ts:410-437`, `catalogSubjectMarkCents` `:132-176`). Caller
  `fairPriceCents`, `relationshipScore`, `bidSpreadFraction` and `reserve` are ignored and echoed
  (`:464-478`); the tool description states the reservation stays hidden.
- **probe** Seed `'1'`, buyer profile, fair 500c, relationship 70, day 1: the persisted
  reservation is `558` cents; recomputing the pure function gives the same `558`. The value is
  persisted on the session (`NegotiationSessionState.reservationPriceCents`,
  `state/advanced-systems-state.ts:82-83`) and never returned by the redaction.
- **probe** Same seed/session/fair/relationship on day 2 gives `539` (seed `'2'`: 555 on day 1,
  550 on day 2). The reservation is a function of `openedDay`, so it is reproducible but changes
  when the session is reopened on a new day.

## What is broken or missing for an agent

- **source-verified** `reopenNegotiationSession` deliberately re-seeds from the reopen day
  (`negotiation.ts:639-650`): the reservation after a reopen is a different hidden threshold, so
  observations from the previous attempt do not carry over. This is documented only in a source
  comment; neither the `reopen_negotiation` tool description (`leases.ts:682-688`) nor
  `lat.md/enterprise-economics.md` mentions it.
- **source-verified** The reservation is also persisted in `FarmState`, so it travels in
  snapshots and archives. That is fine for the agent surface (no tool exposes raw state), but it
  means replay/audit readers can recover it; this is a design choice, not an agent leak.

## Fixes

1. Document the reopen re-seed in the `reopen_negotiation` description and in
   `lat.md/enterprise-economics.md#Options and negotiation`.
2. If the intent is a stable walk-away per buyer, key the noise to the original open day instead
   of the reopen day (the code comment says re-seeding is deliberate anti-bisection; then say so
   in the docs).
3. No caller-controlled path into the reservation was found - no fix needed there.
