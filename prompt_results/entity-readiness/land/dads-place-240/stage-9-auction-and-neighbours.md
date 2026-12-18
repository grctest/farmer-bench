# Stage 9 — Auction and neighbour competition (`dads_place_240`)

**Claim audited**: `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER` (A+ 1.12 … B+ 1.01 … C 0.82), `AUCTION_CAP_RATE = 0.032`, `COMMODITY_CYCLE_MIN/MAX = 0.6/1.4`, `settleLeaseAuction` and public `bid_on_land_auction` agree on reserve/soil class; no forged winning bid or below-reserve rent.

**Stage verdict**: **Fully functional** (technical), with the economic reachability caveat of F-01.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Pricing constants | `lease-engine.ts#LEASE_AUCTION_PRICING` = `{commodityCycleMin:0.6, max:1.4, auctionCapRate:0.032, soilRentMultiplier:{'A+':1.12,A:1.07,'B+':1.01,B:0.96,C:0.82}}` | source-verified | Pass |
| Reserve formula | `lease-engine.ts#leaseAuctionReserveCentsPerAcre` = `max(1, round(pricePerAcre × capRate × soil × cycle))`, cycle clamped via `#clampCommodityCycleIndex` | source-verified | Pass |
| Neighbour bids / settlement | `#neighbourAuctionBids`, `#settleLeaseAuction` (first-price sealed, neighbour increment) | source-verified | Pass |
| Public bid path | `land-auctions.ts#landAuctionsToolEntries` order 107, `name:'bid_on_land_auction'`, domain leases, phase M/A/E | source-verified | Pass |
| Same reserve as read | `get_land_auctions` publishes `reserveCentsPerAcre` (for sale: `reserve_price_cents / acres` = 189,600,000/240 = 790,000) and `engineReserveCentsPerAcre`; bid gate uses `definition.reserve_price_cents` for sale lots and reports both | source-verified | Pass |
| Below-reserve refused | bid handler returns `AUCTION_BELOW_RESERVE` with `suggestedBidCents: reserveCents`, `engineQuoteCentsPerAcre`, `ignoredArgs` for price aliases | source-verified | Pass |
| Won/held lots refused | `AUCTION_CLOSED` for won/withdrawn, `ALREADY_HELD` for owned parcels | source-verified | Pass |

## Full trace

- **Public tool / schema**: `bid_on_land_auction` accepts `auctionId`/`auction_id` plus bid aliases (`bid`, `bidCents`, `bidCentsPerAcre`); price-like aliases (`priceCents`, `purchasePriceCents`, `salePriceCents`) are collected into `ignoredArgs`.
- **Registration / availability**: order 106 (`get_land_auctions`, `*`) and 107 (`bid_on_land_auction`, M/A/E), both non-placeholder and uniquely registered. The dads lot `auction_dads_place_sale` opens day 120, closes day 135, `kind: sale`, reserve 189,600,000¢.
- **Handler → engine**: `engineReserveCentsPerAcre` → `leaseAuctionReserveCentsPerAcre` with catalog price/soil and `commodityCycleIndex(state.market)`; `settleLeaseAuction` resolves neighbour competition; a win posts a balanced cash/land ledger pair and clones a field (no mortgage in the auction path).
- **Scheduler / Night**: auction window is a per-day read (`auctionWindowCode`, `daysUntilClose`); no separate Night settlement for the bid itself.
- **Persisted state / invariants**: auction lot `status: 'won'`, `lastAuctionYearIndex/Day` persisted; `assertSensingMarketingWaterState` validates auction state bounds.
- **Observation / alerts**: `get_land_auctions` publishes soil class, engine reserve, per-acre reserve, neighbour preview, `windowCode`, `isOpen`, `daysUntilClose`; below-reserve refusal names `suggestedBidCents`.
- **Ledger / NAV**: auction sale requires full cash (193,392,000¢ for dads), posts `land` debit/`cash` credit; `marketValueCents = min(catalog quote, cash paid)` so a discounted bid cannot mint NAV.
- **Evidence class**: source-verified.

## Notes

- Prior finding LAND-C (published rent vs bid gate mismatch) is **resolved**: for the dads sale lot the published `reserveCentsPerAcre × acres` equals the actual 189,600,000¢ gate, and the soil/cycle `engineReserveCentsPerAcre` is published separately as an advisory quote, not hidden.
- A caller cannot forge a winning bid: `settleLeaseAuction` decides from neighbour data; caller bid below reserve is rejected; caller-supplied prices are ignored.
- Neighbour competition is real (`neighbourAuctionBids` from persisted neighbours and standing), but the dads auction opens/closes on days 120–135; an agent that misses the window gets a non-open lot (`windowCode`, `isOpen: false`).
