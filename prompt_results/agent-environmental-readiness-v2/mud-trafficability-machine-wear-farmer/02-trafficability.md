# Stage 2 — Trafficability

Question: is fieldwork genuinely blocked when soil is saturated or frozen?

## What works

- **source-verified** `src/farmbench/engine/soil.ts#soilTrafficabilityReason` returns
  `'frozen'` below 2 °C, `'saturated'` when plant-available water ≥
  `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85) or WFPS ≥ `TRAFFICABILITY_MAX_WFPS`
  (0.75), else `'trafficable'`; `isTrafficable` is exactly that equality test.
- **source-verified** `src/farmbench/engine/agronomy.ts:1458-1472` recomputes the persisted
  `field.trafficable` every agronomy tick from live soil, tile-drainage reopening
  (`tileReopensField`) and active flood events, so it is state truth, not a caller label.
- **source-verified** the same function gates crop GDD accrual (lat.md `crops#Crop
  development`: "GDD accrues only while the seedbed is trafficable").

## Gaps

- The wet threshold is rarely reached under the shipped seed profiles (lat.md `weather#Work
  windows` notes non-trafficable days are mostly freeze-driven), so mud is under-exercised.
- `field.trafficable` is a boolean snapshot; the reason is discarded.

## Fix

- Persist `trafficabilityReason` beside the flag in `src/farmbench/engine/state/field-state.ts`
  so all readers share the reason.
