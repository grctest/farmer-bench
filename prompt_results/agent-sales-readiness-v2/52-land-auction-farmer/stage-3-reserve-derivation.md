# Stage 3 - Reserve derivation

- Status: **works** for rent/renewal lots; **advisory** for sale lots.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (791), `#commodityCycleIndex` (756), `LEASE_AUCTION_PRICING` (732), `src/farmbench/tools/registry/land-auctions.ts#engineReserveCentsPerAcre` (93).

## What works

`leaseAuctionReserveCentsPerAcre` = `max(1, round(purchasePrice/acre × capRate(0.032) × soilMultiplier × cycleIndex))`, with soil multipliers A+ 1.12 down to C 0.82 and the cycle clamped to 0.6..1.4 from mean live price / reference base. It has two live callers: the read (`land-auctions.ts:105`) and the bid (`:362`). Soil and cycle therefore really determine the quote for rent lots whose parcel has a purchase price.

## What is broken

- For sale lots (`kind` not rent/renewal) the gating reserve is `definition.reserve_price_cents ?? opening_bid_cents` (`land-auctions.ts:369-373`), and the soil/cycle quote is only reported as `engineQuoteCentsPerAcre`. The persona's "derive reserve from soil and commodity cycle" is therefore display-only on the sale path.
- A rent lot whose parcel has no purchase price also gates on the catalog rent.

## Fix

Document the gate distinction in the tool description and observation (or use the engine quote for sale lots too, with the catalog reserve as a floor).
