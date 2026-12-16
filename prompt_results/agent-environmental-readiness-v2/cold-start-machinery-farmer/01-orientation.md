# Stage 1 — Orientation

Question: does the agent see machine condition, fuel and freezing-season state?

## What works

- **source-verified** `get_machinery_status` (registered by
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`) reads the fleet and
  reports condition, engine hours, service markers, `fuelTankL`, `winterDiesel`, out-of-service
  state and resale.
- **source-verified** `get_observation` publishes machine cold-exposure comparator notices
  (lat.md `tools#Observations`: the notice slice includes cold-exposure comparator notices),
  and `observe-views` projects machine condition and risk chips for the dashboard.
- **source-verified** `workWindowForDay`/`assessWorkWindow` publish the day's work window, so
  the agent can see a frozen-ground trafficability block before scheduling.

## Gaps

- The machinery status does not publish the current cold-start risk (0 vs. 0.25) or whether
  today counts as freezing for a given machine; the agent must infer it from day and fuel
  type.
- There is no per-machine `lastColdStartFailureDay` readout, so a failure is only visible as
  a breakdown.

## Fix

- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`: add `freezingSeason`,
  `coldStartRisk` and `winterDiesel` per machine from the existing engine helpers.
