# Stage 10 - Failure modes and recovery

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Failure | Code | Recovery |
|---|---|---|
| Scale < 60 head | `SCALE_NOT_MET` | grow the herd |
| Asset cap | `RECORD_CAP_EXCEEDED` | service/sell |
| No cash | `INSUFFICIENT_FUNDS` | earn/borrow |
| No asset | `no_execution_seam` + advisory | `buy_automation` |
| No power | `power_unavailable` | refuel / `report_grid_outage` |
| Worn | advisory | `service_automation` |
| Duplicate night | `asset_already_executed_tonight` | next night |

All specific and non-destructive; none mints inventory or cash (source-verified).

## Findings

None new.
