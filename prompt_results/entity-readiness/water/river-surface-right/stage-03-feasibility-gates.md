# Stage 3 — Feasibility gates

Verifies rejection codes and the deferred burst path.

| Claim | Evidence | Class |
|---|---|---|
| Parcel support | `engine/water-rights.ts#parcelSupportsIrrigation:95-120` (pivot/home_yard) | source-verified |
| Upfront codes | `checkIrrigationFeasibility:360-490`: `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` | source-verified |
| Burst deferred | `PIPE_BURST_ACTIVE` only at `applyIrrigateCompletion:1094-1109` — RS-01 | source-verified |
| Rejections non-destructive | no ledger/right usage on failure | source-verified |
| Enabling tools | `repair_burst_pipe`, `buy_water_right`, drainage disclosed on notices | source-verified |

**Trace:** work order → `assertIrrigationOrderGates` → feasibility → Night completion. RS-01 leaves a deferred failure path.
**Verdict:** PARTIAL — RS-01.
