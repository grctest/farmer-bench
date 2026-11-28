# Stage 6 — Public sale

Design intent: the public egg/livestock sale tool must use the engine quote and reject caller premium values.

Current source: the dispatcher tool is `sell_product` (`tools/registry/markets.ts:654`); the internal helper is `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`). Caller quality/tank inputs are ignored and echoed in `ignoredArgs` (`:365-380`). Revenue is composed from catalog base price × certification, welfare, honey gate, `productQualityMultiplier` (`:192-210` via `gradeMultiplier`), `eggHousingPremium` (`:240-254`) and shell multiplier (`:213-230`) at `:975-982`; no caller price enters.

Verdict: **works.** Residual F19-04 (Low): the result reports catalog `priceCentsPerUnit` (`:1218`) and separate multipliers (`:1238-1246`) instead of an effective unit price. Fix: add `effectiveUnitPriceCents`. [source-verified]
