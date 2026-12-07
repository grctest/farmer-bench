# Gate 6 — Observable and actionable

**Verdict: Fully functional (source-verified).**

Due-work and deadline observations disclose the missed action, severity, ids and enabling tool.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `get_observation`, `get_herd_status`, `get_dairy_status` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeTool` |
| Engine mutation | read-only |
| Scheduler / Night caller | `buildDayPrompt` (Morning briefing) |
| Persisted state | read from live state |
| Observation / alert | `observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `livestock-reserves.ts#reserveAlerts` |
| Recovery action | `enablingTool` named per alert |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Evidence class | source-verified |

## Notes
`namedDeadlines` publishes `due_service` for machines with `machineServiceOverdue` and validates each
enabling tool through `validateRegisteredToolReference` (`observe-alerts.ts:992-1003,514`).
`reserveAlerts` names `manage_livestock`, `manage_water` and `get_herd_status` with severity.
