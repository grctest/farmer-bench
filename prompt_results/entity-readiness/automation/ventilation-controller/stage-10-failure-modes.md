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
| Duplicate night execution | `asset_already_executed_tonight` | next night |
| Duplicate purchase | `ALREADY_INSTALLED` -> `PRECONDITION_FAILED` with `enablingTool: get_automation_status` (`automation-assets.ts:161-168`, `operations.ts:649-678`) | reuse/sell the installed asset |

## Findings

- NEW-02 (Low, enhancement pass): the unbound-asset advisory's recovery tool (`buy_automation`) is only in prose, not in the structured notice mapping - see findings-and-fixes.md.
