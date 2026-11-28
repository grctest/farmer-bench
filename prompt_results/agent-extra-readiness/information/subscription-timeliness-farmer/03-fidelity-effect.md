# Stage 3 — Fidelity effect

`subscriptionNoiseMultiplier` / `adviceSubscriptionMultiplier` tighten a real reading, not just metadata. **Works.** [runtime-probed] [source-verified]

- Probe: `subscriptionNoiseMultiplier(undefined, day10) = 1`; with `market_news` active `= 0.65`. [runtime-probed]
- `get_advice` uses coverage-scoped `adviceSubscriptionMultiplier(records, source.kind, current, source.id)` (`info-advice.ts:436-441`), folds it into `fidelityMultiplier` (`:445-454`), which scales the actual noise draw (`:465-481`) and narrows the published band (`info-network.ts:335-344`).
- Uncovered kinds keep fidelity 1 (`info-subscriptions.ts:245-280`) — an unrelated bundle grants no fidelity.
- Verdict: suspected "metadata-only" seam is fixed.
