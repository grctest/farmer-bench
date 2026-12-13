# Stage 1 - Orientation

Question: can the agent see active supply shocks and current fuel/fertilizer quotes before committing to a sale?

## Verdict

Fully functional. Active shocks are published on the input-market read with their records, and every product quote carries the applied multiplier and shock ids.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Active shocks on the read | `tools/registry/markets.ts#get_input_market` line 2043 (`activeShocks`) | source-verified | Pass |
| Per-product shock multiplier | `tools/registry/market-input-quote.ts#inputMarketQuote:83` (`supplyShockPriceMultiplier`) and the returned `shockIds` | source-verified | Pass |
| Rationing and substitutes on the quote | `market-input-quote.ts:150` and the returned `rationingPct`/`substituteUsed` | source-verified | Pass |
| Rhythm/event readout | `marketStatus: {rhythm, events}` (`markets.ts:2044-2047`) | source-verified | Pass |
| Shock notices | `SUPPLY_SHOCK_STARTED`/`SUPPLY_SHOCK_EXPIRED` mapped to `get_input_market` (`observe-alerts.ts:3834-3835`) | source-verified | Pass |
| Sale-price effect disclosed | `market-rhythm.ts#supplyShockReadContext` (337-372) publishes `context: 'input-cost'` and `salePriceEffect: 'none'` | source-verified | Pass (honest) |

## Trace

The input-market read lists every active shock record with category, severity, expiry, multiplier, rationing and affected products, and each product quote independently resolves the tightest active multiplier and rationing cap for its category. The read context explicitly labels shocks as input-cost context with no sale-price effect, so an agent is told what the shocks do and do not touch before trading.

## Findings

None at this stage (the absence of output shocks is recorded as SS-1).
