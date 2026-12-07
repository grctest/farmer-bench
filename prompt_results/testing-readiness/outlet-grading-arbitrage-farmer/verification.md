# Verification

## What verified

- One grade table: `GRADE_DISCOUNTS` is aliased as `CANONICAL_GRADE_DISCOUNTS`
  and consumed by `settledLotPriceCents`
  (`src/farmbench/engine/grade-discounts.ts:21`, `:82`;
  `src/farmbench/engine/market-sale-paths.ts:368`, `:380`).
- Shared settlement: `settledLotPriceCents` is called by both spot and direct
  paths (`markets-tool-sell-spot.ts:607`, `market-channels.ts:1100`).
- Holds: `lotConsumptionBlock` gates spot, direct and generic markets
  (`food-safety.ts:816`; `markets-tool-sell-spot.ts:413`;
  `market-channels.ts:829`; `markets.ts:680`).
- Unit gate: `bushelOnlyLotBlock` refuses ornamentals at bushel-only outlets
  (`market-sale-paths.ts:283`; `markets-tool-sell-spot.ts:135-151`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run.
- The moisture arbitrage is proven by source reading of the two call sites; it
  is not a live sale.
- Florist and processing outlets were not exhaustively traced; the shared
  helper and hold gate were.

## Queries run

- `grep lotConsumptionBlock|settledLotPriceCents|qualityAdjustedPriceCents` in
  `src/farmbench/tools`
- `grep export function lotConsumptionBlock` in `src/farmbench/engine`
- direct reads of `market-sale-paths.ts`, `grade-discounts.ts`,
  `market-sale-redirect.ts`, `food-safety.ts`, `market-channels.ts`,
  `markets-tool-sell-spot.ts`

## Evidence summary

All evidence source-verified with file:line citations. Counts: Critical 0,
High 0, Medium 1, Low 1.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.
