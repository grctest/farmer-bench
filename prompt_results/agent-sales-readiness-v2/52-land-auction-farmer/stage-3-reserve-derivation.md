# Stage 3 — Reserve derivation

## Scope

`leaseAuctionReserveCentsPerAcre`: do soil and commodity cycle actually
determine the reserve?

## Source chain

- `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts`,
  line 810) computes
  `purchasePriceCentsPerAcre × AUCTION_CAP_RATE (0.032) × soilMultiplier × cycle`.
  - soil multipliers: A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82
    (`LEASE_AUCTION_PRICING`, line 749).
  - cycle: `commodityCycleIndex` (line 775), mean of `price / basePrice` across
    crops, clamped 0.6–1.4.
- Live callers: `get_land_auctions` and `bid_on_land_auction`
  (`registry/land-auctions.ts` lines 130, 393 via `engineReserveCentsPerAcre`),
  `observe-views.ts` line 2196, and `registry/leases.ts` line 189.
- The **gating** rent reserve is not the engine quote: it is
  `rentAuctionReserveCentsPerAcre`
  (`src/farmbench/tools/registry/land-auctions.ts` line 101), which clamps the
  engine quote into `LEASE_RENT_PER_ACRE_BAND_CENTS` (24,500–33,000,
  `lease-engine.ts` line 97, from `STORY_COUNTY_LAND.cashRentCentsPerAcre`).
- The **gating** sale reserve is the catalog value:
  `reserveCents = definition.reserve_price_cents ?? definition.opening_bid_cents`
  (`land-auctions.ts` lines 400–405), tagged
  `gateReserveSource: 'catalog_reserve'`.

## Runtime evidence (seed 1)

Probe: `probes/probe-land-auction.seed1.ts` (`cycle`, `listing`) and
`probes/probe-clearing-settlement.seed1.ts` (`rentWin`).

| Parcel | Soil | Engine quote at cycle 1.0 | Gate reserve |
|---|---|---|---|
| `hill_quarter_160` (C, 340,000) | C | 8,922 | 24,500 |
| `river_bottom_80` (A, 520,000) | A | 17,805 | 24,500 |
| `irrigated_120` (A+, 680,000) | A+ | 24,371 | 24,500 |
| `home_place_40` (no purchase price) | B | absent | 28,000 (catalog rent) |

Engine quote responds to both inputs as designed: direct helper calls at cycle
0.6 / 1.4 on the hill quarter give 5,353 / 12,490. **The gate does not** — all
three priced rent lots advertise and enforce the same 24,500 floor because the
engine quote is below the band minimum.

Sale lots: `auction_crp_ready_sale` gate = 6,300,000 (catalog) with
`engineReserveCentsPerAcre: 4,723`; `auction_dads_place_sale` gate = 189,600,000
(catalog) with `engineReserveCentsPerAcre: 25,533`.

## What works

- `leaseAuctionReserveCentsPerAcre` is not dead: soil class and commodity cycle
  both move its output (5,353 → 12,490 across the 0.6–1.4 cycle on one parcel).
- The engine quote is published next to the gate on every lot
  (`engineReserveCentsPerAcre`), and `gateReserveSource` tells the caller which
  authority actually gates.
- The rent gate is a genuine engine-derived value (the clamped quote), and the
  clamp prevents a rent bid outside the published Story County band.

## What is broken or missing for an AI agent

- **High — the reserve is not determined by soil and cycle in practice for rent
  lots.** The band floor (24,500) is above three of the four engine quotes, so
  the advertised `reserveCentsPerAcre` is identical across a C, an A and an A+
  parcel. An agent reasoning "better soil ⇒ higher reserve" is misled.
- **High — sale lots' gate has nothing to do with soil or cycle.** It is the
  catalog `reserve_price_cents`, while the soil/cycle quote sits unused beside
  it. The prompt's premise ("reserve from soil and commodity cycle") holds for
  rent only, and then only at the top end.
- **Low — the listing does not explain the clamp.** `reserveCentsPerAcre` and
  `engineReserveCentsPerAcre` differ by 2.7× with no `reserveSource` or
  `clamped: true` marker.

## How to fix

- Drop the band-minimum clamp for auction reserves (`rentAuctionReserveCentsPerAcre`),
  or raise `LEASE_RENT_PER_ACRE_BAND_CENTS.min`/use the quote directly as the
  gate. The bid path already bounds rent by the band; a below-band-reserve bid
  should return `AUCTION_BELOW_RESERVE`, not `VALIDATION_ERROR`.
- Publish `reserveSource` (`engine_soil_cycle` | `band_clamped` | `catalog`) on
  each lot, and publish `engineReserveCentsPerAcre` as `null` for sale lots or
  relabel it as an estimate.
- If sale lots are meant to be soil/cycle priced, use the engine quote to derive
  the sale reserve instead of the catalog `reserve_price_cents`; otherwise
  document in `lat.md/land-water.md` that the sale-lot gate is a catalog floor.

