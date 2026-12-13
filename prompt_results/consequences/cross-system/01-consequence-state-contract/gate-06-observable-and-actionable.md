# Gate 06 — Observable and actionable

Observation names cause, severity, affected ids, deadline and an `enablingTool` before loss is irreversible.

## Trace tuple

- **Public tool/action and schema**: read tools returned by `enablingTool` (e.g. `get_herd_status`, `get_food_safety_status`, `get_soil_report`, `sell_product`).
- **Registration / availability**: enabling references are validated against [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler / engine mutation**: none (observation is read-only).
- **Scheduler/Night caller**: `observation` slot in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state read**: notices (`NoticeState`), deadlines, herd/lot/field state.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]] → [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]], [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]].
- **Recovery action**: the resolved enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]] (`observe-alerts.ts:3954-3985`), [[src/farmbench/engine/observe-alerts.ts#salesAlertEnablingTool]].
- **Evidence class**: source-verified.

## Assessment

`noticeEnablingTool` resolves an explicit notice `enablingTool` first, then the code map, then the id-prefix sales-alert map, and validates the result against the registry before exposing it. `namedDeadlines` filters advisory projections (`projection:`, `weed_projection:`, compaction projections) out of settlement inputs so a projection cannot masquerade as an actionable deadline, and validates each enabling reference.

Caveat (not a finding): `salesAlertEnablingTool` returns `undefined` for unmatched ids (`observe-alerts.ts`, final `return undefined`), and `finalizeAlert` then omits `enablingTool`. Alerts that carry an explicit or `requires` reference are unaffected; an unmatched alert would be informational rather than actionable. Enumerating which live ids fall through requires runtime observation, which was not re-probed.

**Result: PASS (source), with the fall-through caveat.**
