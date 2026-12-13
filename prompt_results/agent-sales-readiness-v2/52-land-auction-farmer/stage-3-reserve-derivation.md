# Stage 3 - Reserve derivation

Question: `leaseAuctionReserveCentsPerAcre` - do soil and commodity cycle actually determine the reserve?

## What works

- `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:791-820`) = `max(1, round(purchasePriceCentsPerAcre x capRate x soilMultiplier x cycle))`, with `SOIL_RENT_MULTIPLIER` by class, `AUCTION_CAP_RATE` and the cycle clamped to `0.6..1.4` by `commodityCycleIndex` (`lease-engine.ts:756-790`).
- It has live callers: the `get_land_auctions` preview and the bid handler through `engineReserveCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:102-125,184,370`), plus `src/farmbench/tools/registry/leases.ts:189`.
- For **rent/renewal lots with a purchase price**, the engine quote is the actual reserve gate (`land-auctions.ts:380-390`), so soil and cycle really decide whether a bid clears.
- For **sale lots**, the engine quote is reported as `engineQuoteCentsPerAcre` but the gate is the catalog `reserve_price_cents ?? opening_bid_cents` (`land-auctions.ts:390-400`).

## What is broken or missing

- **For sale lots the soil/cycle reserve is advisory.** The bid tool computes `engineReservePerAcre`, then sets `reserveCents` from the catalog for non-rent lots, and the below-reserve check uses that catalog figure (`land-auctions.ts:370-430`). A parcel whose soil/cycle reserve differs from the catalog reserve clears at the catalog number. See FB-52-01.

## Fix

See FB-52-01: use `max(catalogReserve, engineReserve)` (or the engine reserve alone) as the sale-lot gate, or document that the engine quote is a preview only.
