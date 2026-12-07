# Stage 03 — Best and worst field conditions

**Stage question:** Are wet/frozen conditions refused or priced, and does the agent see moisture, compaction depth and trafficability before committing?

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
| Mud x2.5, frozen x1.6, forced x1.5 | `engine/machinery.ts:175-190`, `:193` | source-verified | true |
| Fuel uplift for mud/frozen/forced | `engine/machinery.ts:183-190`, `:219` | source-verified | true |
| Trafficability gate | `tools/registry-work-orders.ts` `workWindowGateForOrder` | source-verified | true |
| Deep compaction visible in field views | `engine/observe-views.ts:2023-2028` | source-verified | true |
| Wet pass adds compaction base | `engine/crop-operations.ts:1719-1722` | source-verified | true |

## Trace

`get_field_status` exposes `deepCompaction`, `rootingDepthCm`, saturation and temperature -> `start_work_order` window gate -> scheduler weather context -> wear/fuel multipliers -> persisted state.

## Specifics and gaps

- Deep work in wet conditions is penalised (wet smear base + wear), so the window decision is real.
