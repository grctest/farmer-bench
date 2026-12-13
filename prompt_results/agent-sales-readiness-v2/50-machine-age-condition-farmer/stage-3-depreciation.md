# Stage 3 - Depreciation

Question: `AUCTION_AGE_DEPRECIATION_PER_YEAR` - does age actually reduce realized price at settlement?

## What works

- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` and `AUCTION_MIN_AGE_FACTOR = 0.4` (`src/farmbench/engine/machinery.ts:1911-1913`) are consumed inside `auctionRealisedGrossCents`: `ageFactor = max(0.4, 1 - ageYears*0.04)` (`machinery.ts:2065-2070`).
- The hammer feeds the reserve gate and settlement, so age reduces the actual cash price at the auction outlet (`src/farmbench/tools/registry/machinery-auction.ts:196-330`).
- The direct-sale basis also depreciates by age through `appraisalResaleCents` (`aging = min(0.4, ageYears*0.05)`, `src/farmbench/engine/transaction-friction.ts:127-150`), so age is not ignored on either outlet.

## What is broken or missing

- **Two different age/hours depreciation formulas exist.** Auction: `1/(1+h/4000)` and `4%/yr` with a 0.4 floor. Direct sale: `min(0.6,h/5000)` and `5%/yr` with a 0.4 cap, then a 25% haircut. The same machine therefore has no single depreciated value. See FB-50-02.

## Fix

See FB-50-02: one shared depreciation authority in `transaction-friction.ts`, consumed by both the auction hammer and the resale appraisal.
