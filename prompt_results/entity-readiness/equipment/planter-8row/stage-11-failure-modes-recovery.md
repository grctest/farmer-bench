# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (hp reason) | bigger tractor | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Untrafficable/frozen field | trafficability/frost rejection | reschedule | field-work gates; `#weatherWearMultiplier` |
| Empty seed | seed inventory rejection | buy seed | `src/farmbench/tools/registry-work-orders.ts` |
| Overdue calibration | `PLANTER_UNCALIBRATED`, stand penalty | `calibrate_equipment` | `src/farmbench/engine/machinery-system.ts`; `observe-alerts.ts` |
| Grounded/broken planter | `NO_CAPABLE_EQUIPMENT` / out-of-service | `repair_machine` | activation gates |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `#coldStartFailureRisk` |
| Rejected repair | early code, no debit | fix and retry | `src/farmbench/tools/registry/machinery-repair.ts` |
| Failed auction | reserve not met | `relist_machine_auction` | `src/farmbench/tools/registry/machinery-auction.ts` |

## Notes

- Rejections happen before the completion effect, so a rejected order creates no stand and posts no seed or cash.
- A retry rebinds the tractor, seed and operator from state; the stand is written once at completion.
- No failure path was exercised at runtime.
