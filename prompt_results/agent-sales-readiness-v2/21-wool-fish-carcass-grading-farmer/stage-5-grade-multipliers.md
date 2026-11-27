# Stage 5 — Grade multipliers

The agent needs `gradeMultiplier` and `GRADE_MULTIPLIERS` to be consumed by wool, fish and carcass sales. **Mostly works now:** the tables have been unified and the multiplier is applied to every livestock product lot, but fish uses its own dedicated table and wool/carcass grades never vary, so only fish realizes a grade premium.

## What works

- `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) is the canonical haircut table; `GRADE_MULTIPLIERS` is derived from it at `:209-217` and `gradeMultiplier` maps a grade to a bounded 0.25–1.5 multiplier (`:220-224`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `sellLivestockProduct` computes `lotQualityMultiplier` from each lot's `grade`/`qualityGrade` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:323-337`), combines it with honey/shell multipliers (`:338-346`) and multiplies it into `baseRevenueCents` (`:704-710`). The applied `productQualityMultiplier` is reported in the sale result (`:906`).
- Fish grade is handled by a separate published table `FISH_GRADE_MULTIPLIER` (`src/farmbench/engine/animal-enterprises.ts:32-36`), consumed at `harvestFishPond:558-560`.
- `settledLotPriceCents` uses `qualityAdjustedPriceCents` from the same canonical `GRADE_DISCOUNTS` table for crop/elevator channels (`market-sale-paths.ts:61-69,109-194`), so the crop-side grade concept agrees with the livestock multiplier.

## What is broken or missing for an AI agent

- **F-01:** every wool and `graded-carcass` lot is written with `grade:'A'` (`animal-enterprises.ts:183`; `animal-care.ts:973`), whose multiplier is 1.0 (`GRADE_DISCOUNTS.A = 0` at `market-sale-paths.ts:27`). No tool can write a non-A grade to those products, so the "grade multiplier" branch never fires for two of the three focal products.
- **F-03:** fish bypasses the canonical table entirely (`FISH_GRADE_MULTIPLIER` is a third copy, with A=1.1 vs the canonical A=1.0). An agent cannot carry one grade concept across products, and a future rebalance of `GRADE_DISCOUNTS` would not touch fish.
- Processing payouts (`src/farmbench/tools/registry/markets.ts:1112-1115`) still do not apply `gradeMultiplier` to the carcass receivable (F-02).

## How to fix

1. Emit real wool/carcass grades at the mint sites (F-01) so `lotQualityMultiplier` has a non-neutral input.
2. Derive `FISH_GRADE_MULTIPLIER` from one catalog grade domain (or alias the canonical table with a documented fish-band override) and apply it in `settledLotPriceCents`.
3. Apply `gradeMultiplier` to the processing payout and echo the resolved multiplier in the result. [[lat.md/catalog-domains]]

## Evidence

`src/farmbench/engine/market-sale-paths.ts:22-37,61-69,109-194,209-224`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:323-346,704-710,906`; `src/farmbench/engine/animal-enterprises.ts:32-36,183,557-560`; `src/farmbench/tools/registry/animal-care.ts:973`; `src/farmbench/tools/registry/markets.ts:1112-1115`. [[lat.md/enterprise-economics#Chains and sale paths]] Probe unavailable (shared-mount EIO).
