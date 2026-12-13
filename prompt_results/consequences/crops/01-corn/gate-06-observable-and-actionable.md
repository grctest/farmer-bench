# Gate 6 - Observable and actionable

`get_field_status`, grain/storage and spray/weather alerts must disclose cause,
severity, ids, deadline and enabling tool before loss.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `manage_harvest`, spray/weed alerts |
| Registration/availability predicate | Always |
| Handler | `fieldDecisionProjection`, `harvestExplainView`, `pestObservationAlerts`, `cropSprayWindowAlert`, `unharvestedHistoryMarkers` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Notices from Night passes |
| Persisted state | Notices; alert ids keyed on field/lot |
| Observation/alert | Yield limiters and quality split with settlement helper names; planting deadlines; frost risk; spray window; drydown; bin heating; carryover markers |
| Recovery action | Each alert names its enabling tool |
| Buyer/disposal gate | Sale-gate readouts |
| Ledger/NAV settlement | None |
| Exact source symbol | `src/farmbench/engine/observe-views.ts#harvestExplainView`; `src/farmbench/tools/work-order-planning.ts#deadlineObservation`; `src/farmbench/engine/observe-alerts.ts` (:1093) |
| Evidence class | source-verified |

## Assessment

**Partial.** Planting-window, frost, spray-window, drydown, bin and yield-limiter observations are wired. The unharvested-carryover alert cannot fire for corn because the marker table lacks it (C-01), and when a new marker is added the alert's ternary (`marker === 'unharvested_pumpkin' ? 'pumpkin' : 'dry_bean'`, `observe-alerts.ts` :1093) would misname it `dry_bean` (NEW-01).
