# Gate 6 — Observable and actionable

**Verdict: Fully functional (source-verified).**

Observations disclose cause, severity, affected ids, a deadline where one exists, and a
registered enabling tool.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `get_observation`, `get_field_status`, `get_herd_status` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeTool` |
| Engine mutation | read-only |
| Scheduler / Night caller | Morning briefing via `buildDayPrompt` |
| Persisted state | read from live state |
| Observation / alert | `observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `livestock-reserves.ts#reserveAlerts` |
| Recovery action | named `enablingTool` per alert |
| Buyer / disposal gate | n/a (advisory) |
| Ledger / NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Evidence class | source-verified |

## Notes
- `namedDeadlines` filters projection-only ids (`projection:`, `weed_projection:`,
  `COMPACTION_PROJECTION_ID`) so advisory projections never enter settlement inputs
  (`observe-alerts.ts:489-524`).
- Every pushed enabling tool is validated through `validateRegisteredToolReference`
  (`observe-alerts.ts:514`).
- `reserveAlerts` names `manage_livestock`, `manage_water`, `get_herd_status`
  (`livestock-reserves.ts:765-824`).
