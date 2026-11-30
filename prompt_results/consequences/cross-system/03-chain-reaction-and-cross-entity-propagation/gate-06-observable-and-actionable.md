# Gate 6 — Observable and actionable

Observation names origin, severity, affected ids, deadline, and enabling tool before the cascade is terminal.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe tools surface origin and each hop | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation broadly available | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes observe calls | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Herd and field projections name affected ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection` |
| Scheduler/Night caller | Environmental readiness alerts name water/soil/air paths | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Persisted state | Complaint, burst, and tank state persisted for alerts | `src/farmbench/engine/community.ts#driftComplaintRisk` |
| Observation/alert | Enabling tool per notice | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Enabling tool is the registered paid break | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Buyer/disposal gate | Pre-sale risk view warns before refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Ledger/NAV settlement | Day prompt renders cascade context | `src/farmbench/providers/prompt.ts#buildDayPrompt` |

Verdict: **Partially functional**
Evidence class: source-verified
