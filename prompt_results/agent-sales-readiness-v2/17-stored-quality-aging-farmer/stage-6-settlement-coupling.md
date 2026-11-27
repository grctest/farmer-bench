# Stage 6 — Settlement coupling

Check: Does the elevator price use the regraded value, not the original harvest grade?

## What works

Yes: `sell_spot` passes `lot.grade` (the current, regraded label) into `settledLotPriceCents` (`markets-tool-sell-spot.ts:551-553`), which calls `qualityAdjustedPriceCents` (`market-sale-paths.ts:215-218`). `spotQuoteForLot` independently reads `effectiveGradeForLot(lot)` (`markets.ts:742,777`), and `sellSpotLot` uses that quote as settlement authority (`:838-856`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

The lot's `valueCents` is also rescaled by nightly shrink (`market-system.ts:448-451`) and the payable price is `min(bookedValue, gradedQuote)` (`market-sale-paths.ts:270-281`), so aging moves cash through two channels that are not separated on the receipt.

## How to fix

Add named receipt lines for `gradeHaircutCents` and `storageShrinkCents` so the agent can attribute a price change correctly.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
