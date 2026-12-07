# Stage 05 - Operation, capacity, buffers and refuel

**Stage question:** Do 6.1 m and 5 ac/h govern acres per day; does the order debit seed inventory and operator-hours and advance only the allowed acres; is diesel charged through the tractor (no phantom implement tank); are travel at 8 kph and attach time charged; does a short seed buffer queue with an actionable tool instead of minting a stand?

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

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Acres = hours x rate, capped by remaining | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (lines 1143-1165) | source-verified | Confirmed |
| Condition scales productive hours | `src/farmbench/engine/scheduler/index.ts` lines 1027-1037 | source-verified | Confirmed |
| Tractor fuel, not implement fuel | `equipment.json` planter `fuel_capacity_l: null`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | source-verified | Confirmed |
| Travel speed fallback 8 kph | `src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH` (line 782) | source-verified | Confirmed |
| Attach time charged | `src/farmbench/tools/registry-work-order-activation.ts` lines 1131-1147 | source-verified | Confirmed |
| Seed consumed at completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (seed lot/consistency checks) | source-verified | Confirmed |

## Trace

Active order -> `fieldHours` minus switch -> `productiveHours = hours * workRateFactor(machine) * workRateFactor(attachment) * (1 - slip)` -> `advanceWorkOrder` -> progress/acres -> completion -> `applyCropWorkOrderCompletion` consumes seed, writes stand. Fuel -> `workOrderFuelBurnL` against the tractor's tank.

## Source-verified specifics and gaps

- Capacity is not a catalog-only number: it drives the acres advanced each tick (source-verified).
- The planter has no onboard fuel regime; diesel is the tractor's (source-verified).
