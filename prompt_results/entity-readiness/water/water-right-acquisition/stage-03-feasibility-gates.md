# Stage 3 — Feasibility gates

**Verdict: Partially functional.** Every code is present, specific and non-destructive; the free legacy right and missing enabling tools are the gaps.

## Evidence matrix

| Gate | Condition | Code | Symbol (file:line) | Evidence |
|---|---|---|---|---|
| Parcel capability | `irrigation_pivot`/`home_yard` | → `NO_WATER_RIGHT` if unsupported | `engine/water-rights.ts:108`, `:196` | source-verified |
| Purchased right | an existing right short-circuits the capability check | (bypasses gate; NEW-01) | `engine/water-rights.ts:194-198`; `tools/registry/water.ts:252-274` | source-verified |
| Free legacy | supported parcel, no right → synthesized 25 ML/3,000 LPM | (bypasses gate) | `engine/water-rights.ts:139`, `:154`, `:197` | source-verified |
| Burst | live stamp | `PIPE_BURST_ACTIVE` (+ tool) | `engine/water-rights.ts:655`, `:1093` | source-verified |
| No right | undefined resolution | `NO_WATER_RIGHT` | `engine/water-rights.ts:678` | source-verified |
| Saturated | at field capacity | `SOIL_SATURATED` | `engine/water-rights.ts:690` | source-verified |
| Below wilting | bare field below wilting | `BELOW_WILTING_POINT` | `engine/water-rights.ts:702` | source-verified |
| Acreage | `acres > right.acres` | `WATER_RIGHT_ACREAGE_EXCEEDED` | `engine/water-rights.ts:719` | source-verified |
| Volume | `mm > remainingRightMm` | `WATER_RIGHT_EXCEEDED` | `engine/water-rights.ts:731` | source-verified |
| Capacity | `mm > capacityMm` | `WELL_CAPACITY_EXCEEDED` | `engine/water-rights.ts:746` | source-verified |
| Order gate | shared by three tools | mirrors codes | `tools/registry/field-work-irrigation-gates.ts:32` | source-verified |

## Trace

Failures return the original state unchanged: no work order, no water/cash/soil write. The order gate calls the same `checkIrrigationFeasibility` used at settlement, so the codes agree on both sides.

## Findings

- **WA-01 (High):** the parcel-capability branch grants rather than rejects.
- **WA-04 (Medium):** no `enablingTool` on the returned codes (except burst).
