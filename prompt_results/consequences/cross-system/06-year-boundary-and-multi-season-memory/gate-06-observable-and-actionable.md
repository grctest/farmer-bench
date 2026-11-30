# Gate 06 — Observable and actionable

Gate 6 requires that new-year observation discloses carried cause, severity, ids, deadline and enabling tool.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Payback alerts | Perennial payback alerts disclose care debt and horizon | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` |
| Carryover alerts | Deep-compaction carryover alerts re-emit with carryover id | `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` |
| Enabling tool | Carryover enabling tool resolves to a registered action | `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ENABLING_TOOL` |
| Deadlines | Day-count and named deadlines order new-year action | `src/farmbench/engine/observe-alerts.ts#daysUntilYearDay` |
| Observation | Build-observation surfaces carried cause, severity and ids | `src/farmbench/engine/observe.ts#buildObservation` |
| Care status | Care status discloses herd health carryover | `src/farmbench/engine/care.ts#careStatus` |
| Year label | Notice year index prevents stale-alert laundering | `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex` |
| Projection label2 | Advisory projection labelled distinctly from persisted carry | `src/farmbench/engine/observe-alerts.ts#COMPACTION_PROJECTION_ID` |
| Upcoming debt | Upcoming-obligation items disclose the payable wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` |
| Enabling2 | Notice enabling-tool linkage resolves before the boundary | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |

Verdict: Pass

Evidence class: source-verified
