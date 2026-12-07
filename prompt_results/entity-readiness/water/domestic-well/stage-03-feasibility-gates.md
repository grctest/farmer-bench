# Stage 3 — Feasibility gates

**Verdict: Partially functional.** Every named rejection code is implemented, specific and non-destructive, but the codes do not carry an enabling tool and the parcel-capability path can synthesize a free legacy right.

## Evidence matrix

| Gate | Condition | Code | Symbol (file:line) | Evidence |
|---|---|---|---|---|
| Parcel capability | needs `irrigation_pivot` or `home_yard` | (returns undefined → NO_WATER_RIGHT) | `engine/water-rights.ts:108` | source-verified |
| Burst | live burst stamp | `PIPE_BURST_ACTIVE` (+ `enablingTool: repair_burst_pipe`) | `engine/water-rights.ts:655`, `:1093` | source-verified |
| No right / expired | `ensureFieldWater` undefined | `NO_WATER_RIGHT` | `engine/water-rights.ts:678`, `:1442` | source-verified |
| Soil saturated | `waterMm ≥ fieldCapacityMm` | `SOIL_SATURATED` | `engine/water-rights.ts:690` | source-verified |
| Below wilting | `waterMm < wiltingPoint` and no stand | `BELOW_WILTING_POINT` | `engine/water-rights.ts:702` | source-verified |
| Acreage | `acres > right.acres` | `WATER_RIGHT_ACREAGE_EXCEEDED` | `engine/water-rights.ts:719` | source-verified |
| Volume | `mm > remainingRightMm` | `WATER_RIGHT_EXCEEDED` | `engine/water-rights.ts:731` | source-verified |
| Capacity | `mm > capacityMm` (drought-adjusted, minus pumped today) | `WELL_CAPACITY_EXCEEDED` | `engine/water-rights.ts:746` | source-verified |
| Order-time gate | shared by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` | mirrors the codes | `tools/registry/field-work-irrigation-gates.ts:32-143` | source-verified |

## Trace

`irrigate_field` (order 15.1, `field_work`, phase `M/A/E`) invokes `assertIrrigationOrderGates(state, createIrrigateWorkOrder(...))` (`tools/registry/field-work.ts:452-470`). On failure the gate returns `{ state, code, data }` with the original state, so no order, water, cash or soil write occurs. `SOIL_SATURATED`/`BELOW_WILTING_POINT` are checked before permit accounting so a saturated field is refused even with allocation left. Capacity is the same `wellCapacityMm` used at settlement (`engine/water-rights.ts:746` vs `:1671`), so order-time and settlement agree.

## Findings

- **DW-04 (Medium):** feasibility rejection data lacks `enablingTool` for all codes except the burst gate.
- **DW-01 (High):** `parcelSupportsIrrigation` true with no right creates a free 3,000 LPM / 25 ML default well instead of rejecting.
- Note: the setback breach is *not* a rejection here; it is a warning at order time and a 0.7 efficacy factor at settlement (see stage 8).
