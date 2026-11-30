# Gate 06 — Observable and actionable

BuildObservation, forecast intervals, work-window gates, and events disclose cause, ids, deadline, and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Status build | observation reads engine truth | src/farmbench/engine/observe.ts#buildObservation |
| Delta view | changes disclosed as deltas | src/farmbench/engine/observe.ts#observationDelta |
| Enabling tool | alerts name resolving action | src/farmbench/engine/observe-alerts.ts#noticeEnablingTool |
| Named deadlines | frost and replant deadlines named | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Forecast skill | confidence intervals stay advisory | src/farmbench/engine/weather.ts#forecastWeatherWithConfidence |
| Interval coverage | coverage scored, never mutated | src/farmbench/engine/weather.ts#forecastIntervalCoverage |
| Work window | trafficability gate disclosed | src/farmbench/engine/work-windows.ts#assessWorkWindow |
| Pest forecast | pressure alerts name fields | src/farmbench/engine/observe-alerts.ts#pestForecastAlerts |
| Perennial alerts | block payback alerts name blocks | src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts |
| Read tools | domain reads mirror engine basis | src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries |

Verdict: Pass

Evidence class: source-verified
