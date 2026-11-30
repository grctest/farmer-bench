# Gate 6 — Observable and actionable

Due-work and deadline observations disclose the missed action, severity, ids, and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe tools surface all clocks daily | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation broadly available | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes observe calls | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Deadlines derived from persisted ages and reserves | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Scheduler/Night caller | Scheduler exposes paused and overdue orders | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | Reserve, tank, service, waste due-day state | `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` |
| Observation/alert | Each deadline names enabling tool | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Enabling tool is the registered paid recovery | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Buyer/disposal gate | Herd projection shows sale consequences early | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Ledger/NAV settlement | Day prompt renders counts, cash, and NAV context | `src/farmbench/providers/prompt.ts#buildDayPrompt` |

Verdict: **Partially functional**
Evidence class: source-verified
