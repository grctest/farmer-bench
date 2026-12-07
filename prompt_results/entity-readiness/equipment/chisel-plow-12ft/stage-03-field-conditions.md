# Stage 03 — Best and worst field conditions

**Stage question:** Are wet/frozen conditions refused or priced, and does the agent see moisture and trafficability before committing?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Mud wear x2.5, frozen x1.6, forced x1.5 | `engine/machinery.ts:175-190`, `:193` (`weatherWearMultiplier`) | source-verified | true |
| Mud/frozen fuel uplift 15%/5%, forced +10% | `engine/machinery.ts:183-190`, `:219` (`terrainFuelUplift`) | source-verified | true |
| Untrafficable field refused unless overridden | `tools/registry-work-orders.ts` `workWindowGateForOrder` | source-verified | true |
| Forced work carries `trafficOverride` into settlement | `engine/scheduler/index.ts:2355-2360` | source-verified | true |
| Trafficability reason visible in field status | `engine/observe-views.ts`; `engine/land` trafficability seam | source-verified | true |

## Trace

`get_field_status`/`get_machinery_status` expose soil saturation, temperature and trafficability -> `start_work_order` calls `workWindowGateForOrder(state, operation, field.trafficable || trafficOverride)` -> refusal code or order -> scheduler computes `weatherWearMultiplier` and `terrainFuelUplift` from `workWeatherContext` -> wear/fuel posted -> persisted field state.

## Specifics and gaps

- A waterlogged pass still executes if forced, but it adds mud wear and fuel and the till branch adds +0.15 compaction base when saturation > 0.85 (`engine/crop-operations.ts:1719-1722`), so forcing is consequential rather than free.
