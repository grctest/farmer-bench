# Stage 10 - Failure modes and recovery

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Failure | Code | Recovery |
|---|---|---|
| Scale too low | `SCALE_NOT_MET` | buy/raise dairy herd to 40 head |
| Asset cap | `RECORD_CAP_EXCEEDED` | service/sell existing assets |
| No cash | `INSUFFICIENT_FUNDS` | earn or borrow |
| No asset for rule | `no_execution_seam` + advisory | `buy_automation`, `service_automation` |
| No power | `power_unavailable` | refuel generator, `report_grid_outage` |
| Worn out | advisory (asset not returned) | `service_automation` |
| Already executed | `asset_already_executed_tonight:<id>` | one execution per asset per night |

All codes are specific and non-destructive; none mints inventory or cash (source-verified).

## Findings

None new.
