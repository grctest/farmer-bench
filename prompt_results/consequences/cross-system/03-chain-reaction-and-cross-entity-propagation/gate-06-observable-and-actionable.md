# Gate 6 — Observable and actionable

**Verdict: Fully functional (source-verified).**

Observation names origin, severity, affected ids, deadline and enabling tool before the cascade
is terminal.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `get_observation`, `get_field_status`, `get_community_status` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeTool` |
| Engine mutation | read-only |
| Scheduler / Night caller | `buildDayPrompt` |
| Persisted state | live state |
| Observation / alert | `observe-alerts.ts#environmentalReadinessAlerts`, `#herdDecisionProjection`, `#fieldDecisionProjection`, `#noticeEnablingTool` |
| Recovery action | named per alert |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Evidence class | source-verified |

## Notes
`environmentalReadinessAlerts` names `repair_tile`, `winterise_irrigation`, `get_replant_advice`,
`get_drainage_risk` and others at `observe-alerts.ts:1055-1516`, each tied to a concrete origin id
(field id, crop id).
