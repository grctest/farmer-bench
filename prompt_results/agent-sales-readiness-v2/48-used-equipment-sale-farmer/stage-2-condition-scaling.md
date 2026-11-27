# Stage 2 — Condition scaling

**Question.** Do `resaleValueAtCondition` and `fullConditionValueCents` actually move the quote? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `assetFullConditionValueCents` (`src/farmbench/engine/machinery.ts:386-392`) uses a stamped `fullConditionValueCents`/`fullResaleValueCents` basis, else divides booked resale by condition; `fullConditionValueCents` wraps it at `:395-397`; `resaleValueAtCondition` multiplies the basis by condition/100 (`:400-412`).
- `[SV]` Live chain: `realisticResaleValueCents` (`:477-491`) calls `resaleValueAtCondition` (`:484`) with age/hours haircut; `machineSaleQuoteCents` (`:1511`) feeds `sell_machine` at `registry/machinery.ts:1543`; the result also echoes `conditionAppliedCents` at `:1615-1618`.
- `[SV]` `withRecomputedResale` (`:453-466`) stamps the basis and recomputes `resaleValueCents` on every condition write; live callers include `machinery.ts:244,366`, `machinery-system.ts:1698`, `infrastructure-assets.ts:897`, `crop-completion.ts:2486`, `machinery-configure.ts:558`.

No advisory-only defect.
