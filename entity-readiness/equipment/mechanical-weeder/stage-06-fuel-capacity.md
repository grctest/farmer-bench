# Stage 6 — Operation, capacity, buffers and refuel

**Gate result: Partially functional** (source-verified). Fuel pricing, bulk tiers, reserve enforcement and dry-tank pauses are wired; however cash for diesel is posted twice, the base observation cannot see tank litres, and capacity is caller-supplied rather than catalog-derived.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 120¢/L + 15¢ delivery, 2% at 500 L, 5% at 1000 L | `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`, `FUEL_BULK_DISCOUNT_TIERS` 1000→0.05 / 500→0.02 (`engine/fuel-pricing.ts:4-12`); `fuelDeliveryCostCents` (`#fuelDeliveryCostCents`, 30-42); `deliveredFuelPriceCentsPerL` (`engine/machinery.ts#deliveredFuelPriceCentsPerL`, 797-808) | SV |
| 5 L reserve enforced before work | `FUEL_TANK_RESERVE_L = 5` (`machinery.ts:819`); `fuelBurnAgainstReserve` (`#fuelBurnAgainstReserve`, 912-932) caps burn at usable litres; `dry` flag pauses the active order in `createMachinerySystem.run` (`machinery-system.ts:253-289`) with reason `machine refuel — tank dry`; `FUEL_RESERVE_LOW` notice (`machinery-system.ts:923-952`) | SV |
| Condition / service / weather scale field capacity | `machineWorkRateFactor(machine.condition)` scales productive hours (`scheduler/index.ts:598-602`); `machineHoursUntilService` is observable (`machinery.ts#machineHoursUntilService`, 155-163) but does **not** scale capacity; `terrainFuelUplift`/`weatherWearMultiplier` scale burn/wear (`machinery-system.ts:192-202`). Width/speed come from caller arguments with 6 m / 6 kph defaults (`registry-work-orders.ts:316-325`), not the catalog's 6.1 m / 8 kph → MW-25-08. | SV |
| Partial field stops at stored boundary | Coverage/cell masks and `advanceWorkOrder` (`engine/scheduler/work-orders.ts#coverageGridForOrder`, `#rasterizeOrderCoverage`, `#advanceWorkOrder`; `lat.md/scheduler.md` documents acres-exact progress) — implemented; no weeder-specific defect found. | SV |
| Empty tank queues refuel rather than silently completing | `dry` set pauses the order (`machinery-system.ts:276-288`) and `FUEL_RESERVE_LOW`/`FUEL_GELLING_RISK` notices name `refuel` (`machinery-system.ts:867-952`; `observe-alerts.ts:919-950`). Refuel with `source: 'pump'`/`yard` and `grade: summer|winter` is in `refuelToolEntry` (`machinery-logistics.ts:182-472`). | SV |
| **Fuel double posting / phantom burn** | `refuel` consumes yard diesel and posts `fuel_expense` debit / `inventory` credit (`machinery-logistics.ts:369-417`), and next-morning delivery posts `prepaid_expenses` debit / `cash` credit (`#scheduleFuelDelivery`, 563-584). Separately, every progressed order posts `fuel` debit / `cash` credit for `workOrderFuelBurnL` (`scheduler/index.ts#postWorkOrderCosts`, 1212-1260; call at 1566-1585). The weeder's catalog `fuel_capacity_l: null` keeps it out of the tank regime (`machinery-system.ts#fuelCapacityFor`, 407-413), yet `fuelRateLPerHour` falls back to 12 L/h for an unknown/implement kind (`machinery-system.ts:379-398`), so a weeder-bound order is charged phantom diesel → **MW-25-04**. | SV |
| **Observation cannot see tank litres** | `buildObservation` casts machine fields `fuelL`/`reserveL` (`engine/observe.ts:127-145`), but `MachineState` stores `fuelTankL` and the reserve is `FUEL_TANK_RESERVE_L`; `lowReserveCount` is therefore always 0 in the compact view → **MW-25-12**. `get_machinery_status` is correct (`machinery.ts:260-275`). | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `refuel` action `refuel`, phase `M/A/E`, keys `litres`, `machineId`/`machine_id`, `source`, `grade` in `input-schema-fallbacks.json`; `start_work_order`/`activate_work_order` for pass execution; `get_machinery_status` and `get_observation` for reads. |
| Registration / availability predicate | All in `TOOL_REGISTRY`; refuel has no state predicate, so it is callable with no machine id to order yard diesel (`machinery-logistics.ts:226-229`). |
| Handler | `refuelToolEntry.invoke` (`machinery-logistics.ts:191-470`); `orderYardFuel` (612-666); `scheduleFuelDelivery` (530-610); `consumeDiesel` (668-702). |
| Engine mutation | `machine.fuelTankL`, `machine.winterDiesel`, yard inventory lots, `scheduled` fuel deliveries; order progress via `advanceWorkOrder`; `dry`/`lowReserve` pauses. |
| Scheduler / Night caller | `deliverDueFuel` runs every machinery tick and materialises due deliveries on morning (`machinery-system.ts:535-612`); `createMachinerySystem.run` draws tanks (`154-260`); `postWorkOrderCosts` posts cash (`scheduler/index.ts:1548-1585`). |
| Persisted state / invariants | `machine.fuelTankL/fuelCapacityL/winterDiesel`, yard diesel inventory lots, `scheduled` delivery ids; `assertStateInvariants` checks non-negative inventory quantities/values, unique scheduled ids and ledger/cash balance. |
| Observation / alert | `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `MACHINE_DELIVERED`; compact `Observation.fuel` currently broken (MW-25-12). |
| Ledger / NAV settlement | Two cash debits for one physical litre stream (MW-25-04); NAV machinery bucket unaffected by tank litres; yard diesel is an inventory asset (`scoring.ts:452-456`). |
| Source symbols | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`; `machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`, `#machineFuelBurnL`; `machinery-logistics.ts#refuelToolEntry`, `#scheduleFuelDelivery`; `machinery-system.ts#fuelCapacityFor`, `#createMachinerySystem`; `scheduler/index.ts#postWorkOrderCosts`. |

## Gate assessment

- **Exposed / Reachable** — pass.
- **Executed** — pass for refuel, reserve and pauses.
- **Effective** — partial: physical burn and cash expense are not single-sourced (MW-25-04); capacity is caller-controlled (MW-25-08).
- **Observable and recoverable** — partial (MW-25-12), though `get_machinery_status` is truthful.
- **Settled and durable** — partial: double posting survives ticks and distorts cash/NAV reconciliation.
- **Repeatable and economical** — not established without a fixed-seed run.

**Evidence class: source-verified.**
