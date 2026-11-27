# Stage 5 — Repair effect

**Question.** Does a repair improve condition and condition-scaled resale in live state? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `machinery.ts:366` builds a repaired machine through `withRecomputedResale(machine, machine.condition + conditionGain)`; `shop.ts:271` prices the repair from `fullConditionValueCents(machine)`; `machinery-configure.ts:558` stamps the same write.
- `[SV]` Other condition writers route through the same helper: `machinery.ts:244` (wear), `machinery-system.ts:1698`, `infrastructure-assets.ts:897`, `crop-completion.ts:2486`.
- `[SV]` Because `withRecomputedResale` preserves the basis and recomputes `resaleValueCents`, the repair gain lands in the live field that scoring sums.

No defect. This refutes the "repairs never compound NAV" suspicion.
