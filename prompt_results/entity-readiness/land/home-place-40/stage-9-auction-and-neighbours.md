# Stage 9 — Auction and neighbour competition

**Verdict: Partially functional (source-derived; runtime not re-probed).**
The reserve, soil multiplier, cycle index, deterministic neighbour bids and sealed-bid settlement agree between read and bid for `auction_home_place_rent` (28,000¢/ac is inside the 24,500–33,000 band). However, after the starting lease is terminated the parcel remains in `state.land.parcels`, so the public bid path rejects `ALREADY_HELD` and the day-250 rent lot cannot be won for `home_place_40`.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `LEASE_AUCTION_PRICING` includes soil multipliers (A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82), cap rate 0.032, cycle 0.6–1.4 | `src/farmbench/engine/lease-engine.ts:751-762` | source-verified |
| `leaseAuctionReserveCentsPerAcre` uses price × cap × soil × cycle | `lease-engine.ts:810-833` | source-verified |
| `commodityCycleIndex` bounded 0.6–1.4 | `lease-engine.ts:775-806` | source-verified |
| `neighbourAuctionBids` stable hash, standing/distance/cycle, sorted | `lease-engine.ts:861-909` | source-verified |
| `settleLeaseAuction` refuses below reserve and below top neighbour; winning bid is agent bid | `lease-engine.ts:928-1007` | source-verified |
| Public read publishes reserve, soil class, features, neighbour bid | `registry/land-auctions.ts:148-317` | source-verified |
| Public bid validates positive whole cents and band for rent, refuses below reserve | `land-auctions.ts:420-486` | source-verified |
| Bid and read share the same `rentAuctionReserveCentsPerAcre` clamp | `land-auctions.ts:82-100, 220-232, 391-409` | source-verified |
| `auction_home_place_rent`: opening 26,000, reserve/rent 28,000, days 250–265 | `catalog/data/land-auctions/auctions.json` | source-verified |
| Home-place rent lot is win-able after letting the lease go | `bid_on_land_auction` returns `ALREADY_HELD` while `state.land.parcels` retains the parcel (`land-auctions.ts:373-380`) | source-verified |
| No caller-forged economics | `priceCents`/`purchasePriceCents`/`salePriceCents` echoed in ignoredArgs; rent outside band rejected | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public read | `get_land_auctions` (leases, `*`, order 106) |
| Public write | `bid_on_land_auction` (leases, M/A/E, order 107; required alternatives `auctionId|auction_id`, `bidCents|bidCentsPerAcre|bid`) |
| Handler → engine | `land-auctions.ts:329-800` → `settleLeaseAuction` → `createLeaseAgreement` or cash purchase ledger posting |
| Persisted state | `state.landAuctions.lots` (won), `state.land.parcels`, `state.leases.agreements`, `state.fields`, `state.ledger` |
| Invariants | lease ids/unique parcel leases (`invariants.ts:1475-1493`); auction lots bounded (`invariants-sensing-marketing-water.ts`) |
| Observation | `get_land_auctions` window/status/reserve/top neighbour; observation `auctions.land` (`observe-views.ts:2119-2300`) with `winAtCentsPerAcre` and enabling tool |
| Ledger/NAV | rent win books first installment (cash + accounts_payable) once-keyed and adds a lease liability; sale win debits `land` and credits cash at bid + closing, capped NAV market value |

## Findings

- **HP-03 (High, same root): a terminated lease leaves the parcel held and blocks the auction.** `bid_on_land_auction` rejects any `state.land.parcels` row. See stage 3 for the fix. Regression: terminate lease, day 250, bid at reserve; pre-fix returns `ALREADY_HELD` (not `AUCTION_BELOW_RESERVE`), post-fix creates a lease/field and books the first installment.
- **HP-10 (Low): the published `rentCentsPerAcre` is the raw catalog value, while the gate is the band-clamped `reserveCentsPerAcre`.** For `home_place_40` both are 28,000 (inside the band), so no current mismatch; an out-of-band catalog row would publish a rent the bid gate rejects. Fix: publish the clamped rent with a `gateReserveSource` label or validate catalog rents against the band at load. Regression: an out-of-band catalog rent must be rejected at load or published equal to the gate.
