# Engine-seeded reservation

Design: `lat.md/enterprise-economics.md#Options and negotiation` - the hidden walk-away
and opening quote are seeded from seed/session/day so an agent cannot discover them by
probing.

## Source evidence

- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
  (`negotiation.ts:205-242`) derives the reservation from: run seed, session id,
  profile `reservation_spread_pct`, relationship factor from the profile weight and
  clamped score, a seeded noise draw keyed `${sessionId}:reservation`, subject kind
  direction and the engine fair price. It throws on a non-positive fair price.
- `createNegotiationSession` (`negotiation.ts:372-432`) persists the reservation at
  line 424 together with `fairPriceCents` and `runSeed` (lines 416-417) so later rounds
  cannot be re-anchored by a caller.
- `open_negotiation` (`src/farmbench/tools/registry/advanced-systems.ts:390-515`)
  derives the fair price from the market mark, the inventory lot's product or the
  catalog subject mark (lines 410-437). Caller `fairPriceCents`, `relationshipScore`,
  `bidSpreadFraction` and `reserve` are listed in `ignoredArgs` (lines 464-478).
- `make_negotiation_offer` (`advanced-systems.ts:529-601`) reads the fair price from
  the persisted session (`negotiation.ts:489-507`); a caller `fairPriceCents` is echoed
  as ignored.

## Runtime probe (seed 1)

`open_negotiation` was called with `fairPriceCents: 1`, `reserve: 0`,
`relationshipScore: 100`, `counterpartyId: elevator`. It returned `fairPriceCents: 460`
(the corn market mark), `relationshipScore: 50` and
`ignoredArgs: ["counterpartyId","fairPriceCents","relationshipScore","reserve"]`.

## Result

PASS. No caller value reaches the reservation or the opening quote.
