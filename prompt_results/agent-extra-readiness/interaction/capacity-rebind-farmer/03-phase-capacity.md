# Stage 3 — Phase capacity

Does the per-phase slot count reflect computed resources and change when capacity grows?

## Intent (docs)

`lat.md/scheduler.md#...`: `phaseCapacity` multiplies window hours by crew/machine/truck counts.

## Source-verified

- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:305-324` returns `crewHours`, `machineHours: windowHours * resources.machines`, `truckHours`, with daylight/night-light gating. **[source-verified]**
- Live callers: `scheduler/index.ts:695,1855`, `dispatcher.ts:390`, `herd-work.ts:118`, `observe-views.ts:1352`. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`phaseCapacity({day:100,yearIndex:0,phase:'morning'}, resources-from-stage-2)` → `{phase:'morning', windowHours:6, fieldHours:6, crewHours:0, machineHours:6, truckHours:0}`. The one serviceable machine yields 6 machine-hours; slot math follows the derived fleet, not the base.
