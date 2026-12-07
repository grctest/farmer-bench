# Stage 3 — Feasibility gates

**Verdict: Partially functional.** All named codes exist and are non-destructive, but the surface capacity gate uses the wrong drought cut and the codes carry no enabling tool.

## Evidence matrix

| Gate | Condition | Code | Symbol (file:line) | Evidence |
|---|---|---|---|---|
| Parcel capability | `irrigation_pivot` or `home_yard` | (→ NO_WATER_RIGHT) | `engine/water-rights.ts:108` | source-verified |
| Burst | live stamp | `PIPE_BURST_ACTIVE` (+ repair tool) | `engine/water-rights.ts:655`, `:1093` | source-verified |
| No right | `ensureFieldWater` undefined | `NO_WATER_RIGHT` | `engine/water-rights.ts:678` | source-verified |
| Saturated | `waterMm ≥ fieldCapacityMm` | `SOIL_SATURATED` | `engine/water-rights.ts:690` | source-verified |
| Below wilting | no stand below wilting point | `BELOW_WILTING_POINT` | `engine/water-rights.ts:702` | source-verified |
| Acreage | `acres > right.acres` | `WATER_RIGHT_ACREAGE_EXCEEDED` | `engine/water-rights.ts:719` | source-verified |
| Volume | `mm > remainingRightMm` | `WATER_RIGHT_EXCEEDED` | `engine/water-rights.ts:731` | source-verified |
| Capacity | `mm > wellCapacityMm(...)` with the **well** cut | `WELL_CAPACITY_EXCEEDED` | `engine/water-rights.ts:746`, `:294` | source-verified |
| Shared order gate | used by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` | mirrors codes | `tools/registry/field-work-irrigation-gates.ts:32` | source-verified |

## Trace

`irrigate_field` (order 15.1) → `assertIrrigationOrderGates` → `checkIrrigationFeasibility`. Failures return the original state (no order, cash, water or soil write). The capacity gate is the same function used at settlement, so order and settlement agree with each other but both disagree with the catalog's surface drought cut (RS-01).

## Findings

- **RS-01 (High):** at drought severity 1 the surface availability is 0 but `capacityMm` is 75% of full.
- **RS-06 (Medium):** rejection data has no `enablingTool` except the burst gate.
- **RS-02 (High):** a pivot parcel with no right gets a free legacy well instead of `NO_WATER_RIGHT`.
