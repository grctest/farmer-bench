# Findings and fixes — the paid-information-portfolio farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** one `infoEconomyToolEntries` registry view with state-bound, catalog-priced `buy_sensor`/`subscribe`; fidelity centralized (`info-sensors.ts`, `info-subscriptions.ts`, `info-network.ts`); strip-trial CI and state-bound variety decision wired into Night settlement (`settleStripTrialsNight`).

## Still open

### F110-01 — High — information edge has no settled payoff

**source-verified.** Fidelity multipliers tighten observations, but `record_marketing_plan` (`tools/registry/info-economy.ts:962`, verified) only records a plan graded against acres; `submit_forecast` never changes farm physics and `get_forecast_calibration`/`get_trial_results` only report skill/CI. No handler consumes a purchased fidelity multiplier into a state-priced sale-timing or input decision, so buying information changes the view, not a settled outcome.

**Fix (exact symbol):** add a decision tool (e.g. `apply_market_information`) in `src/farmbench/tools/registry/info-economy.ts` that reads the fidelity multipliers and posts one bounded, state-priced sale-timing/input change to the ledgers.

**Positive regression:** buy a market terminal + weather subscription, submit an informed plan; assert a state-derived price/timing change and one ledger post; **Negative regression:** same farm with no purchases; assert no priced decision change attributable to information (neutral).

