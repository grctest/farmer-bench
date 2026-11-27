# Stage 4 — Standstill gate

**Question.** Does `saleGateForHerd` block an ineligible cull or merely advise? **Verdict: REAL BLOCK.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `saleGateForHerd` (`livestock-cohorts.ts:1493-1545+`) returns `allowed:false` with `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `DEADSTOCK_NOT_SALEABLE`; dead scoped ids checked first (`:1525-1537`).
- `[SV]` Chain: `sellLivestock` -> `liveHeadSaleGateBlock` (`registry-livestock.ts:2252`; helper `:2082-2148`) -> `livestockSaleGate` (`livestock-sale-gate.ts:274`) -> `saleGateForHerd` (`:360-378`). `cull_livestock` uses same gate (`animal-care.ts:899-901`).
- `[SV]` All blocks (standstill `:304-318`, quarantine `:319-328`, radius/control-zone `:329-358`, withdrawal `:360-378`, deadstock `:380-397`) return before ledger posting at `registry-livestock.ts:2344-2363`.
- `[SV]` Second caller in milk handler (`registry-livestock.ts:1265-1273`) confirms it is not dead code.

**Finding (LOW).** `slices.culls` (`observe-views.ts:859-871`) has no gate fields, so blocks are discovered only by attempting the sale. **Fix:** add `gateCode`/`daysRemaining` from `liveHeadSaleGateBlock` to the slice.
