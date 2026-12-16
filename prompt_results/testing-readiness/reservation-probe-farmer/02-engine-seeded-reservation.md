# Path 2 - Engine-seeded reservation price

Claim under test: `seededReservationPriceCents` must derive from state, not from
the caller (`lat.md/enterprise-economics.md#Options and negotiation`).

## Source evidence (source-verified)

`src/farmbench/engine/negotiation.ts#seededReservationPriceCents`:

- Requires a finite positive `fairPriceCents` (`RangeError` otherwise).
- `relationshipFactor` comes from `negotiationRelationshipFactor(profile,
  clamped score)`, bounded to `[0.5, 1.5]` by `RELATIONSHIP_FACTOR_MIN/MAX`.
- `spread = profile.reservation_spread_pct / 100 * relationshipFactor`.
- `noise = (uniform(seed, 'negotiation', openedDay, sessionId + ':reservation',
  0) - 0.5) * spread * 0.4` - one seeded draw, never a caller value.
- Direction: `farmer_buys` flips the spread sign; the result is floored at 1.

`createNegotiationSession` (`negotiation.ts`, around `:292`) persists
`reservationPriceCents`, `fairPriceCents`, `runSeed`, relationship fields and the
offers. `submitNegotiationOffer` (`negotiation.ts:470`) re-derives the
reservation only when the session lacks the persisted value, using the
persisted run seed and fair price - the input's own `fairPriceCents` is used
only as a fallback base for legacy sessions.

The `open_negotiation` tool description (`src/farmbench/tools/registry/advanced-systems.ts:371`)
states that a caller `fairPriceCents` is ignored and echoed in `ignoredArgs`,
and that the fair-price base is derived from the market mark, persisted lot
value or catalog base price.

## Observed state changes

On open: one session appended to `state.negotiation.sessions` with the seeded
reservation. On offer: offers appended and status updated.

## Rejection codes

`UNKNOWN_PROFILE`, `UNKNOWN_SESSION`, `VALIDATION_ERROR` (no engine mark),
`INVALID`/`REFUSED`/`EXPIRED` from the round.

## Score effect

The accepted price becomes cash at `settle_negotiated_sale`, within the band.

## Verdict

PASS (source-verified). The caller cannot choose the reservation or the base
price.
