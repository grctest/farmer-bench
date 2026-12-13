# Gate 06 — Observable and actionable

Observation names origin, severity, affected ids, deadline and enabling tool before loss is irreversible.

## Trace tuple

- **Public tool/action and schema**: read tools named by `enablingTool`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]; references validated by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler**: observation readers.
- **Engine mutation**: none.
- **Scheduler/Night caller**: `observation` slot.
- **Persisted state read**: notices, disease, lots, machines, neighbours, obligations.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]], [[src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection]], [[src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts]], [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]].
- **Recovery action**: enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: `noticeEnablingTool` (`observe-alerts.ts:3958`), `namedDeadlines` (`:512`).
- **Evidence class**: source-verified.

## Assessment

Origin and hop alerts carry structured ids, severity and a validated enabling tool; projections are excluded from settlement deadlines. The sale-gate refusal names the blocking code and enabling tool (`livestockSaleEnablingTool`).

Caveat: an unmatched alert id can fall through `salesAlertEnablingTool` to `undefined`; enumerating live ids requires runtime observation, which was not re-probed.

**Result: PASS with fall-through caveat.**
