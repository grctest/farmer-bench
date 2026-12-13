# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `plant_field` / `start_work_order`; `refuel`/`refuel_machine`. |
| Seed buffer | Seed requirement carried on the plant effect; `consumeSeedInventoryForPlantOrder` at dispatch (`scheduler/index.ts:1419-1455`); a shortage leaves the order queued with `order_input` as the recovery action (lat.md/scheduler.md#Work orders). Seed lots are unit-checked and eligibility-gated (`registry-work-order-planting.ts:1040-1145`). |
| Seed rate | 2200 lb/ac from the potato catalog; quantity settled in the lot's unit. |
| Fuel | 120¢/L + 15¢ delivery, 5%/2% bulk tiers, 5 L reserve at activation and during work (`machinery.ts`, `machine-capability.ts:290-305`). |
| Dry tank | Pause `machine refuel — tank dry` (`machinery-system.ts:598-608`). |
| Rate scaling | `machineWorkRateFactor` × attachment condition × `(1 − slip)` (`scheduler/index.ts:1096-1105`). |
| Capacity | 3 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Partial field | Acreage-exact `progressPct` / `remainingDistanceKm` (`work-orders.ts:1142-1186`). |
| Persisted state | Seed inventory lots, order coverage, machine fuel. |
| Observation | Queued-order reason with `order_input`; low-fuel notices. |
| Ledger / NAV | Seed expense posted once when the order first binds; diesel posts fuel/inventory. |
| Evidence class | source-verified. |

## Assessment

The seed hopper is the buffer and it is real: dispatch consumes matching seed lots and refuses to start without them, keeping the order queued with an actionable input tool. Diesel follows the published price/reserve rules, and a partial field stops at the stored boundary.

## Gaps

None.
