# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Rejections are non-destructive and mostly specific; the contaminated-lot path is a trap.

## Evidence matrix

| Failure | Code | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met (<200 layer head) | `SCALE_NOT_MET` | Yes | Grow flock | `automation-assets.ts:172-174` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset | 175-177 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow/sell | 178-180 |
| Duplicate purchase | `PRECONDITION_FAILED` + reason + tool | Yes | `get_automation_status` | 164-171; `operations.ts:699-713` |
| Unbound/advisory rule | `no_execution_seam` notice | Yes | Bind/buy; message partial (EG-L1) | `automation.ts:694-711` |
| No power | `power_unavailable` notice | Yes | Refuel/generator | 713-728 |
| Worn-out | Advisory + worn alert | Yes | `service_automation` | `automation-assets.ts:801-827` |
| No layers | Silent no-op | Yes | None given | `automation-effects.ts:198` |
| Contaminated lot | Quarantined; disposal refuses | Yes | **Dead end** (EG-M1) | `food-safety.ts:514-531,568-570,779-785` |
| Outage reporting | `extend`/`cause` rejected | Yes | None for extend (EG-M5) | `operations.ts:834-871` |

No failed path mints inventory or cash (source-verified); note that the successful contaminated collection posts livestock_sales revenue for an unsaleable lot (EG-M1).
