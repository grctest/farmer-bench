# Stage 8 — Evidence (fixed seed)

Fixed-seed probes confirm fidelity, lag and fee effects; full dispatcher A/B not executed. [runtime-probed]

- Probe seed `'1'`, day 10: `subscriptionNoiseMultiplier` 1 → 0.65; `advisedLagDays('market_analyst')` 1 → 0; `advisedVisitCostCents('market_analyst')` 50,000 → 0. [runtime-probed]
- Live-caller chains: `info-advice.ts:436-454` (fidelity), `:424-429,464,497,532-543` (lag), `:361-366,512-531` (cost), `market-advice.ts:287-315` (delivery). [source-verified]
- No committed 365-day dispatcher A/B in this re-audit: Bun absent, no live provider authorized. [source-verified] [committed-artifact]

Verdict: paid fidelity/timeliness land; two scope/telemetry gaps remain.
