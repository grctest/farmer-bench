# Stage 4 - Trafficability and irrigation decisions

Goal: texture changes work windows and irrigation need, and the agent can act on both.

Status: **works.**

## What works

- Trafficability is texture-derived: `soilTrafficabilityReason` refuses frozen ground or a
  profile at 0.85 plant-available fraction / 0.75 WFPS (`src/farmbench/engine/soil.ts:402`,
  `:410`, `:464`-`474`), and the scheduler gates field work on it
  (`src/farmbench/engine/scheduler/index.ts:629`, `:966`).
- Irrigation is a real work-order path with feasibility gates: `checkIrrigationFeasibility`
  (water rights), `assertIrrigationOrderGates` (shared by `irrigate_field`,
  `schedule_irrigation`, `schedule_fertigation`; `lat.md/land-water.md#Water rights`), and
  `irrigationEnergyCostCents` prices pumping.
- The agent can read the water state before acting: `get_field_status` publishes
  `waterBudgetFor(state)` per row (`observability.ts:527`) and `irrigationWindowForField`
  (`observability.ts:1183`), and `get_water_status` exposes rights, used volume and window
  advice (`lat.md/land-water.md#Irrigation timing`).
- Variable-rate irrigation and sensor-derived advice are available (`set_variable_irrigation`,
  `sensorIrrigationAdvice`), and sensor drift is priced (`lat.md/land-water#Farm utilities`).

## What is broken or missing

- There is no single per-field "stress onset" number for most crops (only sorghum,
  `observability.ts:914`), so timing irrigation before yield loss depends on the agent doing
  its own arithmetic over water, FC and WP.
- Because water above field capacity is clamped away (TEX-01), the water the agent sees after a
  heavy rain is already at capacity and the drainage that should have occurred is invisible -
  the irrigation-need decision is made on an inconsistent water budget.

## Fix

Publish `availableWaterFraction` and the stage-weighted `irrigationWindowAdvice` on every
`get_field_status` row (the helpers already exist), and fix TEX-01 so the budget the agent
reads is the budget the engine used.

Positive regression: an agent can compare stress onset across fields of different textures in
one call.

Negative regression: existing `soilWaterMm`/`soilTempC` keys and the traffic gate are
unchanged.
