# Stage 6 — Sale call

**Question.** Caller price rejected, engine quote authoritative? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sellLivestock` parses caller `priceCentsPerHead`/`priceCentsPerKg` only into `ignoredArgs` (`registry-livestock.ts:2161-2174`); commission/shrink marks likewise ignored (`:2234-2245`).
- `[SV]` Price comes from `defaultCullPriceCentsPerHead` (`:2175`), `cullPriceCurve` (`:2211-2215`) and the spent-hen catalog floor (`:2218-2223`).
- `[SV]` `cull_livestock` also ignores caller cull prices (`animal-care.ts:918-927`) and uses the engine default (`:929-937`).

No pricing-authority defect; the two outlets still differ in class curve and reputation (see folder 45, F-02).
