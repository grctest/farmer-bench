# Stage 6 — Public sale

Check: Call the spot-sale tool; confirm the engine-derived quality price is authoritative.

## What works

`sell_spot` (`tools/registry/markets-tool-sell-spot.ts:99-109`, exposed at `tools/registry/markets.ts:94,217`) derives its price from `counterpartySalePriceCents` (`:206-215`), rejects caller price keys with `CALLER_PRICING_IGNORED` (`:187-199`), and prices the lot through `settledLotPriceCents` (`:522-557`) with `lot.valueCentsPerUnit`/`settledValueFactor` as cost-basis inputs only. `sellSpotLot` re-derives `spotQuoteForLot` and caps any caller price at 2x the authoritative quote (`markets.ts:838-856`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

A booked `valueCentsPerUnit` can be *below* the graded quote (payable price = min of the two, `market-sale-paths.ts:265-281`), so an agent must not treat harvest book value as a minimum price. `priceCents` remains in the published `sell_spot` fallback key set.

## How to fix

Publish the min-of-two rule in the observation, and remove the misleading fallback key.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
