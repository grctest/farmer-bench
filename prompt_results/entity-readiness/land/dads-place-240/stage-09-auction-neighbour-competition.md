# Stage 9 - Auction and neighbour competition

**Stage question:** Do the reserve, soil multiplier, commodity cycle, deterministic neighbour bids and settlement agree between `get_land_auctions` and `bid_on_land_auction`, and can a caller forge a winning bid or a below-reserve rent?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial (cash; DP-01) | source-verified arithmetic |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial (DP-04, DP-05) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Published pricing inputs: cycle 0.6..1.4, cap 0.032, soil A+ 1.12 / A 1.07 / B+ 1.01 / B 0.96 / C 0.82 | `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING` (732-743) | source-verified | confirmed |
| Reserve = round(price × cap × soil × cycle), clamped cycle | `#leaseAuctionReserveCentsPerAcre` (791-813) | source-verified | confirmed |
| Neighbour bids are deterministic from standing, distance, a stable per-id appetite and cycle | `#neighbourAuctionBids` (842-891) | source-verified | confirmed |
| Settlement: below reserve → BELOW_RESERVE; below top neighbour → OUTBID; else WON | `#settleLeaseAuction` (909-980) | source-verified | confirmed |
| Dads sale lot: reserve 189,600,000¢ (790,000¢/ac), opening 189,500,000¢, increment 5%, days 120-135 | `src/farmbench/catalog/data/land-auctions/auctions.json:65-74` | committed-artifact | confirmed |
| `get_land_auctions` publishes the gate (`reserveCentsPerAcre` 790,000) and the soil/cycle engine quote (25,529¢) side by side | `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (182-260) | source-verified | **DP-05** |
| `bid_on_land_auction` gates on the catalog reserve for sale lots and the engine reserve for rent lots | `#bid_on_land_auction` (370-388, 412-430) | source-verified | confirmed |
| A caller cannot supply the reserve, neighbour bids or a price; price keys are ignored | `#bid_on_land_auction` (389-393, 672) | source-verified | confirmed |
| A sale win requires full cash for bid + 2% closing and has no financing option | `#bid_on_land_auction` (583-596, 609-621) | source-verified | confirmed |
| At reserve the cash requirement is 193,392,000¢ vs 15,000,000¢ opening liquidity | `#bid_on_land_auction` (584-595); `scenario.ts#STARTING_CASH_CENTS` (83), `#OPERATING_LINE_CENTS` (84) | source-verified arithmetic | **DP-01** |
| `settleLeaseAuction` result fields keep `...CentsPerAcre` names while carrying totals for sale lots | `#settleLeaseAuction` (897-906); `#bid_on_land_auction` (437-443, 465-491, 577-579, 673) | source-verified | **DP-04** |
| Preview divides the top neighbour bid by acres, the bid response does not | `#get_land_auctions` (261-272); `#bid_on_land_auction` (577-579) | source-verified | **DP-04** |
| A won lot cannot be re-won; a held parcel refuses `ALREADY_HELD` | `#bid_on_land_auction` (321-333, 360-366) | source-verified | confirmed |

## Trace

Day 120-135: `bid_on_land_auction{auctionId:'auction_dads_place_sale', bidCents:189_600_000}` → reserve 189,600,000 → cash check (needs 193,392,000) → `settleLeaseAuction` with neighbour bids derived from `state.neighbours` → if won, ledger land/cash, parcel owned at `min(catalog quote, total)`, field F-00x with stone load, lot marked `won`.

## Gaps

- **DP-01:** all-cash 193.4M is out of reach in a 365-day season; the mortgage path (`buy_land`) is not offered on auction wins.
- **DP-04:** per-acre labels carry totals for sale lots (both preview and bid response disagree by 240x).
- **DP-05:** a 25,529¢ rent reserve sits next to a 790,000¢/ac sale gate with no advisory marker.
