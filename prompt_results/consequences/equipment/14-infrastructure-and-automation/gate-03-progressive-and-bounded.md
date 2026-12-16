# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | defer inspection, block an outlet, overload backup power, run on drifted sensor data |
| Engine | `infrastructure-service.ts#infrastructureOverdueDays` (absolute days), `#INFRASTRUCTURE_SERVICE_DERATES`; `power-system.ts#MAX_OUTAGE_DAYS` (30), `#GENERATOR_FAILED_CONDITION_PCT` (20); `sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY`; `MAX_INFRASTRUCTURE_ASSETS` (100). |
| Clamps | overdue days unbounded but derates bounded; outage capped; drift bounded; drift error clamped |
| Persistence | condition/failed/drift persist |
| Observation | due/failed and drift alerts |
| Recovery | inspect/repair, recalibrate |
| Buyer/disposal gate | resale |
| Ledger/NAV | paid once |
| Exact source symbol | `infrastructure-service.ts#infrastructureServiceFactor` |
| Evidence class | source-verified |

**Verdict: PASS.**
