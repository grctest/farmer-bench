# Stage 3 — Reserve derivation

The persona's headline question is whether soil and the commodity cycle actually determine the reserve. The helper is real, correct and unit-tested — but in the only production path it is **computed and then thrown away**. Both catalog lots carry explicit rent/reserve values, and the tool prefers those, so the soil/cycle reserve never gates clearing. This is the central break in the land-auction value thesis.

## What works

- `leaseAuctionReserveCentsPerAcre` is a genuine exported function at `src/farmbench/engine/lease-engine.ts:587-609`. It validates inputs, clamps the cycle, and returns `max(1, round(purchasePriceCentsPerAcre × capRate × SOIL_RENT_MULTIPLIER[soilClass] × cycle))`. [[lat.md/land-water#Leases]]
- Its inputs are real: `AUCTION_CAP_RATE = 0.032`, `SOIL_RENT_MULTIPLIER` A+ 1.12 → C 0.82, and cycle bounds 0.6–1.4 (`lease-engine.ts:535-545`); `commodityCycleIndex` derives the cycle from current market prices versus crop reference prices (`:552-576`).
- The helper has a live production caller: `src/farmbench/tools/registry/land-auctions.ts:230-242` computes `calibratedReservePerAcre` for rent/renewal lots and uses it as the **default bid** when the caller supplies no bid (`:243-251`), so the value is not entirely unreachable.
- Its sensitivity is explicitly tested: `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:49-78` asserts a higher cycle raises the reserve and a thinner soil class lowers it. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-01 — the computed reserve is discarded at the gate.** `land-auctions.ts:255-262` sets `reservePerAcre = definition.rent_cents_per_acre ?? (…calibratedReservePerAcre…)`. The catalog rent lot has `rent_cents_per_acre: 28000` (`src/farmbench/catalog/data/land-auctions/auctions.json:10`), so the `calibratedReservePerAcre` fallback is never evaluated. `reserveCents` then becomes 28,000 (rent) or the catalog's 6,300,000 total (sale, `auctions.json:21`), and that flat number is passed to `settleLeaseAuction` at `land-auctions.ts:269-275`. [[lat.md/catalog-domains#Products, markets, and finance]]
- **The magnitudes materially diverge.** `hill_quarter_160` is soil C at 340,000¢/acre (`src/farmbench/catalog/data/parcels.json:30-37`); at cycle 1 the helper yields ≈8,922¢/acre (`340000 × 0.032 × 0.82`), roughly one third of the 28,000¢/acre flat gate. An agent that derives the intended reserve would underbid and lose.
- **Soil class never reaches clearing at all.** `settleLeaseAuction` receives only `reserveCentsPerAcre`, `commodityCycleIndex`, the agent bid and neighbour inputs (`lease-engine.ts:705-711`). The cycle still nudges neighbour bids through `cycleFactor = 0.95 + cycle × 0.1` (`:666`), but soil class appears nowhere downstream of the discarded helper.
- **No tool exposes the derived value.** `get_land_auctions` returns only catalog `reservePriceCents` / `rentCentsPerAcre` (`land-auctions.ts:117-134`), so an agent cannot even detect the discrepancy.

## How to fix

1. In `bid_on_land_auction` (`land-auctions.ts:233-262`), make `leaseAuctionReserveCentsPerAcre` authoritative for `rent`/`renewal` lots: use its result as `reserveCents` and remove the `definition.rent_cents_per_acre` short-circuit (or have the catalog publish a reserve formula id rather than a hard-coded number).
2. Reconcile the catalog's 28,000¢/acre and 6,300,000¢ values with the calibrated formula so `rent_cents_per_acre` / `reserve_price_cents` and the helper cannot disagree by ~3×.
3. Return `reserveCents`, `commodityCycleIndex`, `soilClass` and the helper's per-acre result in `get_land_auctions` data so the derivation is observable before bidding.
4. Add a dispatcher-level regression test (not just a helper unit test) asserting that a soil-C parcel's live auction reserve is lower than a soil-A parcel's and moves with `commodityCycleIndex`.

## Evidence

Source-verified: `src/farmbench/engine/lease-engine.ts:535-545,552-609,666,705-711`; `src/farmbench/tools/registry/land-auctions.ts:230-275`; `src/farmbench/catalog/data/land-auctions/auctions.json:5-27`; `src/farmbench/catalog/data/parcels.json:30-37,52-59`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:49-78`. Seed-1 probe reproduces the committed baseline but does not bid on an auction, so no runtime reserve observation exists (stage 8).
