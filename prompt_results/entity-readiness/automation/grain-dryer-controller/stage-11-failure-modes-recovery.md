# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Rejections are non-destructive and mostly specific; schema and capacity defects remain.

## Evidence matrix

| Failure | Code | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met (<60 acres) | `SCALE_NOT_MET` | Yes | Grow acres | `automation-assets.ts:172-174` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset | 175-177 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow/sell | 178-180 |
| Duplicate purchase | `PRECONDITION_FAILED` + reason + tool | Yes | `get_automation_status` | 164-171; `operations.ts:699-713` |
| Unbound/advisory rule | `no_execution_seam` notice | Yes | Bind/buy; message partial (GD-L2) | `automation.ts:694-711` |
| No power | `power_unavailable` notice | Yes | Refuel/generator | 713-728 |
| Worn-out | Advisory + worn alert | Yes | `service_automation` | `automation-assets.ts:801-827` |
| No persisted dryer | `AUTOMATION_NO_DRYER` + `manage_storage` | Yes | Acquire/repair the dryer | `automation-effects.ts:593-606` |
| Dryer unserviced | `AUTOMATION_DRYER_UNSERVICED` | Yes | `manage_storage` repair | 607-622 |
| Tank short / unaffordable fuel | `AUTOMATION_NO_DRYER_FUEL` / `AUTOMATION_NO_CASH` | Yes | No enabling tool in the note (GD-L2) | 680-704 |
| Capacity exceeded | Not detected (GD-M1) | Yes | None | stage 5 |
| Outage reporting | `extend`/`cause` rejected | Yes | None for extend (GD-M5) | `operations.ts:834-871` |

No failed path mints inventory or cash: the purchase returns the original state and the Night effect settles only after the gates (source-verified).
