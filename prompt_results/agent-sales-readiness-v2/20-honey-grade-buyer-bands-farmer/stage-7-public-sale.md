# Stage 7 — Public sale

Design intent: call the honey sale tool and confirm the engine-derived quote with caller prices rejected.

Current source: the dispatcher tool is `sell_product` (`tools/registry/markets.ts:654`); internal helper `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`). Caller grade/standing/price inputs are ignored and echoed in `ignoredArgs` (`:365-380`). `baseRevenueCents` is composed from catalog base price × certification/welfare/honey gate (`honeyGate?.priceMultiplier`, `:979`) × product quality (`:980`) × housing (`:981`), with grade multiplier applied at `:511` — no caller price enters.

Verdict: **works.** Residual F20-04 (Low): the result reports catalog `priceCentsPerUnit` (`:1218`) and separate multipliers (`:1238-1246`), not an effective unit price. Fix: add `effectiveUnitPriceCents`. [source-verified]
