# Stage 7 - Caller-price rejection

Question: is a caller-supplied shocked price rejected in favour of the engine-derived quote?

## Verdict

Fully functional. The shock multiplier and rationing are engine-derived from persisted records, and the purchase/sale tools reject or ignore caller price inputs.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Input order prices from engine | `input-market.ts#placeInputOrder` resolves the catalog price, shock multiplier and standing; caller stock is echoed as `ignoredArgs` (681-682) | source-verified | Pass |
| Input quote is a pure projection | `market-input-quote.ts` mutates nothing and derives all terms from state | source-verified | Pass |
| Spot sale rejects caller price | `markets-tool-sell-spot.ts:249-260` (`CALLER_PRICING_IGNORED`) | source-verified | Pass |
| Engine refuses caller settlement | `markets.ts#sellSpotLot:1015-1038` | source-verified | Pass |
| Shock records not caller-writable | Records are written only by `advanceSupplyShocks`/`createSupplyShockRecord` from catalog definitions | source-verified | Pass |
| Arming is catalog-bounded | No tool accepts a shock multiplier, category or magnitude | source-verified | Pass |

## Trace

The multiplier and rationing cap are read from persisted shock records created by the engine from catalog definitions. The agent cannot supply a price, multiplier or category: input orders echo caller stock as ignored, spot sales reject price arguments, and `sellSpotLot` overrides non-state-derived prices. The only shock-related input the agent has is indirect (buying during a shock).

## Findings

None at this stage.
