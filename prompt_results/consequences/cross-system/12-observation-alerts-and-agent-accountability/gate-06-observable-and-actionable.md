# Gate 06 — Observable and actionable

Cause, severity, ids, progression, deadline, and a resolving enabling tool are present before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Cause disclosure | cause and severity before loss | src/farmbench/engine/observe.ts#buildObservation |
| Id disclosure | affected ids named per alert | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts |
| Deadline disclosure | actionable deadline named | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Tool disclosure | enabling tool resolves in registry | src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference |
| Strict validation | forgery flagged UNKNOWN_TOOL | src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict |
| Fail-closed install | missing registry throws at boot | src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled |
| Install ordering | names installed at construction | src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames |
| Read parity | reads mirror engine with basis | src/farmbench/tools/registry/observability.ts#observabilityToolEntries |
| Forecast honesty | intervals labeled advisory | src/farmbench/engine/weather.ts#forecastIntervalCoverage |
| Window honesty | work window gates disclosed | src/farmbench/engine/work-windows.ts#workWindowGate |

Verdict: Pass

Evidence class: source-verified
