# Stage 4 — Condition baseline

**Question.** Do `fullConditionValueCents` and `USED_MACHINE_CONDITION` stay stable as hours accrue? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `USED_MACHINE_CONDITION = 58` (`machinery.ts:512`) is the used-market arrival condition; `assetFullConditionValueCents` (`:386-392`) reads a stamped `fullConditionValueCents`/`fullResaleValueCents` first and only derives from `resaleValueCents/condition` as fallback.
- `[SV]` `withRecomputedResale` (`:453-466`) explicitly re-stamps `fullConditionValueCents: fullCondition` while recomputing `resaleValueCents`, so hours/condition changes do not drift the basis.
- `[SV]` Live callers of `fullConditionValueCents`: `machinery.ts:459,1528`, `src/farmbench/engine/shop.ts:271`, `registry/machinery.ts:1614`, `machinery-auction.ts:185`, `quotes.ts:499`, `non-crop-insurance.ts:521`.

No defect.
