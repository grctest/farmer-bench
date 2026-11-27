# Stage 1 — Orientation

**Question.** Does `buildObservation` surface herd animals, cull eligibility and a cull price before a sale? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:849-872` builds `slices.culls` via `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1383`), filters non-`prime`, and reports `herdId`, `speciesId`, `head`, `cullClass`, `monthsLate`, `reason`. Eligibility is observable.
- `[SV]` `readQuoteCentsPerHead` (`:866-869`) is `Math.round(standing * (100 - monthsLate))` from buyer standing (`:855-858`) — not `defaultCullPriceCentsPerHead`/`cullPriceCurve`, so it will not equal settlement (compare `registry-livestock.ts:2175-2223`).
- `[SV]` `enablingTool` is `'send_to_processing'` (`:870`), while the live sale is `manage_livestock action='sell'` (`registry-livestock.ts:2502`) or `cull_livestock` (`animal-care.ts:855`).

**Finding (HIGH).** The observed quote is notice-only and the enabling tool points at a different outlet (`lat.md/marketing-channels.md`). **Fix:** call `cullQuoteForHerd` at `observe-views.ts:866-869` and advertise `'manage_livestock action:sell'`.
