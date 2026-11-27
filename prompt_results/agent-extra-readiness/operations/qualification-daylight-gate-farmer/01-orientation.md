# Stage 1 — Orientation

Question: before binding an order, can an agent see operator skill, authority, fatigue and daylight windows through the public tool surface?

## What works [source-verified]

`src/farmbench/engine/observe-views.ts#workOrderGateView:1310-1347` is the per-order gate view. It resolves the bound operator (owner → `state.extendedSystems?.wellbeing?.fatigue`, hired hand → `worker.fatigue`), then publishes:

- `operatorQualified` from a **live call** to `operatorQualifiedForOperation(state, operatorId, order.operation, order)` (`observe-views.ts:1332`);
- `operatorFatigue` when a fatigue source exists (`observe-views.ts:1338`);
- `daylightLegal` from `phaseCapacity(state.clock, capacityResourcesForState(state)).fieldHours > 0` (`observe-views.ts:1340-1342`);
- `automation.loadKw` / `withinBackup` (`observe-views.ts:1343-1346`) and, for a bound machine, `serviceHours` (`observe-views.ts:1326-1327`).

`src/farmbench/engine/observe.ts#WorkOrderObservation:1196-1199` declares these fields, and `buildObservation` carries `workOrders` (`observe.ts:2176`). The registered read `get_work_orders` (`src/farmbench/tools/registry/observe.ts:413-427`, domain `observe`, phase `*`) returns them, and `observe-views.ts:2778-2780` turns a false flag into an actionable alert line (`operator not qualified`, `no field daylight`).

`src/farmbench/engine/observe-views.ts#workerView:2564-2600` additionally publishes worker fatigue and two more live `operatorQualifiedForOperation` calls for milking/operation readiness.

## What is broken or missing [source-verified]

- **F1** — the view exposes booleans only. There is no `reason`, required specialty, required certification, skill floor, daily-shift remaining, spend-limit, or daylight-hours field. An agent that sees `operatorQualified: false` cannot tell whether to train, certify, rest, re-assign a specialty, or wait for daylight.
- **F2** — `daylightLegal` is a single boolean derived from `fieldHours`; no `daylightHours`, `sunrise`, `sunset`, or phase-overlap number reaches the agent. "Schedule near the daylight edge" is therefore unplannable from the public surface.
- The tool catalog (`lat.md/tool-catalog.md#Observation and memory`) advertises `get_work_orders` but does not state that gate reasons are absent; no `get_operator_readiness` tool exists.

## Fix

Extend `WorkOrderObservation` with `operatorGateReasons: string[]` produced by a new exported `operatorQualificationReasons(...)` beside `operatorQualifiedForOperation`, reusing the same predicates so the reason cannot drift from the gate. Add `daylightHours`, `fieldHours`, `sunriseHour` and `sunsetHour` from `phaseCapacity` to the same view. Register a `get_operator_readiness` read-only observe tool that projects worker skill, specialty, certifications, spend limit, fatigue and daily booked hours. Update `lat.md/tool-catalog.md#Observation and memory` accordingly.
