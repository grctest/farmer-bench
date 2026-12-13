# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Every rejection is non-destructive and most are specific; the feeder-purchase schema gap (AF-M3) and the outage-tool schema gap (AF-M4) leave two dead-end paths.

## Evidence matrix

| Failure | Code / result | Non-destructive | Actionable path | Evidence |
|---|---|---|---|---|
| Scale not met | `SCALE_NOT_MET` | Yes, no posting | Grow the linked herd to 40+ head | `automation-assets.ts:172-174` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | Yes | Sell an asset (`sell_automation`) | 175-177 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Borrow / sell | 178-180 |
| Feeder without herd link | `VALIDATION_ERROR` | Yes | **Not disclosed** - data carries only `kind` | 157-159; `operations.ts:697-714` |
| Duplicate purchase | `PRECONDITION_FAILED` + `reason: ALREADY_INSTALLED` + `enablingTool` | Yes | `get_automation_status` | 164-171; operations.ts:699-713 |
| Unbound/advisory rule | `applied:false`, `no_execution_seam`, notice | Yes | Buy or bind; message partly misleading (AF-L1) | `automation.ts:694-711` |
| No power | `power_unavailable` + notice | Yes | Refuel / buy generator | 713-728 |
| Worn-out asset | Advisory + `AUTOMATION_ASSET_WORN_OUT` alert | Yes | `service_automation` (alert) | `automation-assets.ts:801-827` |
| Failed Night execution | Note only, no wear | Yes | Depends on note (no-feed note has no tool, AF-L3) | `automation-effects.ts:145-155`; `automation.ts:188-222` |
| Grid outage reporting | `days` hidden; `extend`/`cause` rejected | Yes | None for extend (AF-M4) | operations.ts:834-872 |

## Trace

All purchase rejections return the original `state`; the tool then re-emits the original state with the code (`operations.ts:697-714`). Night rejections never alter cash, inventory or condition; they append notices and execution rows. No failure path mints inventory or cash (source-verified).
