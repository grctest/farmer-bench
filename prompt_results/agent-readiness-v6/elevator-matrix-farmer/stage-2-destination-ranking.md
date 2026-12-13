# Stage 2 - Destination ranking

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:801`) |
| Schema | generated closed fallback; `lotId|lot_id`, `cropId|crop`, `bushels|quantityBu`, `dest|destination`, `moisturePct` |
| Registration | exactly one entry in `logisticsToolEntries`; no other tool registers the name |
| Availability | phase `*`, read-only |
| Handler | `logistics.ts:815-935` |
| Ranking engine | `rankHaulDestinations` (`logistics.ts:443-535`) -> `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:619`) |
| Realized price | `destinationRealizedPriceCents` (`elevator.ts:1276-1305`) |
| Mutation | none |
| Observation | `destinations[]` with net revenue, premium/basis per bu, discount, drying, transport, queue, accepted/deferred, remaining capacity |

## What the ranking consumes

- Market quote: `marketPrice(state.market, marketCrop(crop))`
  (`logistics.ts:466-467`) - engine market, not caller.
- Buyer terms: `engineBuyerTermsOverrides` (persisted overrides) merged with
  `deriveBuyerTerms` (standing-derived basis at 2 cents per standing point over
  70, plus catalog `price_premium_pct`) (`logistics.ts:356-390,468-473`).
- Moisture/drying gates from the catalog profile (`logistics.ts:475-487`).
- Competitor occupancy: `competitorQueueBuForDay` (`logistics.ts:290-297`) is
  converted to a distance-weighted occupancy share in each buyer's `queuedBu`
  (`logistics.ts:511-519`).
- Channel eligibility: crop accepted, certification/capacity gate, and
  `remainingReceivingBu >= quantityBu` (`logistics.ts:488-500`).

## Caller-price integrity

`rankHaulDestinations` accepts an `overrides` argument, but no live caller
passes it (grep of the five call sites: `logistics.ts:842,1044,1567`,
`markets-tool-sell-spot.ts:311`, `storage.ts:1969`). Basis/premium entering the
ranking are engine/catalog/standing values only. `get_elevator_matrix` does not
accept caller basis or premium arguments at all.

## Tool truth

There is no public `rank_haul_destinations` tool; ranking is exposed only as
the read-only matrix. The same engine helper is used internally by `haul_load`,
`settle_elevator`, `sell_spot` and storage overflow advice.

## Verified defect

- **E30-R1 (Medium):** the matrix's `remainingCapacityBu` and the ranking's
  channel filter use `remainingReceivingBu` = capacity - farm scheduled
  (`logistics.ts:155-170`), ignoring NPC bookings, while `schedule_delivery`
  rejects when farm + NPC + requested > capacity
  (`logistics.ts:1353-1385`) and `get_market_standing` reports capacity -
  NPC - farm (`src/farmbench/engine/observe-views.ts:1520-1540`). The matrix can
  rank and display a destination that cannot actually be booked.

## Stage verdict

**Partially functional.** Ranking arithmetic, buyer terms and queue pricing are
real and caller-proof, but capacity truth is inconsistent across public
readouts.
