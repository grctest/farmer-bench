# Stage 03 - Best and worst field conditions

**Stage question:** Do `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse `plant` on an untrafficable field; do mud/frozen/forced multipliers apply; does the agent see soil temperature, moisture and trafficability before committing so 9 ac/h is a real, risk-weighted window?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Grounded below 40 | `src/farmbench/engine/machinery.ts#machineGrounded` (705-707), `#GROUNDED_CONDITION` (636) | source-verified | Confirmed |
| Mud x2.5 / frozen x1.6 / forced x1.5 | `#weatherWearMultiplier` (193-216) | source-verified | Confirmed |
| Soil context from persisted state | `src/farmbench/engine/machinery-system.ts#workWeatherContext` (155-200) | source-verified | Confirmed |
| Trafficability assessed | `src/farmbench/engine/work-windows.ts` (188-290) | source-verified | Confirmed |
| 9 ac/h drives acres | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (1147) | source-verified | Confirmed |
| Capacity not in primary observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Gap (Low) |

## Trace

Soil -> weather context -> wear/fuel. Work window -> trafficability -> pause/refuse. Rate -> `advanceWorkOrder`.

## Source-verified specifics and gaps

- Bad-ground work is priced and can be refused (source-verified).
- The higher capacity increases exposure to a late breakdown, but that is modelled only through the shared acres/condition math, not a separate swing-risk term. Capacity itself is not surfaced in the primary observation (Low).
