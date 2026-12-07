# Stage 3 — Partner enterprise work

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Shared capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified | Resource pool from state. |
| Capacity at dispatch | `src/farmbench/runner/dispatcher.ts:397,1440`; `registry-work-orders.ts:2549` | source-verified | Work orders bind against the same pool. |
| Work orders | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | One scheduler for both domains. |
| Action capacity tool | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified | Agent can read capacity. |
| Grazing | `src/farmbench/engine/grazing.ts#grazePaddock`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified | Standing cover consumed with rest limits. |

## Trace

- Exposed: planting/harvest/forage/livestock work all enter the scheduler registry.
- Reachable: qualification is checked by the scheduler; capacity is published.
- Executed: `runScheduler` activates work orders against shared resources.
- Effective: one enterprise can contend for the same labour/machinery pool as the
  other (documented shared-resource contention), which is the intended seam.
- Observable: `get_action_capacity` exposes remaining resources.

## Verdict

**Fully functional (source-supported).** Shared capacity is a single state-derived pool used by both domains. Runtime not re-probed.
