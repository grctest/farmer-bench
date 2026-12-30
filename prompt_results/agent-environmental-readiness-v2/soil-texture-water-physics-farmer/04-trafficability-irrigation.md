# Trafficability and irrigation decisions

## Scope

Texture changes work windows and irrigation need.

## What works

- Trafficability is a live gate: `soilTrafficabilityReason` blocks a field when it is frozen (`temperatureC < 2`), when plant-available water fraction ≥ `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85), or when water-filled pore space ≥ `TRAFFICABILITY_MAX_WFPS` (0.75) (`src/farmbench/engine/soil.ts#soilTrafficabilityReason`). Both thresholds are texture-sensitive because field capacity, wilting point and pore saturation are texture-derived.
- The observation publishes `trafficable`, `trafficabilityReason`, `trafficabilityMaxWaterFraction`, `trafficabilityMaxWfps`, `waterFilledPoreSpace` and `pondDepthMm`, so an agent sees why a field is closed before booking work.
- Irrigation need is surfaced: `irrigationAdvice` publishes `advisedMm`, `observedMoistureMm` and a confidence, computed from `fieldCapacityMm * IRRIGATION_TARGET_FRACTION` (`src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`). The field's `waterBudget` names `buy_water_right` as the enabling tool, and `waterService` names `irrigate_field`.
- `irrigate_field` is reachable (phase M/A/E), requires a water right and available well capacity (`assertIrrigationOrderGates`, `applyIrrigateCompletion`), and completion atomically adds delivered mm to soil water, books pumping energy cost and records the irrigation event (`src/farmbench/tools/registry/field-work.ts#irrigate_field`, `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`).
- The tool surface flags the constraint rather than silently refusing: on seed `1` the opening well is 2,853.88 L/h = 0.42 mm/day over 40 acres and `waterService` reports `status: "blocked"` with `nextRejectionCode: "WELL_CAPACITY_EXCEEDED"` and the instruction to reduce depth or split across days.
- `get_drainage_risk` publishes WFPS, ponding, slope, tile condition and `trafficabilityReason`; `get_drainage_status` and `manage_water_ops` cover tile and outlet decisions.

## What is broken or missing for an agent

1. **Work windows do not actually differ by texture after rain.** `updateSoilWithFlux` removes water above field capacity with a texture-independent multiplier; `drainageRateMmPerHour` has no production caller outside `soil.ts`. Sand, loam and clay therefore recede at the same rate after a storm, so the only texture effect on the work window is the capacity-based threshold (and the initial water level).
2. **Derived water properties are not exposed on field-scoped read tools.** `get_field_status` returns texture and WFPS but not field capacity, wilting point, hydraulic conductivity or infiltration capacity; the agent has to read the full observation (or infer from texture).
3. **Pivot/tile/drainage paths are optional.** On the opening field there is no tile (`tileInstalled: false`), so drainage and work-window differences do not appear unless the agent buys/installs tile or acquires a class A/C parcel.
4. **Irrigation advice ignores texture beyond the target.** `advisedMm = fieldCapacityMm * IRRIGATION_TARGET_FRACTION - observedMoistureMm`; the target scales with field capacity, which is texture-derived, but the recommendation does not account for the texture's recharge/infiltration capacity (irrelevant today because infiltration never limits).

## Evidence

- Evidence class: `source-verified` + `runtime-probed`.
- Runtime: field observation `irrigationAdvice`, `waterBudget`, `waterService`, `trafficabilityReason`, `waterFilledPoreSpace` on seed `1`; `get_drainage_risk` response; 13-day trafficability trace (stayed `trafficable` as water fell 140 → 119.7 mm).
- Source: `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `#TRAFFICABILITY_MAX_WFPS`; `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`; `src/farmbench/tools/registry/field-work.ts#irrigate_field`.

## Status

- Outcome: **works** — trafficability and irrigation are reachable, gated and settled; the texture-differentiated work window is weak because recession is texture-blind.

