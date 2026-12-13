# Stage 3 - Forecast skill

A submitted forecast must be scored against realised weather or price with a published horizon.

## Trace

- **Exposed.** Forecast tools (`submit_forecast`/`get_forecast_calibration`) in the info-economy registry.
- **Reachable.** A forecast requires a topic the engine supports, a value and the current date; it is recorded against the run seed and clock.
- **Executed.** Each forecast carries its submission date and horizon; `resolvedForecastOutcomes(state.forecasts)` resolves it once the horizon has passed, comparing the submitted value with the realised engine value (weather or market) and producing an accuracy outcome.
- **Effective.** The outcome is persisted and published; advice and status reads show `outcomeToDate`. A forecast cannot change the realised value it is scored against.
- **Observable.** Observation `infoView` lists pending advice with due dates and resolved outcomes; expiry/staleness shows an enabling tool.
- **Settled.** No cash for a forecast itself; any advice-driven marketing decision settles through the normal sale path.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Submit | forecast tool | info-economy handler | forecast row | `state.forecasts` | [[src/farmbench/tools/registry/info-economy.ts]] | source-verified |
| Resolve | - | `resolvedForecastOutcomes` | outcome | forecasts | [[src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes]] | source-verified |
| Horizon | - | forecast record | - | forecasts | [[src/farmbench/engine/info-state.ts]] | source-verified |

## Result

**Fully functional.** Forecasts are scored against realised state on a published horizon. Not runtime-probed.
