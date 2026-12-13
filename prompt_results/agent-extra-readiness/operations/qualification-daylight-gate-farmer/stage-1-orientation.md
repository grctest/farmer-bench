# Stage 1 - Orientation

## What the agent can see before binding

- `get_observation` -> `Observation.workOrders` (`src/farmbench/engine/observe.ts:2868`) with `WorkOrderObservation` fields including `operatorQualified`, `operatorFatigue`, `daylightLegal` (`observe.ts:1651-1685`). These are filled by `observe-views.ts` from live engine state: `operatorQualifiedForOperation` at `observe-views.ts:1654`, `daylightLegal` from `phaseCapacity(...).fieldHours > 0` at `:1662-1665`.
- `readiness` view per employed hand: role, skill, fatigue and certifications (`lat.md/tools.md#Observations`; `crewReadiness`).
- `get_action_capacity` publishes `schedulableCrew`, `effectiveCrew`, `boundMachines`, owner-hours status and paused-order `predictedClearTick` (`src/farmbench/tools/registry/scheduler.ts:262-340`).
- `get_workforce` / `manage_workforce` status publishes skill floors and specialties (`registry/workforce.ts` via `workforceToolEntries`).

## What works

Qualification, fatigue and daylight truth is projected into the observation rather than being hidden state, so the agent can check a binding before it happens.

## What is missing

- `daylightLegal` is a boolean per order, not a per-operator window; the agent cannot see the sunrise/sunset hours directly (F3 note in [findings-and-fixes.md](findings-and-fixes.md)).
- The owner's wellbeing score gate used by activation is not shown alongside `operatorQualified` (F2).
