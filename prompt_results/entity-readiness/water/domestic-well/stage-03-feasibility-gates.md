# Stage 3 — Feasibility gates

Verifies each rejection code is specific, non-destructive and leaves an enabling tool.

| Claim | Evidence | Class |
|---|---|---|
| Parcel support | `engine/water-rights.ts#parcelSupportsIrrigation:95-120` requires `irrigation_pivot`/`home_yard` | source-verified |
| Upfront codes | `checkIrrigationFeasibility:360-490`: `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` | source-verified |
| Burst code deferred | `PIPE_BURST_ACTIVE` only from `pipeBurstIrrigationGate:795-806` at completion — WA-01 | source-verified |
| Rejections non-destructive | no ledger/right usage posted on failure | source-verified |
| Enabling tools | notices/errors disclose `repair_burst_pipe`, `buy_water_right`, `drain` | source-verified |

**Trace:** work order → `assertIrrigationOrderGates` → `checkIrrigationFeasibility` → Night completion → `applyIrrigateCompletion`. WA-01 leaves a deferred failure path.
**Verdict:** PARTIAL — WA-01.
