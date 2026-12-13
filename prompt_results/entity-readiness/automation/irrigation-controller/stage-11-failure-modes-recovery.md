# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Rejections are non-destructive; the auto-activation defect reports success while producing a paused order.

## Evidence matrix

| Failure | Code | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met (<40 pivot acres) | `SCALE_NOT_MET` | Yes | Grow/buy pivot acres | `automation-assets.ts:172-174` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset | 175-177 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow/sell | 178-180 |
| Duplicate purchase | `PRECONDITION_FAILED` + reason + tool | Yes | `get_automation_status` | 164-171; `operations.ts:699-713` |
| Unbound/advisory rule | `no_execution_seam` notice | Yes | Bind/buy; message partial (IC-L1) | `automation.ts:694-711` |
| No power | `power_unavailable` notice | Yes | Refuel/generator | 586-612 |
| Worn-out | Advisory + worn alert | Yes | `service_automation` | `automation-assets.ts:801-827` |
| Failed Night execution | No wear | Yes | Depends on note | `automation-effects.ts:415-463` |
| Auto-activation with no machine | Reported `applied:true`, order paused | Yes (no cash/water) | None from the report; agent must inspect orders | IC-H1; `scheduler/index.ts:1020-1035` |
| Outage reporting | `extend`/`cause` rejected | Yes | None for extend (IC-M4) | `operations.ts:834-871` |

No failed path mints inventory or cash (source-verified).
