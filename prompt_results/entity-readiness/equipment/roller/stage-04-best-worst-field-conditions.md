# Stage 04 — Best and worst field conditions

**Stage question:** Does rolling on a trafficable, correctly moist seedbed firm it, while mud/frost/crust/compaction are penalised, with persisted condition and weather (not caller labels) driving the multipliers?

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
| Cold 4 / mild 0.5 | `engine/machinery.ts:181`; `machinery-system.ts:449-450` | source-verified | true |
| Grounding from persisted condition | `engine/machinery.ts:705` (`machineGrounded`) | source-verified | true |
| Work-rate factor from condition | `engine/machinery.ts:374-388` | source-verified | true |
| Trafficability visible / gate | `tools/registry-work-orders.ts` `workWindowGateForOrder`; field status views | source-verified | true |
| Wet roll caps crust and costs emergence | `engine/crop-operations.ts:2010-2030` | source-verified | true |

## Trace

`get_field_status`/`get_machinery_status` -> `start_work_order` window gate -> scheduler `workWeatherContext` -> wear/fuel multipliers -> roll completion (crust settlement) -> persisted.

## Specifics and gaps

- A wet in-window roll is not refused by the roll branch; it is penalised (crust penalty), which is a deliberate design choice and is disclosed by the resulting stand state.
