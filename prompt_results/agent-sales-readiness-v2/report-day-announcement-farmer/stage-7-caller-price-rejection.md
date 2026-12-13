# Stage 7 - Caller-price rejection

Question: can the agent sell at the engine-derived post-report quote, with any forged caller price rejected?

## Verdict

Fully functional for the sale path.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Post-report quote is readable | `get_market_prices` and `get_input_market` read persisted `pricesCents` | source-verified | Pass |
| Spot tool rejects caller price | `markets-tool-sell-spot.ts:249-260` -> `INVALID_SALE` / `CALLER_PRICING_IGNORED` | source-verified | Pass |
| Engine settlement uses authoritative quote | `markets.ts#sellSpotLot:1015-1038` (caller price settles only when state-derived and not sample grade) | source-verified | Pass |
| Elevator ignores caller price/basis/premium | `settle_elevator` echoes them in `ignoredArgs` | source-verified | Pass |
| No authoritative quote | Throws `UNPRICED_CROP` instead of accepting a caller price (1026-1030) | source-verified | Pass |
| Bid readout is advisory only | `cashBidCents` is a noisy ±2% read around the close (`market-rhythm.ts:268-291`), never a settlement price | source-verified | Pass |

## Trace

After a report Night moves the closes, the agent can read the new quote and sell through any crop channel. Every sale entry either rejects price-like caller arguments outright or routes them through the engine quote; a noisy cash bid exists only as an observation and cannot be passed to settlement. So the realized price of a post-report sale is the engine's post-report quote.

## Findings

None at this stage.
