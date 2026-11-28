# Owned-sensor-noise farmer — re-audit (current source)

Verdict: **WORKS — 3 findings** (1 medium, 2 low). Buying a sensor debits cash, marks ownership in two state stores, tightens advice and forecast bands, changes the irrigation advice value, and is bucketed into NAV. The suspected "scored but fidelity never reaches advice" seam is fixed. Residual gaps are dual-store/expiry divergence and published-vs-effective noise mismatch.

Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Purchase | [02-purchase.md](02-purchase.md) | Works |
| 3 Ownership state | [03-ownership-state.md](03-ownership-state.md) | Works with divergence |
| 4 Noise tightening | [04-noise-tightening.md](04-noise-tightening.md) | Works |
| 5 Advice fidelity | [05-advice-fidelity.md](05-advice-fidelity.md) | Works |
| 6 Forecast confidence | [06-forecast-confidence.md](06-forecast-confidence.md) | Works |
| 7 NAV scoring | [07-nav-scoring.md](07-nav-scoring.md) | Works |
| 8 Evidence | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Mixed |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/land-water.md#Farm utilities`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/weather.md#Forecasts`; root `README.md`. [committed-artifact]

Harness: no provider; fixed-seed `'1'` inline probes (Bun absent). [source-verified]
