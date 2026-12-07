# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Cash | `registry-livestock-sales.ts` posts revenue after grade/standing multipliers | source-verified |
| NAV | Unsold honey lots remain inventory; `scoring.ts:456-461` also books honey-grade value | source-verified |
| Buyer standing | Sale reputation moves through `recordSaleReputation`; apiary band persisted | source-verified |
| Capacity rejection | Returned with `saleableLb` | source-verified |
| Year-end magnitude | none | no run | not re-probed |

## Trace

The mechanic is not cosmetic: grade changes the multiplier, band changes the multiplier and the quantity cap, and honey-grade value also appears in the scoring breakdown. The exact 365-day cash/NAV contribution is not re-probed.

## Verdict: Functional (source-verified; magnitude not re-probed)
