# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** Forecasts and alerts feed real work-order gates, not only messages.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Forecast grounded in the seeded weather engine | `registry/info-advice.ts#weatherAdviceGround:104-150`; `forecastWeatherWithConfidence` | source-verified |
| Frost read blocks harvest | `registry-work-orders.ts:676-707` (`FROST_RISK`, enablingTool `get_advice`); `frostHarvestGate` (`weather.ts`) |
| Storm signal blocks work | `:603-650` (`LIGHTNING_WINDOW`) |
| Heat signal is advisory only | `:631-635` (`advisoryOnly`, `heatRisk`) | source-verified |
| Multiplier chain applied | `:552-565` (`sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier * adjustedRiskRate`) | source-verified |
| Low-quality forecast degrades precision | noise scales with `fidelityMultiplier`, staleness (`:565-590`) | source-verified |
| A paid forecast does not override actual weather | the work-window gate runs on state after advice gates (`:650-675`) | source-verified |

## Trace

`get_advice(topic=frost)` -> forecast min temp -> advice read persisted -> `registry-work-orders` harvest -> frost gate -> FROST_RISK. Storm: delivered signal + signalRef -> LIGHTNING_WINDOW.

## Notes

- Heat is the only weather topic with no gate (PW-01).
