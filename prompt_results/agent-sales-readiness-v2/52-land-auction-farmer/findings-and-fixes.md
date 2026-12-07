# Findings and fixes - land auction

No Critical or High findings.

## LA-1 - Neighbour bids are seed-independent
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` (`lease-engine.ts:807-869`); no seed parameter.
- **Why it matters:** the persona expects deterministic-but-seeded bids under `--seed 1`. Bids are deterministic from neighbour id/standing/distance, so different seeds give identical competition. This is defensible (stable competitors) but means the seed cannot be used to explore auction outcomes.
- **Exact fix:** document that neighbour bids are state-derived, not seed-derived; if seed variance is wanted, add the run seed to `stableUnitInterval` input.
- **Regression scenarios:** positive - same state gives the same bids. Negative - changing only the seed does not change bids today.

## LA-2 - Soil/commodity reserve only gates rent/renewal lots
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:300-316`; `lease-engine.ts:769-791`.
- **Why it matters:** for a land *sale* the reserve is `definition.reserve_price_cents ?? opening_bid`, while `engineReserveCentsPerAcre` is only reported. The persona's "derive a reserve from soil and commodity cycle" does not apply to sale lots, so an agent may misjudge the clearing threshold.
- **Exact fix:** either use the engine reserve for sale lots too, or label the field clearly as advisory for sales and expose the actual catalog reserve as the gate.
- **Regression scenarios:** positive - the reserve used for the reserve check is the one published as authoritative. Negative - a sale lot's `engineReserveCentsPerAcre` differing from `reserveCents` must not be presented as the gate.

## LA-3 - `bidCents` unit differs between rent and sale
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `land-auctions.ts:322-337` (parsing), `:453` (rent `annualRentCentsPerAcre: bidCents`), `:509` (sale `priceCents = bidCents`).
- **Why it matters:** the same argument is per-acre for a rent lot and total cents for a sale lot. An agent that reuses a per-acre figure on a sale lot overpays by `acres`, or underbids. The response reports `annualRentCentsPerAcre` for rent and `priceCents` for sale, but the input is ambiguous.
- **Exact fix:** split into `bidCentsPerAcre` (rent) and `bidTotalCents` (sale), or add an explicit `bidUnit` field validated against `definition.kind`.
- **Regression scenarios:** positive - a per-acre bid on a rent lot yields `annualRentCents = bid * acres`. Negative - passing a per-acre figure to a sale lot is rejected or clearly re-interpreted, not silently treated as a total.

## LA-4 - Failed bid still writes the last-auction audit stamp
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `land-auctions.ts:338-362,397-420`.
- **Why it matters:** the prompt expects "does not mutate state". The stamp is harmless but contradicts a strict no-mutation claim and could affect any logic that reads `lastAuctionDay`.
- **Exact fix:** either document the audit stamp as intentional or write it only on success.
- **Regression scenarios:** positive - a failed bid leaves `lastAuctionDay` unchanged. Negative - a successful bid stamps it.

## LA-5 - Neighbour bids are not disclosed before bidding
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `observe-views.ts:1016-1035` (no neighbour bid field); bids computed only in `bid_on_land_auction` (`land-auctions.ts:363-375`).
- **Why it matters:** the persona is told to "inspect deterministic neighbour bids" before bidding, but they are only visible in the result payload, after the bid. Because bids are deterministic, an agent could dry-run, but no preview is surfaced.
- **Exact fix:** include the deterministic neighbour bid list (or top bid) in the `auctions.land` observation slice.
- **Regression scenarios:** positive - the observation shows the same top neighbour bid that clearing uses. Negative - with no neighbours the list is empty and the agent still wins at reserve.
