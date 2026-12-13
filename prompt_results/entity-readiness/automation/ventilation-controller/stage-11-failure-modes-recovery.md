# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Rejections are non-destructive; the schema gaps and frost gap leave dead ends.

## Evidence matrix

| Failure | Code | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met (<40 head) | `SCALE_NOT_MET` | Yes | Grow herd | `automation-assets.ts:172-174` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset | 175-177 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow/sell | 178-180 |
| Duplicate purchase | `PRECONDITION_FAILED` + reason + tool | Yes | `get_automation_status` | 164-171; `operations.ts:699-713` |
| Unbound/advisory rule | `no_execution_seam` notice | Yes | Bind/buy; message partial (VC-L3) | `automation.ts:694-711` |
| No power | `power_unavailable` notice | Yes | Refuel/generator | 713-728 |
| Worn-out | Advisory + worn alert | Yes | `service_automation` | `automation-assets.ts:801-827` |
| Failed Night execution | No wear | Yes | Depends on note | `automation-effects.ts:388-390` |
| Frost rule in warm weather | Executes anyway (VC-M1) | Yes | None needed if gated | `automation-effects.ts:369-400` |
| Outage reporting | `extend`/`cause` rejected | Yes | None for extend (VC-M5) | `operations.ts:834-871` |

No failed path mints inventory or cash (source-verified).
