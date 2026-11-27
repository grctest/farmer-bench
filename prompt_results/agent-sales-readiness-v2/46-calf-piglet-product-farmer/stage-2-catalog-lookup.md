# Stage 2 — Catalog lookup

**Question.** Are `beef-calf` and a piglet row present in `livestock.json`? **Verdict: BOTH PRESENT — prompt premise stale.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/catalog/data/products/livestock.json` contains `beef-calf` (`base_price.amount_cents: 150000`, unit `head`, supplier `breeding_stock`) and `piglet` (`5000` cents/head, notes "Provisional weaned piglet; young-stock sale counterpart to beef-calf").
- `[SV]` Both rows are category `livestock`, so `sellLivestockProduct` will find them at `registry-livestock-sales.ts:403-408` (`UNKNOWN_ID` is not the failure mode).
- `[SV]` `lat.md/catalog-domains.md#Products, markets, and finance` documents catalog loading; the earlier "no piglet product" premise came from an older audit sweep and is not true of current source.

No missing-row finding. The coverage gap is in species mapping (stage 3).
