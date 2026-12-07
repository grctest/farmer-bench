# Stage 1 - Orientation

Do observation and channel reads expose headline premiums, standing, remaining capacity and gate status?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Channel read tool | `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:274-348`) | source-verified |
| Standing read | `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:385-407`) | source-verified |
| Observation | sales slices (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) include channel pairing | source-verified |
| Headline premium | `channel.price_premium_pct` in the channel row (`quotes.ts:330`) | source-verified |
| Standing | `directSales` and `counterpartyStanding` in `get_market_standing` (`market-channels.ts:401-404`) | source-verified |
| Remaining capacity | `quotes.ts:335` | source-verified |
| Gate status | `quotes.ts:318-328` | source-verified |
| Effective premium correctness | **no** - adds `defaults` count (`quotes.ts:331`, F38-01) | source-verified |
| Capacity freshness | **no** - ignores day reset (`quotes.ts:289-335`, F38-04) | source-verified |
| Gate parity with sale | **no** - status check vs `activeCertifications` (F38-02) | source-verified |

## Trace

`get_market_channels` maps every catalog channel to `{ ...channel, effectivePremiumPct, soldToday, saleUnit, counterKey, remainingCapacity, gateSatisfied, enablingTool }`. It uses the same `directSalesCounterKey` as the sale writer, which is the strongest part of the read path. The premium, capacity-window and gate computations diverge from settlement as noted.

## Result

Partial. All four concepts are exposed, but three of them are computed differently from the live sale path.
