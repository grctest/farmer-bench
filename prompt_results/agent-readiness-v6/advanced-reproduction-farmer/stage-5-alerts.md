# Stage 5 — Alerts (Fully functional)

Pending and overdue timed-AI alerts are published with a next enabling step and survive observation.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_advanced_reproduction_status` registered |
| Observable | Pass | source-verified | `advancedReproductionAlerts` (`advanced-reproduction.ts:430-456`) returns due/overdue messages |
| Recoverable | Pass | source-verified | `get_herd_status`/`get_genetics` expose open status and replacement pressure |

## Trace

`advancedReproductionAlerts` compares `aiYearIndex*365+aiDay` to the current ordinal and flags `overdue` when past due. Records are bounded by `FOUNDATION_BOUNDS.maxSyncProtocols`. No alert-persistence gap found; AR-02 degrades the accuracy of the due date but not the alert mechanism.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Pending/overdue alerts | source-verified | `advanced-reproduction.ts:448-451` |

No open finding at this stage. No runtime probe.
