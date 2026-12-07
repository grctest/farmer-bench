# Stage 1 - Orientation

Does the apiary readout expose colony water reserve, dearth floor and the next enabling water action?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `waterL`, `waterStressed`, forage index, dearth ticks and enabling tool appear on apiary rows. |
| Reachable | Yes | `get_observation` and the herd/apiary status tools are registered reads. |
| Executed | Read-only | No mutation in this stage. |
| Effective | Yes | The agent can see when to water and why nectar is limited. |
| Observable/recoverable | Yes | A stressed colony names `manage_bees action=water`. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | Yes | Reads are free relative to the haul cost. |

## Per-stage trace

- **Tool/schema:** `get_observation` apiary slice; `get_herd_status` apiary rows; `get_apiary_quality` projection.
- **Registration/availability:** read-only observe/livestock entries (`lat.md/tool-catalog.md:15`, `21`).
- **Handler:** `projectApiaryBlocks` in `src/farmbench/engine/observe-views.ts:2695`; apiary rows in `src/farmbench/tools/registry/foundation.ts:756`; `apiaryObservationProjection` in `src/farmbench/engine/apiary-quality.ts:1148`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** not applicable.
- **Persisted state/invariants:** `ColonyState.waterL` is optional on the colony seam (`src/farmbench/engine/bees.ts:100-108`); `ApiaryState` carries the persisted `forageDearthTicks` and chore counters (`src/farmbench/engine/bees.ts:256-315`).
- **Observation/alert:** `colonyWaterObservation` returns reserve and `waterStressed = reserve < COLONY_WATER_L_PER_TICK` (`src/farmbench/engine/bees.ts:132-141`). Observation publishes `waterL`, `waterStressed`, an enabling tool when stressed, `forageIndex`, bloom calendar, dearth ticks, honey grade and winter risk (`src/farmbench/engine/observe-views.ts:2729-2831`). `apiaryAlerts` raises the medium water alert with `manage_bees action=water` (`src/farmbench/engine/bees.ts:865-874`) and the starvation alert past the dearth grace window (`src/farmbench/engine/bees.ts:946-955`).
- **Ledger/NAV:** none in this stage.
- **Source symbols:** `colonyWaterObservation`; `projectApiaryBlocks`; `apiaryObservationProjection`.
- **Evidence class:** source-verified.

## What works

The agent can see the reserve, whether it is stressed, the current forage index, whether dearth has persisted past grace, and the exact water tool to call. The dearth floor is represented through `forageIndex` and `forageDearth` rather than as an unexplained raw constant, which is usable orientation.
