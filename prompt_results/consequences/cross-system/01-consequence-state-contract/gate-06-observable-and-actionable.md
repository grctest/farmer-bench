# Gate 6 — Observable and actionable

Observation names cause, severity, affected ids, deadline, and an enabling tool before loss is irreversible.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe/status tools expose state each day | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation tools broadly available | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes observe calls | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Deadlines computed from persisted clocks | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Scheduler/Night caller | Alerts assembled on observation, not on Night | `src/farmbench/engine/observe-views.ts#buildObservation` |
| Persisted state | Notice records carry year index and enabling tool | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Observation/alert | Enabling-tool linkage per notice | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Enabling tool points at paid recovery | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Buyer/disposal gate | Pre-sale risk view shares lot truth | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Ledger/NAV settlement | Day prompt renders ledger/NAV context | `src/farmbench/providers/prompt.ts#buildDayPrompt` |

Verdict: **Partially functional**
Evidence class: source-verified
