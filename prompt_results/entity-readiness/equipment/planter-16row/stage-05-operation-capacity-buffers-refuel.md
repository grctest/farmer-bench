# Stage 05 - Operation, capacity, buffers and refuel

**Stage question:** Do 12.2 m and 9 ac/h govern acres consumed so a late breakdown exposes more unplanted ground; does the order debit seed and operator-hours and advance only the allowed acres; is a 9 ac/h seed buffer enforced; are travel at 8 kph and attach charged; is diesel charged through the tractor?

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
| Acres = hours x 9 ac/h capped | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (1143-1165) | source-verified | Confirmed |
| Condition scales hours | `src/farmbench/engine/scheduler/index.ts` (1027-1037) | source-verified | Confirmed |
| Tractor fuel only | `equipment.json` planter_16row `fuel_capacity_l: null`; `machinery-system.ts#workOrderFuelBurnL` | source-verified | Confirmed |
| Travel fallback 8 kph | `src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH` (782) | source-verified | Confirmed |
| Seed debit at completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Confirmed |

## Trace

Active order -> `productiveHours` -> `advanceWorkOrder` -> completion -> seed consumed, stand written. Fuel -> tractor tank.

## Source-verified specifics and gaps

- Capacity is used, not catalog-only (source-verified). No implement fuel mint (source-verified).
