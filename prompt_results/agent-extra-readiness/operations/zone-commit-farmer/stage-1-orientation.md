# Stage 1 - Orientation

Does the agent see zone coverage and the current field multiplier before committing?

## What works

- Zone coverage is visible on the work order: the raw order carries `zones`, `zoneProgress`, `committedZones` and `coverage` (`workOrderCoverageView`, `src/farmbench/engine/scheduler/work-orders.ts:1386-1403`), and the observation's work-order slice includes `zoneId`, `zoneProgress` and `doneAcres` (`src/farmbench/engine/observe.ts:1651-1680`; `src/farmbench/engine/observe-views.ts:4183-4205`).
- The field observation exposes the scalar inputs the commit changes: `residueKgHa`, `stoneLoad`, `stoneAfterPick`, `weedStage`/`weedPressure`, soil fields and zone stand rows (`src/farmbench/engine/observe.ts:1007-1060`).
- `get_work_orders` returns the full order rows (`src/farmbench/tools/registry/observe.ts:444-470`), so `committedZones` is readable before acting.
- The scheduler publishes the `ZONE_COMPLETE` event per commit (stage 3), and `notifyZoneCommits` dirties the roll-up cache so the next read is fresh (`src/farmbench/engine/scheduler/index.ts:1163-1168`).

## What is broken or missing

- **`FB-06-04` (Low): the "current field multiplier" is not a published value.** The agent sees residue, stone load and weed pressure, but not the multiplier that will be composed, nor the per-zone factor that a commit will apply. It can only infer the effect from the operation's known constants (0.5 residue for till, etc.) and diff observations afterwards.
- Zone commit effects are applied to `zoneFieldState` inside the tick, but the compact observation drops terminal orders and does not carry `committedZones` (`src/farmbench/engine/observe-views.ts:4183`; `WorkOrderObservation` `observe.ts:1651-1680`), so a completed zone's commit bit is only visible through raw `get_work_orders`.

## How to fix

- Add `committedZones` and a `zoneComposition` view (`{operation, factorPerZone, composedFactor}`) to `WorkOrderObservation`, derived from `workOrderCoverageView` and `zoneFactor`.
- Include `committedZones` in the field slice or the notice the commit emits.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1386-1403`; `src/farmbench/engine/observe.ts:1007-1060,1651-1680`; `src/farmbench/engine/observe-views.ts:4183-4205`; `src/farmbench/tools/registry/observe.ts:444-470`; `src/farmbench/engine/scheduler/index.ts:1163-1168`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/engine-support.md#Zone commits and spatial health`.
- Runtime: not re-probed.
