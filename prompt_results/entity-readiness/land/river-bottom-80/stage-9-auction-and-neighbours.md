# Stage 9 — Auction and neighbour competition

## Scope

Verify `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER` (A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82), `AUCTION_CAP_RATE = 0.032`, `COMMODITY_CYCLE_MIN = 0.6` / `MAX = 1.4`, `settleLeaseAuction` and `bid_on_land_auction` agree on the same reserve/soil class, and a caller cannot forge a winning bid or a below-reserve rent.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Pricing constants | `LEASE_AUCTION_PRICING` = {0.6, 1.4, 0.032, soil multipliers A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82}; module-private aliases | `engine/lease-engine.ts` lines 751–768 | source-verified |
| Reserve | `leaseAuctionReserveCentsPerAcre` = round(price × capRate × soil × cycle), cycle clamped 0.6..1.4 | `lease-engine.ts` line 810 | source-verified |
| Auction lot exists | `auction_river_bottom_rent`: parcel `river_bottom_80`, kind `rent`, opens 250, closes 265, increment 3 | `catalog/data/land-auctions/auctions.json` | source-verified |
| Reserve agreement | `get_land_auctions` uses `rentAuctionReserveCentsPerAcre` (engine quote) for rent lots; `bid_on_land_auction` uses the same helper | `tools/registry/land-auctions.ts` lines 100–145, 194–230, 385–400 | source-verified |
| Bid gate | `bid_on_land_auction` rejects below-reserve with `AUCTION_BELOW_RESERVE` and `BID_BELOW_ENGINE_RESERVE`; rent bid must be within `LEASE_RENT_PER_ACRE_BAND_CENTS`; ignores caller `priceCents`/`salePriceCents` | `land-auctions.ts` lines 419–470 | source-verified |
| Neighbour bids | `neighbourAuctionBids` are deterministic (stable hash of neighbour id/standing/distance/cycle) | `lease-engine.ts` line 861 | source-verified |
| Clearing | `settleLeaseAuction` returns win/loss and clearing bid; winning rent adds lease + parcel + field + first installment once | `lease-engine.ts#settleLeaseAuction` (928); `land-auctions.ts` lines 475–640 | source-verified |
| Caller cannot forge | `priceCents`/`purchasePriceCents`/`salePriceCents` ignored; bid must be whole safe integer; rent clamped to band; clearing amount from engine | `land-auctions.ts` | source-verified |
| Relative arithmetic | For `river_bottom_80` at cycle 1: reserve = round(520000 × 0.032 × 1.07) = 17,805¢/ac; annual rent 1,424,400¢ | source-verified arithmetic | source-verified (arithmetic only) |
| Neighbour stability | Bids seed-independent because hash uses only stable fields | `lease-engine.ts` lines 840–880 | source-verified |

## Trace

- **Public tools**: `get_land_auctions` (phase `*`), `bid_on_land_auction` (phase `M/A/E`).
- **Availability**: phase window also enforced per auction (`AUCTION_NOT_OPEN` / `AUCTION_CLOSED`).
- **Handler → state**: winning rent creates lease, parcel (`tenure:'leased'`), field and ledger first-installment posting; winning sale buys the parcel (cash), checks funds.
- **Scheduler**: no Night caller required for the auction itself; `settleLeaseAuction` is invoked synchronously by the bid handler.
- **Persisted state**: `landAuctions.lots` with `status:'won'`; lease/parcel/field; once-key ledger marker.
- **Invariants**: state invariants forbid duplicate lease ids and second active leases on a parcel (`leaseIdentityConflict`).
- **Observation**: `get_land_auctions` publishes soil class, features, engine quote, top neighbour, window state and days until open/close.
- **Ledger/NAV**: bid winning rent posts first installment once; sale posts cash/land. A bid below reserve never mutates state.
- **Known nuance**: rent auction reserve uses the engine soil/cycle quote (not the catalog `rent_cents_per_acre` of 28,000) whenever the parcel has a purchase price; the read and the bid agree with each other (`reserveCentsPerAcre`), but the lot row still publishes the catalog `reservePriceCents` (28,000) beside it — see L-07.

## Status

**Functional in source.** Reserve, soil multiplier, cycle clamp, neighbour bids and anti-forgery gates are consistent. Runtime not re-probed.
