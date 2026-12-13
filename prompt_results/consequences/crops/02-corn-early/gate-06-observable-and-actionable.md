# Gate 6 - Observable and actionable

Field, frost, disease and grain alerts must disclose cause, severity, ids, deadline
and enabling tool in time to act.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `manage_harvest` |
| Registration/availability predicate | Always |
| Handler | `fieldDecisionProjection`, `harvestExplainView`, `pestObservationAlerts`, `cropSprayWindowAlert` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Notices from Night passes |
| Persisted state | Notices, alert ids |
| Observation/alert | Planting deadlines, frost risk, spray window, drydown forecast, bin heating, yield limiters |
| Recovery action | Each alert names its tool |
| Buyer/disposal gate | Sale-gate readouts |
| Ledger/NAV settlement | None |
| Exact source symbol | `src/farmbench/engine/observe-views.ts#harvestExplainView`; `src/farmbench/tools/work-order-planning.ts#deadlineObservation` |
| Evidence class | source-verified |

## Assessment

**Partial.** Frost, deadline, spray and drydown observations exist. There is no hybrid-specific alert for a *lost frost-escape window* (planting after its optimum), and no unharvested-hybrid carryover alert because the marker table lacks it (E-01). The replant recommendation is also absent for the hybrid (E-02), so a crusted stand produces no actionable alert.
