# Stage 3 — Dockage at sale

The agent needs the bruise dockage to reduce the price actually paid for root crops. **Partly works:** docked quantity and value reach the sale, but the per-unit dock can be erased by the market floor and the book value carries a squared haircut, so cash and NAV disagree.

## What works

- The graded lot is sold through `sell_spot`, which rejects caller prices (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`) and resolves the payable quote with `settledLotPriceCents` (`market-sale-paths.ts:109-194`); the quote is engine-derived from the catalog and live market (`markets-tool-sell-spot.ts:151-160`).
- `settledLotPriceCents` applies the grade discount via `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`) and supports counterparty/reputation terms and delivery penalties (`:81-84,123-137`), so crop sale pricing is genuine rather than notice-only. [[lat.md/events-markets#Markets and prices]]
- `settle_elevator` uses the same quote path and ignores caller prices; a docked lot still settles for less total cash because its harvested quantity was reduced (`crop-completion.ts:1103-1108`). [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **F-05:** for a docked but `'US No. 1'` lot, `explicitGrade && !discountGrade` is true (`market-sale-paths.ts:164-171`), so `premiumSignalled` is true and the final price is `max(dockedBookValue, fullMarketQuote)` (`:172-180`). A high market quote silently restores the undocked price; the agent's bruise-avoidance edge becomes unreliable.
- **F-04:** book value is docked twice (value and quantity), so NAV haircuts overstate the loss realized in cash; no dockage line item is returned for reconciliation.
- The market floor also applies to caller-declared grades with zero canonical discount, so an agent cannot express "this lot is bruised" through the grade channel.

## How to fix

1. Replace `explicitGrade && !discountGrade` with a strict positive premium signal (`settledValueFactor > 1`, `qualityIndex > 1`, or explicit per-unit above market), or persist stone dockage as a canonical grade discount.
2. Apply dockage once and echo `stoneDockageCents` in the sale result and observation. [[lat.md/enterprise-economics#Chains and sale paths]]
3. Add a seed-1 test that a stony root-crop lot's realized per-unit cash is strictly below a clean lot's on the same day.

## Evidence

`src/farmbench/engine/market-sale-paths.ts:22-37,61-69,109-194`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-160`; `src/farmbench/engine/crop-completion.ts:1087-1108`. [[lat.md/marketing-channels#Elevator and freight]] Probe unavailable (shared-mount EIO), see folder README.
