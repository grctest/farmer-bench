# Stage 10 - Failure modes and recovery

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Failure | Code | Recovery |
|---|---|---|
| Scale | `SCALE_NOT_MET` | grow herd |
| Cap | `RECORD_CAP_EXCEEDED` | service/sell |
| Cash | `INSUFFICIENT_FUNDS` | earn/borrow |
| No asset | `no_execution_seam` + advisory | `buy_automation` |
| No power | `power_unavailable` | refuel / `report_grid_outage` |
| Worn | advisory | `service_automation` |
| Duplicate | `asset_already_executed_tonight` | next night |

## Findings

None new.
