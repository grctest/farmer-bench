# Stage 5 — Cull path

**Question.** Is `sellLivestock` a real sale for a live cull with `saleGateForHerd` enforcing eligibility? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sellLivestock` (`registry-livestock.ts:2151`) calls `liveHeadSaleGateBlock` (`:2252`; helper `:2082-2148`) -> `livestockSaleGate` (`livestock-sale-gate.ts:274`) -> `saleGateForHerd` (`livestock-cohorts.ts:1493`, called at `livestock-sale-gate.ts:360`).
- `[SV]` `livestockSaleGate` blocks dead individuals (`:380-397`, code `DEADSTOCK_NOT_SALEABLE`) and `saleGateForHerd` repeats the check for scoped ids (`livestock-cohorts.ts:1525-1537`). Both run before cash at `registry-livestock.ts:2344-2363`.
- `[SV]` The second cull outlet `cull_livestock` (`animal-care.ts:855-960`) also uses `liveHeadSaleGateBlock` at `:899-901`, so deadstock is rejected there too.

No defect.
