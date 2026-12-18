# Stage 3 - Reserve derivation from soil and commodity cycle

Question: does `leaseAuctionReserveCentsPerAcre` actually determine the reserve from soil and commodity cycle?

Status: **partial** - it is the gate for rent/renewal lots (and for direct lease pricing), but it is display-only for sale lots, and one published "engine reserve" is not the soil/cycle formula at all.

## What the docs say

- `lat.md/catalog-domains.md` (Products, markets, and finance): land auctions are catalog-driven; the catalog must name known parcels and publish `opens_day <= closes_day`.
- `lat.md/land-water.md` (Leases): rent and renewal terms are engine-priced through the lease engine; the auction tool is the public path.

## What the code does

`leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:791-813`):

```
max(1, round(purchasePriceCentsPerAcre * capRate * soilClassMultiplier * cycleIndex))
```

- `capRate` = `LEASE_AUCTION_PRICING.auctionCapRate` = `0.032` (`lease-engine.ts:732-747`). It is not in `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` or a calibration band.
- Soil multipliers: A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82 (`lease-engine.ts:736-742`).
- Commodity cycle: mean of `market price / base price` over priced crops, clamped 0.6-1.4 (`lease-engine.ts:756-780`). At the seed-1 opening it resolves to exactly `1` (probe 1: hill reserve 8,922 = 340,000 x 0.032 x 0.82).

Live callers (verified by grep over `src/`):

1. `land-auctions.ts:93-115` `engineReserveCentsPerAcre` -> used by `get_land_auctions` (`:174-201`) and `bid_on_land_auction` (`:362-368`).
2. `src/farmbench/tools/registry/leases.ts:166-195` `catalogLeaseRentPerAcreCents` -> `create_lease` pricing, clamped to the Story County band at `:176/184/191`.

### Which number gates which lot

`bid_on_land_auction` (`land-auctions.ts:369-373`):

```ts
const reserveCents = isRent
  ? parcel.purchase_price_cents_per_acre === null
    ? (definition.rent_cents_per_acre ?? engineReservePerAcre)
    : engineReservePerAcre
  : (definition.reserve_price_cents ?? definition.opening_bid_cents);
```

So:

- **Rent lot with a purchase price** (hill quarter, river bottom, irrigated): the soil/cycle reserve is the gate.
- **Rent lot with no purchase price** (`home_place_40`): the catalog rent (28,000 c/ac) gates; the engine value is ignored. That lot is permanently `ALREADY_HELD` anyway (see stage 5).
- **Sale lot** (CRP strip, Dad's place): the catalog reserve gates; the soil/cycle reserve is only echoed as `engineQuoteCentsPerAcre`.

### Probe (seed 1, day 1)

| Lot | `engineReserveCentsPerAcre` | Gate `reserveCentsPerAcre` | Ratio |
|---|---|---|---|
| hill quarter (rent) | 8,922 | 8,922 | 1x - engine gates |
| river bottom (rent) | 17,805 | 17,805 | 1x - engine gates |
| irrigated (rent) | 24,371 | 24,371 | 1x - engine gates |
| home place (rent) | **650** | 28,000 | engine is `openingBid/acres` fallback, not soil/cycle |
| CRP strip (sale) | 4,723 | **180,000** | 38x - catalog gates |
| Dad's place (sale) | 25,533 | **790,000** | 31x - catalog gates |

The `650` row exposes a naming defect: `engineReserveCentsPerAcre` (`land-auctions.ts:93-115`) falls back to `round(openingBidCents / acres)` when the parcel has no purchase price. It is not the output of `leaseAuctionReserveCentsPerAcre` in that case, yet it is published under the same name.

A second pricing split: `create_lease` clamps the same reserve up to the Story County floor (`lease-engine.ts:109-117`; probe 2 returned 24,500 c/ac for hill quarter), while the rent auction does not clamp at all. The same parcel, same day, is priced 8,922 (auction) vs 24,500 (direct lease) per acre.

## What works

- Soil class and commodity cycle both enter the formula multiplicatively, and the formula is deterministic and published.
- It genuinely gates the three reachable rent lots.

## What is broken or missing for an AI agent

- Sale lots do not use it, so "reserve from soil and commodity cycle" is false for the sale half of the tree.
- `engineReserveCentsPerAcre` is overloaded: sometimes the soil/cycle reserve, sometimes `openingBid/acres`.
- The readout publishes two competing reserves with no statement of which one gates the bid.
- The 0.032 cap rate has no provenance row while the Story County rent band beside it is calibrated.

## Fix

1. Gate every lot on one explicitly named reserve: either `max(catalogReserve, engineReserve)` for sale lots or publish `gateReserveCentsPerAcre` + `advisoryReserveCentsPerAcre` separately.
2. Rename the fallback field (`openingBidPerAcreCents`) so `engineReserveCentsPerAcre` always means the soil/cycle quote.
3. Register the 0.032 cap rate (provisional register + calibration band) or derive it from the calibrated cash-rent band.
4. Apply `clampLeaseRentPerAcreCents` on the rent-auction reserve so the two rent paths cannot disagree by 2.7x.
