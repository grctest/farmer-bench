# Stage 5 — Quality multiplier

Question: find live callers of `honeyQualityMultiplier`; does it reach the settlement price?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Definition | `registry-livestock-sales.ts#honeyQualityMultiplier` (197-215) | Worst `gradeMultiplier` over apiary entries. | source-verified |
| Caller | `registry-livestock-sales.ts:555-556` | Only for `productId === 'honey_extracted'`. | source-verified |
| Fold | `registry-livestock-sales.ts:575-583` | Into `productQualityMultiplier`. | source-verified |
| Settlement | `registry-livestock-sales.ts:1102-1109` | Into `baseRevenueCents`. | source-verified |
| Grade table | `market-sale-paths.ts#gradeMultiplier` (736-740) | A→1, B→0.9, C→0.72, processing→0.4 via discounts. | source-verified |

## Trace

`honeyQualityMultiplier` is a local helper, called once on the honey sale, and its output reaches the settled revenue. The worst hive sets the sale's grade, so one bad colony drags the whole crop, which is conservative and anti-mint.

## Verdict: Functional
