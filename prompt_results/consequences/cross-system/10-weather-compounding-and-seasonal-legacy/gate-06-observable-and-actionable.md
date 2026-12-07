# Gate 6 — Observable and actionable

**Verdict: pass.**

Cause, ids, deadline and an enabling action are disclosed; forecasts stay advisory.

| Field | Trace |
|---|---|
| Public tool/action and schema | read/status tools; work-order tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `#pestForecastAlerts`, `#perennialPaybackAlerts`, `#deepCompactionCarryoverAlerts` |
| Scheduler/Night caller | observation built from persisted state |
| Persisted state | alerts/projections derived, not mutated |
| Observation/alert | pest forecast, perennial payback, drainage/burst notices, work-window gates |
| Recovery action | the named enabling tool (e.g. drainage/repair/replant) |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`, `#forecastIntervalCoverage` |
| Evidence class | source-verified |

Notes: forecast functions are pure projections; they do not write production,
health, inventory, quality or cash. `forecastIntervalCoverage` is consumed by
`marketing-plan.ts` for planning, not settlement.
