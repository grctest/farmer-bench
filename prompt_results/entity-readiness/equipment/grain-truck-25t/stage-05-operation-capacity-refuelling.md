# Stage 5 — Operation, capacity, buffers and refuelling (`grain_truck_25t`)

Verdict: **Partially functional**. The 2,000 L yard tank, 120¢+15¢/L quote, 500 L/1000 L bulk tiers, 5 L reserve, elevator queue wait and freight are live and caller-proof; distance fuel, the truck-slot floor and booking rollback are not.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `refuel` integer litres, yard 2,000 L with 5 L reserve, pump +20¢/L | Confirmed | source-verified | `tools/registry/machinery-logistics.ts:182-519`; `engine/machinery.ts:813-819,877-932` | Executed |
| 120¢/L + 15¢/L delivery; 2% at 500 L, 5% at 1000 L | Confirmed | source-verified | `engine/fuel-pricing.ts:4-23,30-42`; `engine/machinery.ts:843-874` | Effective |
| Queue wait is a real time/idle cost; `SLOT_FULL` gives next day | Confirmed | source-verified | `engine/elevator.ts:43,87-98,139-164,415-469`; `tools/registry/logistics.ts:853-932,1058-1066` | Effective |
| `settle_elevator` ignores caller price on the live lot path | Confirmed | source-verified | `tools/registry/logistics.ts:942-1085` (`:1033-1041`) | Effective |
| 0.35 L/km distance fuel against 300 L tank | **Gap (GT-001)** | source-verified | `catalog/data/equipment.json:257,268`; `engine/machinery-system.ts:379-398` | Effective |
| Failed work-order creation after booking consumption leaves the slot used | **Gap (GT-005)** | source-verified | `tools/registry/logistics.ts:721-753`; `tools/registry-work-orders.ts:184-313` | Effective |
| Truck slots bind against serviceable trucks | **Gap (GT-010)** | source-verified | `engine/scheduler/capacity.ts:42-46,80-109`; `engine/scheduler/index.ts:730-738` | Effective |

## Full trace

**Public tool / action + exact schema.** `refuel` (`tools/registry/machinery-logistics.ts:182-519`; closed generated schema: `machineId`/`machine_id`, `litres`, `source`, `grade`). `schedule_delivery` (`tools/registry/logistics.ts:853-932`; `dest`, `deliveryDay`, `bushels`/`qty`). `haul_load` (`:617-852`), `settle_elevator` (`:934-...`), `get_elevator_matrix` (`:494-611`). All via `tools/registry.ts:243-256`.

**Registration / availability predicate.** Single entries in `logisticsToolEntries` (`:615`) and `machineryToolEntries` (`machinery.ts:180`); assembled/sorted and duplicate-checked at `registry.ts:380-441`; `availableToolsForState` (`:498-517`) applies no cash/capacity precondition — handlers gate cash, capacity and fuel themselves.

**Handler → engine mutation.** `refuel` requires `Number.isSafeInteger(litres) && litres > 0` (`:194-197`), reads `dieselQuoteCentsPerL` from the catalog diesel product plus shock/macro factors (`:214-225`), caps fill at `fuelCapacityL`/`defaultFuelCapacityL` (`:240-260`), supports winter-grade swap on a full tank (`:246-260`), posts pump cash at `fuel_expense`/`cash` with `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (`:261-290`) or draws FIFO yard diesel (`:668-702`); yard restock posts `prepaid_expenses`/`cash` and schedules next-morning delivery (`:530-666`), materialised by `deliverDueFuel` at `engine/machinery-system.ts:536-612`. `schedule_delivery` checks `ELEVATOR_DAILY_BU_CAP` and returns `SLOT_FULL` + `nextAvailableDay` (`:887-913`). `haul_load` computes `truckLoadsForBushels`, `freightCostCents` and `elevatorQueueCost` (`:702-716`), consumes the booking (`:721-741`), creates and activates a haul work order (`:742-787`) and posts freight (`:788-814`).

**Scheduler / Night caller.** `engine/machinery-system.ts:154-155` delivers fuel and completes repairs each tick; tank draw happens for the active order at `:192-203,253-258`; dry/low-reserve orders are paused at `:276-288`. `capacityResourcesForState` (`engine/scheduler/capacity.ts:80-109`) derives `trucks` as `Math.max(base.trucks, serviceableTrucks)` with `base.trucks = 1` default (`:42-46`), so the floor never falls to zero.

**Persisted state + invariants.** `scheduled` `fuel_delivery`/`delivery` items carry due-day, amount, product and lot id; `fuelTankL ≤ fuelCapacityL` and non-negative finite litres at `invariants-foundation.ts:315-321`; safe-integer dollars at `invariants.ts:896-903`; unique IDs at `invariants.ts:795-842`.

**Observation / alert.** `FUEL_RESERVE_LOW` (`machinery-system.ts:923-952`), `FUEL_DELIVERED` (`:598-608`), `get_machinery_status.usableFuelL`/`setupHint` (`machinery.ts:265-275`), queue metrics in `haul_load.data` (`logistics.ts:832-847`) and `get_elevator_matrix`.

**Ledger / NAV settlement.** Yard order debits `prepaid_expenses` then credits `inventory` on arrival (`machinery-system.ts:567-609`); engine consumption debits `fuel` and credits `inventory` (`engine/machinery.ts:770-794`); freight debits `marketing`/credits `cash` (`logistics.ts:788-814`); queue idle is priced into the settlement/delivery path (`logistics.ts:1065-1079`, `markets-tool-sell-spot.ts:453-454`). Caller price args on `settle_elevator` are accepted but ignored on the lot path (`logistics.ts:1033-1041`).

**Exact source symbols.** `tools/registry/machinery-logistics.ts:182-519,530-702`; `tools/registry/logistics.ts:494-611,617-852,853-932,934-1085`; `engine/fuel-pricing.ts:4-42`; `engine/machinery.ts:813-819,843-874,877-932,770-794`; `engine/machinery-system.ts:154-155,192-203,253-288,536-612,919-952`; `engine/elevator.ts:43,87-98,139-164,415-469`; `engine/scheduler/capacity.ts:42-46,80-109`; `engine/scheduler/index.ts:730-738`; `engine/state/invariants-foundation.ts:315-321`.

**Evidence class.** `source-verified` except catalog row (`committed-artifact`). No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (distance fuel dead, slot floor, booking rollback) · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
