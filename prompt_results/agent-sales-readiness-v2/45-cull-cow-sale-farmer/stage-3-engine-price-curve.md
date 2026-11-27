# Stage 3 — Engine price curve

**Question.** Do `defaultCullPriceCentsPerHead` and `cullPriceCurve` drive the settled quote? **Verdict: WORKS in `sellLivestock`; DIVERGES in `cull_livestock`.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `defaultCullPriceCentsPerHead` (`livestock-breeding.ts:140-158`) uses weight/price/condition defaults; `cullPriceCurve` (`livestock-ration.ts:1228-1263`) applies class multiplier x lateness slide (`:1245-1254`).
- `[SV]` Live callers: `registry-livestock.ts:2038,2048,2175,2211`; `src/farmbench/tools/registry/quotes.ts:530`; `src/farmbench/tools/registry/animal-care.ts:929`. No dead export.
- `[SV]` In `sellLivestock` the engine quote is authoritative (`:2211-2223`); caller `priceCentsPerHead`/`priceCentsPerKg` are only echoed in `ignoredArgs` (`:2161-2174`).
- `[SV]` `cull_livestock` (`animal-care.ts:929-947`) uses the default price only — no class curve and no reputation — while reporting a `cullClass` advisory (`:862`).

**Finding (HIGH).** Two live outlets price the same animal differently. **Fix:** route `cull_livestock` through `cullQuoteForHerd` and the shared settlement helper, or retire one outlet.
