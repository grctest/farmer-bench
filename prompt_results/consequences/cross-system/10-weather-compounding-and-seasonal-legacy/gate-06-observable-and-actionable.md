# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`, `#observationDelta`; alerts `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `#environmentalReadinessAlerts`, `#deepCompactionCarryoverAlerts`.
- Forecasts are advisory and labelled: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`, `#forecastIntervalCoverage`; `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` with `FORECAST_UNCERTAINTY_LABEL`.
- Work-window alerts: `src/farmbench/engine/work-windows.ts#workWindowAlerts`; refusal codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK` with an enabling tool.
- Events publish stages with lead time (`src/farmbench/engine/events.ts#stageForTick`; `src/farmbench/engine/events-breadth.ts#eventStage` at 25%/10% of duration).
- Enabling tools resolve against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
