# Stage 9 — Auction and neighbour competition

**Verdict: Partially functional (source-derived; runtime not re-probed).**
The auction engine is live and agreement-safe: `get_land_auctions` and `bid_on_land_auction` both call `leaseAuctionReserveCentsPerAcre` / `neighbourAuctionBids` / `settleLeaseAuction` on the same catalog row, a bid below the reserve or below the top neighbour is refused with an actionable `suggestedBidCents`, and a caller cannot forge a price (price arguments are echoed as ignored). For `dads_place_240` the only catalog auction is a sale whose reserve equals full list price and whose deterministic neighbour bids exceed it, so the auction is economically dominated by `buy_land` and there is no rent auction (DP-04); the read also publishes a misleading rent-engine reserve (DP-09).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `LEASE_AUCTION_PRICING`: `auctionCapRate 0.032`, `soilRentMultiplier {A+1.12,A1.07,B+1.01,B0.96,C0.82}`, cycle 0.6–1.4 | `engine/lease-engine.ts:751-768` | source-verified |
| `leaseAuctionReserveCentsPerAcre` clamps cycle and cap rate; B+ 790,000 → 25,533¢/ac at cycle 1 | `lease-engine.ts:810-840` | source-verified |
| `neighbourAuctionBids` is seed-independent (stable hash of neighbour id, standing, distance, cycle, increment) | `lease-engine.ts:861-920` | source-verified |
| `settleLeaseAuction` rejects BELOW_RESERVE and OUTBID, whole-cent safe | `lease-engine.ts:928-1025` | source-verified |
| `bid_on_land_auction` uses the same reserve/settle path as the read; rejects non-open/held/closed; maps `bidCentsPerAcre` × acres | `tools/registry/land-auctions.ts:329-800` | source-verified |
| Caller price args (`priceCents`, `purchasePriceCents`, `salePriceCents`) ignored and echoed | `land-auctions.ts:424-430` | source-verified |
| `auction_dads_place_sale`: kind sale, reserve 189,600,000 (= list), opens 120 closes 135, neighbour increment 5% | `catalog/data/land-auctions/auctions.json:66` | source-verified |
| No rent/renewal auction exists for `dads_place_240`; `create_lease` is the only lease path | `auctions.json`; `leases.ts#create_lease` | source-verified (DP-04) |
| Neighbour bid for sale lot ≈ reserve × 0.88..1.08 × 0.97..1.04 × 0.90..1.08 × 1.05 → often > reserve | source arithmetic | source-verified |
| `get_land_auctions` publishes rent-engine reserve for the sale lot | `land-auctions.ts:242-250` | source-verified (DP-09) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_land_auctions` (leases, `*`, 106), `bid_on_land_auction` (leases, M/A/E, 107) |
| Handler | `land-auctions.ts#get_land_auctions`, `#bid_on_land_auction` |
| Engine mutation | `settleLeaseAuction` → win writes `state.landAuctions.lots` (`status: 'won'`), `state.land.parcels[]`, `state.fields[]`, `state.ledger`; rent win also writes `state.leases.agreements[]` + first installment |
| Night/scheduler caller | `renewLeasesOnNoticeDay` for a won rent lease; no Night for the sale lot |
| Persisted state | `state.landAuctions.lots` (id, parcelId, kind, currentBidCents, currentBidder, status), `land.parcels` (owned/leased), `fields` |
| Observation | `get_land_auctions` lots (reserve, engine quote, top neighbour, `windowCode`, `daysUntilClose`); `observation` land-auction slice |
| Ledger/NAV | sale win: land debit / cash credit (price + 2% closing); market value capped at catalog list; rent win: first installment posted once |
| Invariants | unique lot ids; held check prevents second acquisition |

## Findings

- **DP-04 (Medium)** — `dads_place_240`'s sale auction has reserve = list and neighbour bids above it, so winning costs at least list + closing vs `buy_land` at list; no rent auction exists for the parcel.
- **DP-09 (Low)** — the read publishes a rent cap-rate `engineReserveCentsPerAcre` on the sale lot that the bid gate does not use.
- **DP-02 (Medium)** — the sale-win path does not record the persisted acquisition basis.

