# Stage 3 — Discount helpers

The prompt asks whether `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and `GRADE_DISCOUNTS` agree numerically and whether either reaches a live sale. In current source they do agree: all three route through one `gradeDiscountRate` over one canonical table, and the price helper is on the settlement path. The v1 "two helpers disagree / dead code" finding is resolved at the numeric level.

## What works

- `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) publishes band haircuts, e.g. `US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`, `feed: 0.12`; unknown grades default to 0.05 via `DEFAULT_GRADE_DISCOUNT` (`:40,43-45`).
- `gradeDiscountFromPriceCents` (`:48-54`) returns `round(price × quantity × rate)`; `qualityAdjustedPriceCents` (`:61-69`) returns `max(0, round(price × (1 − rate)))`; both use the same `gradeDiscountRate`, so their implied haircuts agree exactly. `gradeDiscountCents` is an alias of the first (`:57`).
- Settlement authority: `settledLotPriceCents` (`:109-194`) computes `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` (`:119-122`) and uses it as the floor/fallback for a lot's settled value (`:172-193`).
- Live sale callers of `settledLotPriceCents`: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:398`, `src/farmbench/tools/registry/logistics.ts:1064`, `src/farmbench/tools/registry/market-channels.ts:573`, `src/farmbench/tools/registry/markets-specialty.ts:1021`; `qualityAdjustedPriceCents` also prices forward settlement (`src/farmbench/engine/marketing-contracts.ts:1036`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `GRADE_MULTIPLIERS` is derived from the same table (`market-sale-paths.ts:209-217`), closing v1 F-06.

## What is broken or missing for an AI agent

- **F-04:** `gradeDiscountFromPriceCents` has one live caller (`src/farmbench/tools/registry/logistics.ts:1144`) but its value is only echoed as `canonicalGradeHaircutCents` in the response data (`:1319`); the ticket's `grade_discount` line uses an independently derived `gradeHaircutCents` (`:1153`). The helpers agree numerically in the plain case but can diverge once malting/certification premiums change `price`.
- **F-03:** the settled-value branch of `settledLotPriceCents` can realize a premium-signalled book value above the grade-adjusted floor (`market-sale-paths.ts:164-179`), so a downgraded lot with a high booked value is not always haircut to the graded quote.

## How to fix

- Make `buildSettlementTicket` consume `canonicalGradeHaircutCents` from `gradeDiscountFromPriceCents` as the single `gradeDiscountCents` line, and derive the executed price from `settledLotPriceCents` in the same call.
- Tighten `premiumSignalled` in `settledLotPriceCents` so a discounted grade cannot realize a book value above the graded market quote without an explicit, audited premium signal.

## Evidence

Source-verified: `market-sale-paths.ts:22-69,109-194,209-217`; `logistics.ts:1144,1153,1319`; `sell-spot.ts:398`; `logistics.ts:1064`; `market-channels.ts:573`; `markets-specialty.ts:1021`; `marketing-contracts.ts:1036`. Runtime probe unavailable (EIO), see folder README.
