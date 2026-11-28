# Stage 6 — Bias and conflict

Bias/conflict/quality helpers only adjust fidelity and opinion; they do not leak a ground-truth value. **Works.** [source-verified] [runtime-probed]

- `adviceBiasScore = clamp(accuracy - bias, 0..1)`, `adviceConflictDiscount = sellsRecommendation ? 0.9 : 1`, `adviceQualityMultiplier` folds both to a 0.15..1 multiplier — `src/farmbench/engine/info-network.ts:356-384`.
- Live callers: `info-advice.ts:451` folds `adviceQualityMultiplier` into `fidelityMultiplier`; `src/farmbench/engine/quote.ts:71` uses it for quote fidelity. Both are live, not dead helpers. [source-verified]
- Published bias/conflict in `get_advice` output are the source's declared parameters (`info-advice.ts:611-613`), not a hidden value.
- Design intent: `lat.md/information-programs.md#Advice and rumours`. [committed-artifact]

Verdict: helpers are live and leak-free on this lens.
