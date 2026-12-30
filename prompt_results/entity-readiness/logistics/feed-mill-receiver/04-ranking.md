# Stage 4 — Ranking

## Scope

`rankHaulDestinations` prefers an open receiver by distance and net revenue, so a second truck is
not stranded.

## Verdict

**Not functional for the `feed_mill` destination (source-verified).**

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:482-577`) builds its buyer
  list by filtering `context.catalog.markets.channels` (`lines 521-529`). The markets catalog has
  nine channels and **none** is `feed_mill` (`src/farmbench/catalog/data/markets/markets.json`:
  `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `florist_direct`, `flower_cull`,
  `oil_crush`, `food_hub`, `cover_mix_service`). Therefore `feed_mill` can never appear in
  `rankHaulDestinations`.
- `get_elevator_matrix` rejects an explicit `dest: 'feed_mill'` with `VALIDATION_ERROR` because the
  requested buyer is not found in the ranked offers (`lines 912-928`). The `destinations[]` array
  and the `dest`/`rankedBuyerId` fields therefore never name `feed_mill`.
- `haul_load dest=feed_mill` and `schedule_delivery dest=feed_mill` still accept the key when named
  explicitly: `haul_load` sets `rankingBypassed = requestedDest.length > 0 && requestedDest !== 'best'`
  (`line 1106`) and uses that destination. So a second truck *can* be routed to feed-mill by name,
  but only by an agent that already knows the unpublished buyer id; the matrix will not propose it
  and there is no net-revenue comparison or buyer premium/basis (FM-01).
- `feed_mill` does have its own station data: `HAUL_DISTANCE_KM.feed_mill = 24`
  (`logistics.ts:205-213`), the 6000 bu/day band, and it is included in
  `receivingDestinations`; only the channel/ranking join is missing.
- Source-derived economics: a 6,000 bu feed-mill load at 24 km needs 7 truckloads
  (`truckLoadsForBushels(6000)`, 25 short tons ≈ 892.86 bu), costing 24 × 185 × 7 = 31,080c
  freight versus 18 × 185 × 7 = 23,310c to the 18 km elevator — 7,770c more per 6,000 bu, with no
  channel premium to offset it. This is arithmetic, not a runtime economic result.

## Evidence matrix

| Item | Evidence |
|---|---|
| Public tool | `get_elevator_matrix`, `haul_load`, `schedule_delivery` |
| Handler | `rankHaulDestinations` (`logistics.ts:482`), called from `get_elevator_matrix` (`line 906`), `haul_load` (`line 1108`), `settle_elevator` (`line 1671`), `storage.ts:2163`, `markets-tool-sell-spot.ts:306` |
| Mutation | none (read/ranking), except `haul_load` booking consumption and freight posting after ranking |
| Night caller | none (ranking is purely read-side) |
| Observation | `get_elevator_matrix` `destinations[]` (no `feed_mill`), `receivingDestinations[]` (has `feed_mill`) |
| Ledger effect | none from ranking; `haul_load` posts `marketing` debit / `cash` credit for freight |
| Exact source symbol | `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:482`) |
| Evidence class | `source-verified`; markets catalog is `committed-artifact` |

## End-to-end trace

1. `get_elevator_matrix` resolves a crop/quantity and calls
   `rankHaulDestinations(state, context, cropId, quantityBu, moisturePct)` (`line 906`).
2. `rankHaulDestinations` loops `catalog.markets.channels`, filtering by crop match,
   `premiumChannelEligible` (direct-channel certification/capacity), and
   `remainingReceivingBu(channel.id) >= quantityBu` (`lines 521-529`).
3. For each surviving channel it derives distance from `haulDistanceKm` and builds
   `ElevatorBuyerTerms`; it returns `elevatorBuyerAlternatives(...)` sorted by net revenue
   (`lines 530-577`). `feed_mill` never enters this loop.
4. `get_elevator_matrix` looks up the requested destination in the ranked list; `feed_mill` is
   absent, so `dest=feed_mill` returns `VALIDATION_ERROR` with the available buyer list
   (`lines 912-928`).
5. `haul_load` with no explicit `dest` picks `ranked[0].buyerId`, never `feed_mill`; with explicit
   `dest='feed_mill'` it bypasses ranking (`rankingBypassed: true`) and proceeds using the named key
   (`lines 1104-1141`).
6. `settle_elevator` later calls `rankHaulDestinations` for the hauled lot; finding no `feed_mill`
   offer, it prices at the raw market quote with zero premium and zero basis
   (`destinationRealizedPriceCents`, `src/farmbench/engine/elevator.ts:1232-1265`).

## Assessment

- **Fully functional gate fails** because `get_elevator_matrix` does not disclose/rank the
  feed-mill destination and the ranking cannot prefer it.
- **Recoverability loophole:** naming `feed_mill` explicitly still works for booking/haul, so an
  agent can force the destination if it learns the id from `receivingDestinations`.
- **Required fix:** add a `feed_mill` channel row (or rank from the receiving catalog join) — see
  FM-01 in [findings-and-fixes.md](findings-and-fixes.md).
