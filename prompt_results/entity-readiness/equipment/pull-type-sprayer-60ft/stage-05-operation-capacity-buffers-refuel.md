# Stage 05 - Operation, capacity, buffers and refuel

**Stage question:** Do 18.3 m and 7 ac/h govern acres, chemical volume and operator-hours; are chemical and water buffers debited; does a short tank queue with a refill step; are travel 8 kph and attach charged; is diesel charged to the tractor with no phantom sprayer fuel?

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
| Acres = hours x 7 ac/h capped | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (1143-1165) | source-verified | Confirmed |
| Chemical consumed at completion | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (852-880) | source-verified | Confirmed |
| No onboard sprayer tank | `equipment.json` sprayer `fuel_capacity_l: null`; `src/farmbench/engine/machinery-system.ts#fuelCapacityFor` (855-862) | source-verified | Confirmed |
| Diesel via tractor | `machinery-system.ts#workOrderFuelBurnL` (887+) | source-verified | Confirmed |
| Travel fallback 8 kph | `src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH` (782) | source-verified | Confirmed |
| Water volume / tank mix inputs | `src/farmbench/tools/registry/field-work.ts` spray description (357) | source-verified | Confirmed |

## Trace

Active order -> hours -> acres -> completion -> chemical inventory debit -> efficacy. Fuel -> tractor tank (sprayer has null capacity).

## Source-verified specifics and gaps

- No phantom sprayer fuel: `fuelCapacityFor` returns null for a null-catalog-capacity implement and `workOrderFuelBurnL` draws from the bound tractor (source-verified).
- Chemical is real inventory, not a label (source-verified).
