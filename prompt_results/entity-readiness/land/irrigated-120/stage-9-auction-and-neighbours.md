# Stage 9 — Auction and neighbour competition

## Scope

Verify `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER` (A+ 1.12,
A 1.07, B+ 1.01, B 0.96, C 0.82), `AUCTION_CAP_RATE = 0.032`, `COMMODITY_CYCLE_MIN = 0.6` /
`MAX = 1.4`, `settleLeaseAuction` and the public `bid_on_land_auction` path agree on the same
reserve and soil class, and that a caller cannot forge a winning bid or a below-reserve rent.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_land_auctions` (order 106, phase `*`) and `bid_on_land_auction` (order 107, phase `M/A/E`) in `tools/registry/land-auctions.ts`; both admitted | source-verified |
| Pricing constants | pass | `lease-engine.ts#LEASE_AUCTION_PRICING` (751): `commodityCycleMin 0.6`, `commodityCycleMax 1.4`, `auctionCapRate 0.032`, `soilRentMultiplier` A+ 1.12 / A 1.07 / B+ 1.01 / B 0.96 / C 0.82; agronomic helpers `commodityCycleIndex` (775) clamps mean price/base to 0.6..1.4 | source-verified |
| Reserve formula | pass | `leaseAuctionReserveCentsPerAcre` (810) = round(purchase × capRate × soilFactor × cycle), min 1. For `irrigated_120`: 680,000 × 0.032 × 1.12 = **24,371¢/acre** at cycle 1 | source-verified + arithmetic |
| Read/bid agreement | pass | `engineReserveCentsPerAcre` (`land-auctions.ts` 120) is used by both read and bid; `rentAuctionReserveCentsPerAcre` (103) clamps to `LEASE_RENT_PER_ACRE_BAND_CENTS`; because `irrigated_120` has a purchase price, both use the engine soil/cycle reserve | source-verified |
| Neighbour bids | pass | `neighbourAuctionBids` (861): filters `kind === 'farm'`, uses standing factor (0.88 + standing/100×0.2), distance factor (≤5km 1.04, ≤15km 1.0, else 0.97), stable appetite hash, cycle factor (0.95+cycle×0.1), increment factor; deterministic and seed-independent | source-verified |
| Default neighbours for `irrigated_120` | pass | catalog community has two `farm` neighbours (`neighbour-hansen` 0.8 km, `neighbour-orchard` 1.2 km, standing 50); with reserve 24,371 the top neighbour is `neighbour-hansen` at **26,423¢/acre** (source arithmetic; hash path `stableUnitInterval` 0.464) | source-verified + arithmetic |
| Sealed bid cannot be forged | pass | `bid_on_land_auction` rejects non-positive/fractional bids, rent bids outside `LEASE_RENT_PER_ACRE_BAND_CENTS`, bids `< reserve` (`AUCTION_BELOW_RESERVE`), and bids below the top neighbour (`AUCTION_OUTBID`); `priceCents`/`salePriceCents` are echoed as `ignoredArgs`; no caller arg sets reserve/soil/class | source-verified |
| Win settlement for rent | pass | a won rent lot creates one lease (`createLeaseAgreement`, structure fixed, parcelId, source `auction`), adds the leased parcel and field, books the first installment once (day-1 key), and records the lot `won`; repeat is `ALREADY_HELD` | source-verified |
| Sale-lot neighbour unit | **defect** | for `kind: 'sale'`, `bid_on_land_auction` passes the **total** reserve as `reserveCentsPerAcre` and the total bid as `agentBidCentsPerAcre` to `settleLeaseAuction`, so neighbour bids are computed on the inflated per-acre basis (≈+9% of total) and compared with the total bid — **IR-05**; affects sale lots only, not `irrigated_120`'s rent lot | source-verified |
| Auction window vs horizon | **defect** | `auction_irrigated_120` opens day 250, closes day 265 (catalog). `corn` plant window is ≈Apr 15–May 5 (run days ≈45–66, `timing-curves.ts` 312/406) and a full-season crop cannot mature after a day-250 lease within the 365-day horizon — **IR-03** | committed-artifact + source-verified |
| Direct lease bypass | **defect** | `create_lease` leases any catalog parcel (including `irrigated_120`) any day at `catalogLeaseRentPerAcreCents` = the engine reserve, without a window or neighbour competition — **IR-04** | source-verified |
| Advertised vs gate reserve | **low** | the catalog lot advertises `reserve_price_cents: 28000` / `rent_cents_per_acre: 28000`, while the engine gate is 24,371; `get_land_auctions` returns both `reservePriceCents: 28000` and `reserveCentsPerAcre: 24371` — **L-07** | committed-artifact + source-verified |

## Trace

- **Public tools**: `get_land_auctions`, `bid_on_land_auction`, `create_lease`.
- **Handler → engine**: `engineReserveCentsPerAcre` → `leaseAuctionReserveCentsPerAcre`;
  `settleLeaseAuction` → `neighbourAuctionBids`; win → `createLeaseAgreement` + parcel/field writes
  + ledger first-installment posting; sale win → parcel purchase posting.
- **Engine mutation**: `state.landAuctions.lots` (won/status), `state.land.parcels`,
  `state.fields`, `state.leases.agreements`, `state.ledger`, `state.finance.cashCents`,
  `state.programsState.applications` (first-installment marker).
- **Scheduler / Night**: no Night auction sweep beyond the `closeExpiredLandAuctions` helper (not
  required inside the window); `leaseRentNight` owns the later installment.
- **Persisted state**: lot status, lease, parcel, field, ledger; invariant checks `landAuctions`
  bounds (`invariants-sensing-marketing-water.ts` 447–465).
- **Observation**: `get_land_auctions` returns `soilClass`, `parcelFeatures`, `reserveCentsPerAcre`,
  `reservePriceCents`, `engineReserveCentsPerAcre`, `topNeighbourId`,
  `topNeighbourBidCentsPerAcre`, `daysUntilOpen`, `daysUntilClose`, `isOpen`, `windowStatus`.
- **Ledger / NAV**: rent win books first installment (cash or `accounts_payable`), lease rent
  liability appears in NAV via `contractedLeaseRentCents`; sale win books land at the price paid
  (capped at catalog quote) so it does not mint NAV.
- **Exact symbols**: `engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`,
  `#neighbourAuctionBids`, `#settleLeaseAuction`, `#commodityCycleIndex`;
  `tools/registry/land-auctions.ts#get_land_auctions`, `#bid_on_land_auction`.

## Status

**Partially functional.** The reserve, soil-class multiplier and neighbour competition are live and
the bid gate rejects below-reserve and outbid attempts. However, the only catalog acquisition window
for `irrigated_120` (day 250–265) falls after the spring planting window (IR-03); the un-gated
`create_lease` path bypasses the auction entirely (IR-04); the lot advertises two different reserve
numbers (L-07); and sale lots mis-scale neighbour bids (IR-05). Runtime not re-probed.
