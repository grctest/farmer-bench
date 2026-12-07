# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## Trace

Source-derived, not runtime-probed:

- A sale posts cash (or receivables) for `paidQuantity * settlementPrice -
  dryingFee` (`src/farmbench/engine/markets.ts:950-979`), and the ledger is the
  NAV cash source (`accountBalanceCents(ledger,'cash')`, `:781`).
- Buyer standing is updated on a missed delivery window
  (`markets-tool-sell-spot.ts:840-860`), and the standing multiplier reprices
  the quote (`market-sale-paths.ts:614-628`).
- A grade change moves the price by the table rate, so `sample` vs `US No. 1`
  on the same lot differs by 15% of the market quote.

No 365-day run was executed here (no dispatcher probe authorized), so the
end-to-end magnitude in one seeded year is **not re-probed**. What is
source-proven is that the value flows into the same ledger/NAV and standing
fields the score reads, so the mechanic is not cosmetic.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Cash = price * paidQty - drying | markets.ts:950-954 | source-verified |
| Ledger feeds cash balance | markets.ts:958-979 | source-verified |
| Standing changes on miss | markets-tool-sell-spot.ts:840-860 | source-verified |
| Grade rate affects price | market-sale-paths.ts:562; grade-discounts.ts:21 | source-verified |
| One-year realized magnitude | - | not re-probed |

## Assessment

Economically real and settled through the canonical ledger. The exact seeded-year
P&L delta is not verified here.
