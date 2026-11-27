# Stage 3 — Reserve derivation

The soil/cycle reserve helper is live and authoritative for rent and renewal lots — a real improvement over v1. For sale lots, however, the computed figure is only echoed as `engineQuoteCentsPerAcre` while clearing uses the catalog's flat price, so half of the persona's valuation edge remains advisory.

## What works

- `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:587-609`) computes `purchasePricePerAcre × 3.2% cap rate × soil multiplier × commodity-cycle index`, with soil multipliers A+ 1.12 through C 0.82 (`:539-545`) and a bounded cycle index (`:552-576,579-584`). [[lat.md/land-water#Leases]]
- Its production caller `engineReserveCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:92-114`) feeds the rent/renewal reserve gate (`:283-292`) and `get_land_auctions`' published `engineReserveCentsPerAcre` (`:172-187`).
- The rent lot's parcel (`hill_quarter_160`, soil C) yields a materially lower reserve than the catalog's 28,000c/ac, so soil class demonstrably changes rent clearing.

## What is broken or missing for an AI agent

- **F-01:** sale lots use `definition.reserve_price_cents ?? opening_bid_cents` (`:290-292`) — 6,300,000c from `auctions.json` — and the engine figure is only reported (`:293-299`). A soil/cycle-derived sale reserve never reaches clearing.
- **F-03:** observation shows the catalog reserve (28,000c/ac) rather than the engine reserve that actually gates rent bids.
- The helper's `capRate` is a module constant (`AUCTION_CAP_RATE = 0.032`, `lease-engine.ts:537`); no catalog or observation surface publishes it, so an agent cannot independently verify the formula.

## How to fix

1. Use the helper for sale lots or document sale lots as fixed-price and rename the reported field.
2. Publish the cap rate and soil multipliers through `get_enterprise_status`/a read tool or the catalog.
3. Add a dispatcher-level test tying a soil-class change to a different winning reserve.

## Evidence

`src/farmbench/engine/lease-engine.ts:535-545,552-584,587-609`; `src/farmbench/tools/registry/land-auctions.ts:92-114,172-192,283-299`; `src/farmbench/catalog/data/land-auctions/auctions.json`. [[lat.md/catalog-domains#Products, markets, and finance]] Probe unavailable (EIO), see F-09.
