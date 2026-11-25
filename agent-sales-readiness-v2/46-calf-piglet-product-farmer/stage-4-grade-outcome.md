# Stage 4 — Grade outcome

The persona expects young-stock grade to change the quote. The grade helper is genuinely live into cash — v1's "decorative helper" suspicion is unfounded — but the lot minting step stamps a constant grade, so the agent has no lever to move a calf or piglet quote.

## What works

- `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:220-223`, table at `:202-216`) has live production callers: `registry-livestock-sales.ts:164` (conservative honey-declared grade), `:305-341` (`lotQualityMultiplier`) and `registry-apiary-harvest.ts:228,231,248`.
- `sellLivestockProduct` folds the lot grade into `productQualityMultiplier` (`registry-livestock-sales.ts:307-341`) and then `baseRevenueCents` (`:660-667`) and the cash ledger (`:826-878`). A graded lot really does settle a different cash amount.
- `process_livestock` returns the minted `lotId` and `grade` in result data (`src/farmbench/tools/registry/animal-care.ts:978-988`), and `sales.saleableLots` echoes the lot grade (`observe-views.ts:358`).

## What is broken or missing for an AI agent

- **Grade is hardcoded.** `process_livestock` stamps `grade:'A'` unconditionally (`animal-care.ts:973`); there is no grade computation from `avgWeightKg`, `healthPct`, age or condition in its gate chain (`:875-917`) or amount derivation (`:918-933`).
- Consequently `gradeMultiplier('A')` is a constant for every processed young-stock lot: the productQualityMultiplier term is 1 and the entire premium on a calf sale comes from welfare (`welfarePremiumMultiplier`) and certification, not grade.
- No tool exposes a grade preview before processing; the agent cannot choose a better-grade cohort. `[[lat.md/enterprise-economics#Chains and sale paths]]` describes an "extended grade table" that reaches cash, which is true generically but not actionable for this lens.

## How to fix

- Compute a state-derived grade in `process_livestock` from `avgWeightKg`, `healthPct`, `conditionScore` and age, write it instead of `'A'` (`animal-care.ts:973`), and echo it in result data and `saleableLots`.
- Surface `gradeMultiplier` in the `sell_product` result next to `productQualityMultiplier` (`registry-livestock-sales.ts:860-890`) and add a seeded counterfactual showing higher grade → higher `cashCents` ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `market-sale-paths.ts:202-223`; `registry-livestock-sales.ts:164,305-341,660-667,826-878`; `registry-apiary-harvest.ts:228,231,248`; `animal-care.ts:875-917,918-933,973,978-988`; `observe-views.ts:358`. Runtime probe unavailable (F-09).
