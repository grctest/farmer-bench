# Gate 06 — Observable and actionable

Due-work and deadline observations disclose the missed action, severity, ids and enabling tool before irreversible loss.

## Trace tuple

- **Public tool/action and schema**: read tools named by `enablingTool` (`get_herd_status`, `get_task_queue`, `get_waste_status`, `get_machine_status`).
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]; references validated by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler**: observation readers.
- **Engine mutation**: none.
- **Scheduler/Night caller**: `observation` slot.
- **Persisted state read**: notices, care stamps, reserves, work orders, machine condition.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]], [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]], [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]], [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]], [[src/farmbench/providers/prompt.ts#buildDayPrompt]].
- **Recovery action**: the enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: `namedDeadlines` (`observe-alerts.ts:512`), `noticeEnablingTool` (`:3958`).
- **Evidence class**: source-verified.

## Assessment

Named deadlines carry `dueYearIndex`, `dueDay`, `daysUntil` and a validated `enablingTool`; advisory projections are filtered so a projection cannot be mistaken for a settlement input. Notice codes map to action tools (`COLLECTION_MISSED → collect_waste` at `observe-alerts.ts:3910`). Care status exposes reasons (`feed`, `water`, `bedding`, `vet`, `inspection`, `feed_reserve_empty`, `water_reserve_empty`) and the herd decision projection surfaces them.

Caveat: the vet-care reason is observable, but the penalty is suppressed when reserves exist (F1), so the warning can overstate urgency relative to the mutation. The missed collection notice is observable but has no settlement mutation (F5).

**Result: PASS with F1/F5 caveats.**
