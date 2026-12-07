# Gate 6 — Observable and actionable

**Verdict: Fully functional (source-verified).**

Disease/food-safety observations disclose severity, ids, deadline and enabling tool before sale or death.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `get_observation`, `get_herd_status`, `get_food_safety_status` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeTool` |
| Engine mutation | read-only |
| Scheduler / Night caller | `buildDayPrompt` |
| Persisted state | live state |
| Observation / alert | `observe-alerts.ts#herdDecisionProjection`, `#noticeEnablingTool`, `observe.ts#buildObservation` |
| Recovery action | named per alert |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Evidence class | source-verified |

## Notes
`herdDecisionProjection` surfaces disease, reproductive and care decisions with their enabling tools;
`noticeEnablingTool` maps persisted notice codes to action tools and advisory codes to read tools.
