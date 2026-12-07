# Stage 10 - Failure modes and recovery

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Failure | Code | Recovery |
|---|---|---|
| Scale | `SCALE_NOT_MET` | more pivot acres |
| Cap | `RECORD_CAP_EXCEEDED` | service/sell |
| Cash | `INSUFFICIENT_FUNDS` | earn/borrow |
| Missing field | `field_missing` | bind a valid field |
| Above threshold | `above_threshold` | none needed |
| No pivot (tuning) | `AUTOMATION_NO_PIVOT` | install a tracked pivot |
| No power | `power_unavailable` / `IRRIGATION_POWER_UNAVAILABLE` | refuel / `report_grid_outage` |
| Stale order | `automation_stale` (auto-cancel) | re-plan |
| Duplicate | `already_scheduled` | wait for completion |

All specific and non-destructive (source-verified).

## Findings

None new.
