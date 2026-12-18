# Stage 4 — Decision reach

Question: do `sensorKindsForFocus` and the station's readings change at least one real decision (work-window, forecast-skill audit, scouting or irrigation timing), not just a prettier prompt string?

**Stage verdict: Pass (fully functional).** The station changes several real, settlement-adjacent decisions through provider-visible tools.

## Complete trace

| Trace item | Current-source detail | Class |
|---|---|---|
| Focus mapping | `sensorKindsForFocus(focus)` (`info-sensors.ts:223-234`) returns `['weather_station','soil_probe','field_sensor']` for `moisture`, `['soil_probe']` for `nutrient`, `['field_sensor']` for pest/weed/stand. Consumed by `scoutingSensorMultiplier` (`:237-249`). | source-verified |
| Live caller of the helper | `scoutingSensorMultiplier` is imported and called in `field-work.ts:49,848` for `pest` focus; the moisture branch is additionally realized by the inline list in `scout_field_visit` (`info-economy.ts:679-688`, `['weather_station','soil_probe']`). | source-verified |
| Scouting decision | `scout_field_visit` computes `sensorMultiplier` from the station and folds it into the scouting record's `noiseMultiplier`, which perturbs the observed moisture/pressure values and changes the treatment decision for pest/weed (`info-economy.ts:694-757`). Real tool, real noisy read. | source-verified |
| Irrigation-timing decision | `schedule_irrigation` (`crop-animal-expansion.ts:294-343`) calls `sensorIrrigationAdvice` (`sensor-irrigation.ts:239-268`), whose noise comes from `moistureNoiseMultiplier` including `weather_station` (`:198-201`) and drift/accuracy (`:215-233`). The advice sets `advisedMm`, which gates a real `irrigate` work order via `assertIrrigationOrderGates` (`:325-333`). | source-verified |
| Weather-advice decision | `get_advice` weather topics multiply fidelity by `weatherSensorMultiplier` (`info-advice.ts:545-569`); the published value/error band and `publishedForecast` are the agent's work-window/planting input. | source-verified |
| Forecast tool decision | `get_weather_forecast` tightens the p10/p50/p90 bands by `weatherSensorMultiplier` (`observe.ts:540-572`) — a decision input, not a prompt string. | source-verified |
| Imagery decision | `orderImagery` tightens vigour/moisture/nitrogen noise by the station (`imagery.ts:171-194`). | source-verified |
| Prompt view | `buildDayPrompt` (`providers/prompt.ts:497`) rebuilds the same `Observation` that `get_observation` publishes (`:527-540`), so forecast bands/alerts reach the agent's window; the station's effect is through those tools, not a cosmetic prompt rewrite. | source-verified |
| Forecast-skill audit | `submit_forecast`/`get_forecast_calibration` (`info-economy.ts:1188-1406`) score submitted intervals against realized weather; their inputs come from the tightened `get_weather_forecast` bands, so the station improves the agent's ability to submit calibrated intervals. | source-verified |
| Scheduler / Night caller | Irrigation timer in `runNightAutomations` proposes passes from moisture below rule thresholds; drift accrues on Night (`machinery-system.ts:682`), degrading the irrigation advice the agent sees. | source-verified |
| Persisted state & invariants | Advice reads, forecasts, irrigation work orders and scouting history all persist as bounded state and pass their invariants; exact moisture is never persisted/published. | source-verified |
| Ledger / NAV | Decisions feed work orders and sales, which settle through existing engine paths; the station itself adds no second money authority. | source-verified |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `scout_field_visit`, `schedule_irrigation`, `get_advice`, `get_weather_forecast`, `orderImagery` are all provider-visible. |
| Reachable | Pass | No special prerequisite to benefit; cash/hours/field gates are explicit. |
| Executed | Pass | Each consumer calls a real multiplier/advice helper on live state. |
| Effective | Pass | Noisy reads and `advisedMm` change; work orders are gated by the advice. |
| Observable/recoverable | Pass | Reads carry confidence/bands; `NO_IRRIGATION_NEEDED`, drill-down advice data, and enabling tools are disclosed. |
| Settled/durable | Pass | Decisions persist through work orders and forecast records; no hidden truth leaks. |
| Repeatable/economical | Technical Pass / economic not verified | Advice is re-derived per call; no measured value-of-information or 365-day run. |

## Exact source symbols

`src/farmbench/engine/info-sensors.ts#sensorKindsForFocus`, `#scoutingSensorMultiplier`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`scout_field_visit`), `#informationNetworkSnapshot`; `src/farmbench/tools/registry/field-work.ts` (`scoutingSensorMultiplier` call); `src/farmbench/tools/registry/crop-animal-expansion.ts` (`schedule_irrigation`); `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#moistureNoiseMultiplier`; `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/observe.ts#get_weather_forecast`, `src/farmbench/engine/imagery.ts#orderImagery`; `src/farmbench/providers/prompt.ts#buildDayPrompt`.
