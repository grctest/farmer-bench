# Gate 06 — Observable and actionable

New-year observation discloses carried cause, severity, ids, deadline and enabling tool.

## Trace tuple

- **Public tool/action and schema**: read tools named by `enablingTool` (`get_soil_report`, `get_finance_status`, `get_herd_status`, `get_perennial_status`).
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]; validated by [[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict]].
- **Handler**: observation readers.
- **Engine mutation**: none.
- **Scheduler/Night caller**: `observation`.
- **Persisted state read**: all legacy fields.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts]], [[src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts]], [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]], [[src/farmbench/engine/observe.ts#buildObservation]].
- **Recovery action**: enabling tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a.
- **Exact source symbols**: `daysUntilYearDay` (`observe-alerts.ts:493`), `noticeEnablingTool` (`:3958`), `COMPACTION_PROJECTION_ID` (`soil-grading.ts:133`), `DEEP_COMPACTION_CARRYOVER_ID` (`:134`).
- **Evidence class**: source-verified.

## Assessment

Carried deadlines compute `daysUntil` from absolute `(dueYearIndex, dueDay)`, so a prior-year date is correctly negative/urgent rather than "today". Deep-compaction carryover and compaction projection are separate ids, and `namedDeadlines` filters projection ids out of settlement inputs. Perennial payback and payables alerts name their tools.

Caveat: the deep-compaction carryover alert labels an unapplied decayed factor `basis: persisted-state`, `settlementInput: true` (F1), which can mislead an operator even though the id is distinct.

**Result: PASS with Low caveat F1.**
