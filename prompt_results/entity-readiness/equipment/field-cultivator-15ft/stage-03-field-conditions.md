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
| Mud x2.5, frozen x1.6, forced x1.5 wear | `engine/machinery.ts:175-190`, `:193` | source-verified | true |
| Mud/frozen fuel uplift plus forced | `engine/machinery.ts:183-190`, `:219` | source-verified | true |
| Untrafficable refused unless overridden | `tools/registry-work-orders.ts` `workWindowGateForOrder` | source-verified | true |
| Forced work settles extra wear/fuel | `engine/scheduler/index.ts:2355-2360` | source-verified | true |
| Wet pass adds compaction base | `engine/crop-operations.ts:1719-1722` | source-verified | true |

## Trace

`get_field_status`/`get_machinery_status` expose saturation, temperature, trafficability -> `start_work_order` window gate -> scheduler weather context -> wear/fuel multipliers -> persisted field and machine state.

## Specifics and gaps

- Forcing a pass is consequential (extra wear, fuel and wet-smear compaction), not a free override.
