# Stage 6 - Timing decision

Question: can the agent observe a pulse and place a sale whose realized close is the engine quote, not a passed-in number?

## Verdict

Fully functional. The agent reads the published close and profile through `get_market_prices`, sells through `sell_spot`, and the tool prices the lot from the engine quote (`marketPrice` -> `spotQuoteForLot` -> `settledLotPriceCents`) with no price argument of its own.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Observe the pulse | `get_market_prices` (`observe.ts:886-895`) returns closes, profiles and lastClose | source-verified | Pass |
| Sale tool | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` `sell_spot` | source-verified | Pass |
| Quote from market state | `markets.ts:262-268` (`marketPrice(state.market ?? createMarketState(), marketCropId)`) | source-verified | Pass |
| Engine-authored settlement | `spotQuoteForLot` (`markets.ts:852-935`) and `settledLotPriceCents` (`market-sale-paths.ts:474+`) | source-verified | Pass |
| Same quote observable before sale | The quote helper is shared by settlement and the quote/market standing reads | source-verified | Pass |
| Pulse reaches the sale price | Sale reads `pricesCents`, which `stepMarketPrices` writes with the seasonal target | source-verified | Pass |
| Timing within a day | Prices close when the evening phase ends (`completedClock`), so a sale during day D uses the close from day D-1's evening - the latest realized close. No path sells at day D's close before it exists | source-verified | Documented timing, not a mismatch |

## Trace

The agent can watch `pricesCents` move along the seasonal path, compare a crop's current close with its profile peak days, and choose a day to sell. `sell_spot` resolves the crop's current market price from persisted state and passes it through the one settlement chain; the caller cannot supply the price. Because the evening close is written at the end of the evening phase, the realized close the agent sells against is always a completed one - the tool and the observation read the same `pricesCents`, so there is no read/settle mismatch.

## Findings

None at this stage.
