# Stage 3 — Feasibility gates

**Verdict: Partially functional.** All codes exist and are non-destructive; enabling tools are missing and the capacity gate ignores the surface cut.

## Evidence matrix

| Gate | Code | Symbol (file:line) | Evidence |
|---|---|---|---|
| Parcel capability | → `NO_WATER_RIGHT` | `engine/water-rights.ts:108`, `:196` | source-verified |
| Burst | `PIPE_BURST_ACTIVE` (+ tool) | `engine/water-rights.ts:655`, `:1093` | source-verified |
| No right | `NO_WATER_RIGHT` | `engine/water-rights.ts:678` | source-verified |
| Saturated | `SOIL_SATURATED` | `engine/water-rights.ts:690` | source-verified |
| Below wilting | `BELOW_WILTING_POINT` | `engine/water-rights.ts:702` | source-verified |
| Acreage | `WATER_RIGHT_ACREAGE_EXCEEDED` | `engine/water-rights.ts:719` | source-verified |
| Volume | `WATER_RIGHT_EXCEEDED` | `engine/water-rights.ts:731` | source-verified |
| Capacity | `WELL_CAPACITY_EXCEEDED` (well cut for all sources) | `engine/water-rights.ts:746`, `:294` | source-verified |
| Shared gate | three tools | `tools/registry/field-work-irrigation-gates.ts:32` | source-verified |

## Trace

Failures return the original state; no order, water, cash or soil write. The capacity gate and settlement share `wellCapacityMm`, so they agree with each other but not with the catalog's surface drought cut.

## Findings

- **WI-01 (High):** surface capacity uses the well cut.
- **WI-05 (Medium):** no enabling tool on the codes (except burst).
- **WI-02 (High):** a supported parcel with no right gets a free legacy well instead of rejection.
