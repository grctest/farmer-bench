# Stage 6 — Public sale

Question: invoke the livestock/egg sale tool; is the engine-derived quote used and are caller
prices rejected?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Handler | `registry-livestock-sales.ts#sellLivestockProduct` (401) | The egg sale path. | source-verified |
| Tool route | `market-channels.ts:924` | Livestock-product channel invokes the handler. | source-verified |
| Price rejection | `registry-livestock-sales.ts:435-447` | Any `PRODUCT_PRICE_ARGS` key returns `INVALID_SALE`. | source-verified |
| Ignored egg args | `registry-livestock-sales.ts:422-423` | `eggPremium`, `eggPremiumPct` are reported ignored. | source-verified |
| Quote | catalog base price (`registry-livestock-sales.ts:1102-1109`) | Engine-derived. | source-verified |

## Trace

The sale prices from the catalog and state multipliers. A caller cannot name a price and cannot
upgrade the housing premium by argument; both are rejected or ignored and echoed.

## Verdict: Functional
