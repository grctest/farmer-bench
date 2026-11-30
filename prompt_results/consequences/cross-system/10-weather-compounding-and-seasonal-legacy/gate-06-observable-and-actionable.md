# Gate 06 — Observable and actionable

Build observation, forecast intervals, work-window alerts, and events disclose cause, severity, affected ids, deadline, and enabling action before irreversible loss; forecasts stay advisory.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation and read tools surface field, weather, and window state | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | Provider-visible slice leads with highest-severity alerts and enabling tools | `src/farmbench/providers/prompt.ts#buildDayPrompt` (committed-artifact: severity-first, deduped, truncation floor) |
| Handler | Dispatcher bounds large results while fronting critical previews | `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS` |
| Engine mutation | First observation row reads the same mutated soil/water/herd truth | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#observationDelta` |
| Scheduler/Night caller | Named deadlines carry enabling tools that resolve in the registry | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Persisted state | Notices dedupe by unique id; severity survives truncation | `src/farmbench/core/ids.ts#uniqueNoticeId`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Observation/alert | Work-window, frost, smoke/lightning, blowout, burst, and pest alerts name ids | `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX` |
| Recovery action | Enabling-tool references validate against the installed registry | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Buyer/disposal gate | Forecasts publish intervals and coverage without mutating value | `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`, `src/farmbench/engine/weather.ts#forecastIntervalCoverage` |
| Ledger/NAV settlement | No observation path posts cash; settlement stays engine-driven | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (prompt-truncation guard described in `lat.md/remediation-state.md#Agent observability`)
