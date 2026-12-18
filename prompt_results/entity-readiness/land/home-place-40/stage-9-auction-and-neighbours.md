# Stage 9 — Auction and neighbour competition (`home_place_40`)

Verdict: **Partially functional**. The reserve/pricing helpers are published and shared by the readout and the bid gate for the home-place rent lot, neighbour bids are deterministic, and a caller cannot forge a win or a below-reserve rent; but the readout also publishes a wrong per-acre engine quote for this lot (HP40-07), the home-place rent auction is advertised open while it cannot be bid as long as the parcel is held (HP40-08), and a caller bid is not bounded by the published rent band (HP40-13). Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## The home-place auction

`src/farmbench/catalog/data/land-auctions/auctions.json` row `auction_home_place_rent`: kind `rent`, parcel `home_place_40`, opening bid 26,000¢/acre, reserve 28,000¢/acre, rent 28,000¢/acre, opens day 250, closes day 265, neighbour increment 3%.

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_land_auctions` (`leases`, 106, `*`) | always visible | inline | none | `closeExpiredLandAuctions` in `advanceFinancialLifecycles` closes unbidden lots | `assertLandAuctions` bounds lots and renegotiations at 400 and validates ids/dates | publishes lot + `soilClass`, `parcelFeatures`, `engineReserveCentsPerAcre`, `reserveCentsPerAcre`, `topNeighbourBidCentsPerAcre`, `windowCode`, `isOpen` | none | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Reachable | `bid_on_land_auction` (107, `M/A/E`) | window must be `OK`; rejects won/withdrawn lots (`AUCTION_CLOSED`) and any parcel already in `state.land.parcels` (`ALREADY_HELD`) | inline | rent win: adds lease, parcel, field; sale win: posts cash and adds owned parcel + field | no Night settlement of the agent's bid; the lot is recorded `won` synchronously | `leaseIdentityConflict` before adding a lease; lots bounded | result reports `reserveCents`, `engineQuoteCentsPerAcre`, `bidUnit`, `ignoredArgs`, neighbour bids | rent: no immediate posting (rent installments later); sale: debit `land`, credit `cash` | `land-auctions.ts#landAuctionsToolEntries` (`bid_on_land_auction`) | source-verified |
| Effective | reserve authority | `leaseAuctionReserveCentsPerAcre` | `LEASE_AUCTION_PRICING` | `AUCTION_CAP_RATE = 0.032`, `COMMODITY_CYCLE_MIN = 0.6`, `MAX = 1.4`, `SOIL_RENT_MULTIPLIER` A+ 1.12 / A 1.07 / B+ 1.01 / B 0.96 / C 0.82 | `commodityCycleIndex(market)` | clamp 0.6..1.4 and cap rate (0,1) | same helper backs readout and gate | reserve floor for the lease | `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING`, `#leaseAuctionReserveCentsPerAcre` | source-verified |
| Effective | neighbours | preview in readout, settlement in bid | `neighbourAuctionBids`, `settleLeaseAuction` | deterministic standing/distance/appetite/cycle/increment factors; only `kind === 'farm'` bids; sorted by bid then id | none | no RNG stream consumed (stable string hash) | readout publishes top neighbour id and per-acre bid | a bid below the top neighbour is `OUTBID`; at or above wins | `lease-engine.ts#neighbourAuctionBids`, `#settleLeaseAuction` | source-verified |
| Trust | caller cannot forge | bid amount and id only | `numberArg` | `ignoredArgs` echoes `priceCents`, `purchasePriceCents`, `salePriceCents`; below-reserve refused with `suggestedBidCents` | — | no caller-settable reserve, rent or clearing price | rejection carries `rejectionCode` and the reserve | — | `land-auctions.ts` (`BID_BELOW_ENGINE_RESERVE`, `BID_OUTBID_BY_NEIGHBOUR`) | source-verified |

## Source-derived arithmetic for `auction_home_place_rent`

- Purchase price is `null`, so the gate is `reservePriceCents`/`rent_cents_per_acre` = 28,000¢/acre, not the soil/cycle reserve. `SOIL_RENT_MULTIPLIER['B'] = 0.96` is therefore never exercised for this parcel.
- `engineReserveCentsPerAcre` takes the fallback `round(opening_bid_cents / acres)` = round(26,000/40) = 650¢/acre, although the opening bid is already per-acre for rent lots. The lot publishes both 650 and 28,000.
- While the parcel is held (the whole first year, leased or owned, or even after the lease is terminated because the parcel record persists), `bid_on_land_auction` returns `ALREADY_HELD`. The lot is reported `isOpen: true` from day 250–265 regardless.

## Findings

- **HP40-07 (Medium)** Readout publishes `engineReserveCentsPerAcre = 650` against a 28,000¢/acre bid gate.
- **HP40-08 (Medium)** Home-place rent auction advertised open but unbiddable while the parcel is held.
- **HP40-13 (Low)** Rent-auction wins accept a bid far outside the Story County rent band (the repo's own auction test bids 100,000¢/acre for a 160-acre rent lot); other lease creators clamp through `clampLeaseRentPerAcreCents`.

No caller-forged win: the reserve is engine-derived, the bid is compared against the published top neighbour, and caller-supplied price keys are ignored and echoed.
