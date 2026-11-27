# Stage 1 — Orientation

**Question.** Does `buildObservation` surface saleable young-stock animals and their catalog product ids? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts` contains no young-stock-specific sales slice; the sales views are `slices.culls` (`:849-872`), `slices.disposal` (`:874-905`), `slices.auctions` (`:787-847`) and `slices.assetSales` (`:1115-1155`). Inventory lots carry `productId`, which is what `sellLivestockProduct` reads (`registry-livestock-sales.ts:389`).
- `[SV]` The generic `sell_product` fallback schema admits `product`, `product_id`, `qty`, `quantity`, `channel` (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_product`), so an agent can name `beef-calf` or `piglet`.
- `[SV]` No observation field distinguishes a `piglet` lot as unsellable; the rejection happens only at the sale call (`registry-livestock-sales.ts:409-418`).

**Finding (LOW).** Observation does not pre-flag catalogued-but-unmapped products. **Fix:** join `speciesIdsForLivestockProduct` (`registry-livestock-sales.ts:132-145`) into the inventory slice and mark `saleable:false` for unmapped ids.
