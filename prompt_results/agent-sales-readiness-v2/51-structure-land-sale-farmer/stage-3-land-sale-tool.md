# Stage 3 — Land sale tool

**Question.** Is `sell_land` exposed and reachable through the dispatcher? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sell_land` is declared at `src/farmbench/tools/registry/leases.ts:739-744` inside `leasesToolEntries`, registered at `src/farmbench/tools/registry.ts:169`; `src/farmbench/runner/scripted.ts:1263` also scripts it.
- `[SV]` Prerequisites: owned tenure (`:769-775`), lien release (`:754-768`), known parcel (`:748-753`), engine quote `parcelSaleQuoteCents` -> `revaluedLandQuoteCents` (`:826-847`), cost basis (`:849-860`).
- `[SV]` Fallback schema admits `parcelId`/`parcel_id` plus ignored price keys (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_land`).

No exposure defect.
