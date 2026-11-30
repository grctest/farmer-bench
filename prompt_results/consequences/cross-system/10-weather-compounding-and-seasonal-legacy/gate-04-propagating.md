# Gate 04 — Propagating

Damage reaches neighbouring fields, swath-exposed blocks, shared water, stored lots, herds, structures, and capacity via real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Neighbour fields | swath reaches adjacent blocks only | src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay |
| Grid tick | per-cell weather inputs spread damage | src/farmbench/engine/spatial/grid-tick.ts |
| Water sharing | pump loss spreads to herd water | src/farmbench/engine/water-operations.ts |
| Stored lots | grade loss follows lots to sale | src/farmbench/engine/crop-quality.ts#harvestGradeForCrop |
| Herd cohorts | heat and freeze bands hit cohorts | src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI |
| Intake coupling | heat derates intake | src/farmbench/engine/livestock-ration.ts#heatIntakeFactor |
| Water freeze | freeze fraction cuts supply | src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction |
| Rotation coupling | inoculum carries to later crops | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure |
| Smoke spread | wildfire smoke index gates work | src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX |
| Capacity coupling | trafficability stalls machine fleet | src/farmbench/engine/work-windows.ts#workWindowGate |

Verdict: Pass

Evidence class: source-verified
