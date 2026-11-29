# Findings and fixes — paid-information-portfolio farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F110-01 | High | 5 | The information portfolio has no priced-decision payoff through the public surface. Fidelity multipliers tighten observations (`info-sensors.ts#sensorNoiseMultiplier`, `info-subscriptions.ts#subscriptionNoiseMultiplier`, `info-network.ts#adviceQualityMultiplier`), but the value-of-information tools are read-only: `get_marketing_plan` only grades plan coherence against acres, `get_forecast_calibration`/`get_trial_results` report skill/CI, and `submit_forecast` explicitly never changes farm physics. No handler consumes a purchased fidelity multiplier into a state-priced sale-timing or input decision, so buying information changes the view but not a settled economic outcome. | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries:256`; `get_marketing_plan:1009` (coherence-only); `submit_forecast:1034-1039`; `get_forecast_calibration:1196`; `get_trial_results:912`; `src/farmbench/providers/prompt.ts#buildDayPrompt:350` (observation consumer) | Add a decision tool (e.g. `apply_market_information`/`set_informed_marketing_plan`) that reads the same fidelity multipliers and produces a bounded, state-priced sale-timing or input allocation change posted once to the ledgers; have `record_marketing_plan` consume the improved estimate. | Buy a market terminal + weather subscription, submit an informed plan; assert a state-derived price/timing change and one ledger post distinct from the no-information control. | Same farm with no purchases; assert no priced decision change attributable to information (neutral). |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Single `infoEconomyToolEntries` registry view with `buy_sensor`/`subscribe` state-bound and catalog-priced (`info-economy.ts:256,260,408`, source-verified).
- Fidelity centralized and source-verified (`info-sensors.ts#sensorNoiseMultiplier`, `info-subscriptions.ts#subscriptionNoiseMultiplier`, `info-network.ts#adviceQualityMultiplier`).
- Strip-trial CI and state-bound variety decision wired into Night settlement (`strip-trials.ts#settleStripTrialsNight:320`, source-verified).

## Checked non-findings (no grounded defect)

- Purchases use catalog costs and unique state-bound ids; `sensorResidualCents` ≤ purchase cost (no NAV mint).
- Noise multipliers apply only to active/covered kinds, fields and sources, clamped to `[0.15,1]`.
- Forecasts scored vs replayed weather/market closes with published horizon; no physics mutation.
- Strip trials settle once and cannot be replayed.

## Limits

Source reasoning establishes the read-only VOI seam and the live purchase/fidelity/forecast/trial wiring; it cannot prove a fixed seed makes information purchases pay, or that a dispatcher path reaches a terminal season. Economic verdict: **Not verifiable**.
