# Stage 6 — Product sale

Design intent: the public tool must use the engine-derived milk quote and reject caller prices/quality values.

Current source: the dispatcher tool is `sell_product` (`tools/registry/markets.ts:654`); `sellLivestockProduct` is the internal helper (`tools/livestock/registry-livestock-sales.ts:356`) — F18-03 (Low). Caller quality/tank arguments are ignored and echoed in `ignoredArgs` (`:365-380`). Revenue is composed from catalog base price × certification/welfare/honey/product-quality/egg-housing multipliers (`:975-982`) and the persisted milk components/SCC (`:942-972`), with no caller-supplied price.

Verdict: **works.** Fix F18-03: cite `sell_product` in agent docs and report effective unit price in its result. [source-verified]
