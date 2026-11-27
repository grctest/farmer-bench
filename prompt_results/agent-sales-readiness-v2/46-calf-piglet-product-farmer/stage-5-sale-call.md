# Stage 5 — Sale call

**Question.** Is `sellLivestockProduct` reachable through the dispatcher and is caller price rejected? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sellLivestockProduct` (`registry-livestock-sales.ts:356`) is invoked by `markets.ts:773` and `market-channels.ts:758`; both tool groups are registered in `src/farmbench/tools/registry.ts:161,164`.
- `[SV]` Any caller price key from `PRODUCT_PRICE_ARGS` (`:175-185`) returns `INVALID_SALE` with reason "product price is catalog-controlled" (`:390-402`); the fallback schema does not admit those keys for `sell_product`.
- `[SV]` The product must be a catalogued `livestock` row (`:403-408`) and pass `isMappedLivestockProduct` (`:409-418`), then gates/residue/traceability (`:589-700`) before pricing.

No pricing-authority defect; the only blocked path is piglet (stage 3).
