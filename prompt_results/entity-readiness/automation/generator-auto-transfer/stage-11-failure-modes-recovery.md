# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Rejections are non-destructive and mostly specific; schema gaps remain.

## Evidence matrix

| Failure | Code | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met | Cannot occur (`minScale: 0`) | - | - | `automation-profiles.ts:157` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset | `automation-assets.ts:175-177` |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow/sell | 178-180 |
| Duplicate purchase | `PRECONDITION_FAILED` + reason + tool | Yes | `get_automation_status` | 164-171; `operations.ts:699-713` |
| Unbound/ambiguous rule | `no_execution_seam` notice | Yes | Bind with `assetId` (hidden, GN-M4) | `automation.ts:694-711` |
| No power | `power_unavailable` notice | Yes | Refuel/generator | 713-728 |
| Worn switch | Advisory + worn alert; backup unusable | Yes | `service_automation` | `automation-assets.ts:801-827`; `power-system.ts:147-155` |
| Fuel exhausted | `OUTAGE_FUEL_EXHAUSTED` | Yes | `refuel_generator` | `power-system.ts:403-425` |
| Outage reporting | `extend`/`cause` rejected | Yes | None for extend (GN-M5) | `operations.ts:834-871` |

No failed path mints inventory or cash (source-verified).
