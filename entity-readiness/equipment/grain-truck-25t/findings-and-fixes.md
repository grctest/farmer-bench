# Findings and fixes — grain truck + trailer (25 short tons) (`grain_truck_25t`)

All findings are `source-verified` against current `src/farmbench/**`. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/mint/crash, High = advertised capability dead or materially misleading / major compliance gap, Medium = partial mechanic / hidden state / agent friction, Low = localized schema/doc/helper drift.

## GT-001 — High — 0.35 L/km distance fuel is catalog-only; truck burns 10 L/h

- **Evidence.** `catalog/data/equipment.json:257,268` publishes `fuel_l_per_km: 0.35` and `fuel_capacity_l: 300`. `catalog/equipment.ts:104` validates the field, but no other module reads it (`grep fuel_l_per_km` returns only the schema declaration). `engine/machinery-system.ts:54-62` (`MachineryEquipmentView`) does not include the field; `fuelRateLPerHour` (`:379-398`) falls back to `FALLBACK_BURN_L_PER_H.truck = 10` because the truck's `fuel_l_per_hour` is null. Orders carry `totalDistanceKm`/`remainingDistanceKm` (e.g. `tools/registry/machinery-configure.ts:383-386`) but `workOrderFuelBurnL` (`:432-455`) and the machinery tick (`:192-203`) multiply **hours** by that L/h rate. `engine/scheduler/index.ts:1566-1585` posts the same hours-based cost.
- **Impact.** A 100 km haul at 80 km/h burns ~12.5 L (10 L/h × 1.25 h) instead of the advertised 35 L; the published cost driver never reaches the ledger or the tank. This changes NAV and the refuelling cadence materially.
- **Fix (exact symbols).** Add `fuel_l_per_km: number | null` to `MachineryEquipmentView` (`engine/machinery-system.ts:54-62`); in `fuelRateLPerHour` (`:379-398`) return a distance rate for `kind === 'truck'`, and change `workOrderFuelBurnL` (`:432-455`) and the machinery tick draw (`:192-203`) to compute `deltaKm = order.totalDistanceKm - lastChargedDistanceKm` for `haul`/`transport_machine` and call `machineFuelBurnL(deltaKm, rateLPerKm, uplift, …)`; persist the charged distance seam on the order and post once through `fuelConsumptionPosting` (`engine/machinery.ts:770-794`).
- **Positive regression.** With seed 3, a 100 km `haul` with a full 300 L tank lowers `fuelTankL` by exactly 35 L (× terrain uplift if muddy) and posts the matching `fuel`/`inventory` ledger pair.
- **Negative regression.** A zero-distance (already-at-bucket) haul burns 0 L, and a 900 L-equivalent request cannot drive `fuelTankL` below `FUEL_TANK_RESERVE_L = 5` (`engine/machinery.ts:912-932`).

## GT-002 — High — GVW and Feb–Apr spring-axle limits are dead; payload is never a gate

- **Evidence.** `engine/calibrated-livestock.ts:445` (`grossVehicleWeightLb: 80_000`), `:446-447` (`springFrostAxleLimitLb.max 15_000`, months 2–4) and helpers `springFrostRestrictionsActive`/`axleLimitLb` (`:476-489`) are re-exported from `engine/machinery.ts:3-9` but have **no caller** in `src/`. `catalog/equipment.ts:106` validates `payload_tons` with no reader; `engine/elevator.ts:27,35,50-57` hardcodes 25 short tons for freight pricing only. `tools/registry/logistics.ts:702-704,832-840` computes loads and reports capacity but refuses nothing; `engine/scheduler/machine-capability.ts:68-220` has no weight/axle check. Only the 150-mile CDL exemption is live (`engine/task-assignments.ts:274-304`; `scheduler/index.ts:293-305`).
- **Impact.** An over-GVW or spring-frost-axle-violating haul is silently priced into extra truckloads instead of being refused — a major compliance gap and materially misleading advertisement.
- **Fix (exact symbols).** Add `payloadTons` to `MachineCapabilityCatalog` (`engine/scheduler/machine-capability.ts:14-27`) from the catalog `payload_tons`, and add a `haulComplianceVerdict` in `engine/scheduler/index.ts` near `operatorQualifiedForOperation` (`:239-307`) that reads `CALIBRATED_MACHINERY.grossVehicleWeightLb`, `axleLimitLb(weatherMonth)` and the bound truck's payload and returns `GVW_BREACH`/`AXLE_FROST_LIMIT`/`PAYLOAD_EXCEEDED` with `enablingTool:'reduce_bushels'|'reschedule'`; invoke it from both `activate_work_order` and scheduler auto-dispatch, and add the codes to `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.
- **Positive regression.** A 25-short-ton load in July with a serviceable `grain_truck_25t` binds and moves grain to the elevator.
- **Negative regression.** The same bushels in March, or any order whose declared axle/GVW exceeds the limits, returns the specific code with `state` unchanged (no lot moved, no freight posted, no hours consumed).

## GT-003 — Medium — 500 km service arm is dead; `standard` never records distance

- **Evidence.** `engine/machinery.ts:338` defines `MACHINE_SERVICE_DISTANCE_KM = 500` and `:405-408` `machineServiceOverdue` checks only `machineHoursUntilService`. `recordMachineDistanceKm` (`:1375-1390`) returns the machine unchanged unless `rulesetId === 'realism_v1'`, and its only caller is the realism-only `applyMachineOdometer` (`engine/machinery-system.ts:973-988`). The `odometerKm` seam (`engine/state/land-state.ts:73-77`) therefore stays absent in default runs, and no code reads it for service due.
- **Fix (exact symbols).** Extend `recordMachineDistanceKm` to accept a distance delta and accumulate in all rulesets for `haul`/`transport_machine` orders (call from `engine/machinery-system.ts:249-259` using the GT-001 distance delta), and extend `machineServiceOverdue`/`machineHoursUntilService` consumers (`engine/observe-alerts.ts:717-721`, `engine/shop.ts:209`) with an odometer-vs-`MACHINE_SERVICE_DISTANCE_KM` check; reset both clocks in `runScheduledMaintenance` (`machinery-system.ts:1190-1195`).
- **Positive regression.** A season accumulating 500 km raises `serviceDue` and `shop:due_service` without 100 extra engine-hours.
- **Negative regression.** 499 km with <100 h leaves service not due; `standard` state hash changes only for runs that actually haul (no phantom odometer on zero-distance work).

## GT-004 — Medium — binding checks fleet capability, not the bound machine

- **Evidence.** `engine/scheduler/machine-capability.ts:107-118` builds `fleetCaps` from **all** catalog machines and accepts the order when any machine has the operation; the per-machine capability check at `:122-140` is limited to `spray` and `harvest`. The haul activation in `tools/registry-work-order-activation.ts:563` uses the same gate. A tractor can therefore be bound to `haul` as long as any truck row exists in the catalog.
- **Fix (exact symbols).** In `machineCapabilityVerdict` (`:119-140`), when `boundEquip !== undefined`, require `boundEquip.capabilities.includes(order.operation)` for `haul`, `unload_grain` and `transport_machine` too, returning `NO_CAPABLE_EQUIPMENT` with the machine id; keep the `capableOwned` fallback only for the documented spray/harvest case.
- **Positive regression.** `grain_truck_25t` binds to a `haul` order and a 25 t load moves.
- **Negative regression.** A fleet whose only truck is undelivered/out-of-service, or an explicitly bound tractor, is refused `NO_CAPABLE_EQUIPMENT` with no work order activated.

## GT-005 — Medium — `haul_load` burns a delivery booking on a failed work-order create

- **Evidence.** `tools/registry/logistics.ts:721-741` produces `bookedState` with reduced booking quantities; `createOperationWorkOrder(bookedState, …)` (`:742-753`) returns `result.state = bookedState` on every early failure (`tools/registry-work-orders.ts:194-313`, e.g. `FIELD_IS_ENERGY_SITE`, `CAPACITY_EXCEEDED`), and `haul_load` returns that `result` unchanged at `:753`. Grain, cash and hours are not touched, but the same-day delivery slot is.
- **Fix (exact symbols).** In `tools/registry/logistics.ts:721-753`, call `createOperationWorkOrder` on `state` **before** computing/applying `scheduled`, and only build `bookedState` when `result.code === 'OK'`; otherwise return the original `state` with the rejection.
- **Positive regression.** A valid `schedule_delivery` + `haul_load` pair consumes exactly the booked bushels and creates one active/queued haul order.
- **Negative regression.** A `haul_load` on an energy-site field or over-capacity acres returns its rejection with `scheduled` identical to the pre-call state.

## GT-006 — Medium — contractor hauling is not a grain-moving fallback

- **Evidence.** `tools/registry/machinery.ts:1224-1235` maps `hauling`/`trucking` to operation `haul`, but the immediate path (`:1237-1406`) only posts `contractor_expense`/`cash`, optionally wears the first serviceable machine and appends a completed work order with **no `effectData`** (`:1369-1390`). `applyHaulWorkOrder` (`engine/crop-haul.ts:24-109`) is never called for contractor hauls.
- **Fix (exact symbols).** Extend `hire_contractor` to accept `lotId`/`bushels`/`dest` for `hauling`/`trucking`, build `effectData.kind:'haul_grain'`, and call `applyHaulWorkOrder(next, contractorOrder, effectData, next.clock)` before the ledger post; when no lot is supplied, return `ENABLING_TOOL_REQUIRED` with `enablingTool:'schedule_delivery'`. The wear/fuel debit should use the contractor identity (`machineId:'CONTRACTOR'`) rather than an arbitrary owned machine.
- **Positive regression.** With the owned truck `outOfService`, a booked contractor haul moves a bushel lot into `ELEVATOR_RECEIVING_STRUCTURE_ID` and can be settled.
- **Negative regression.** A contractor haul with no lot or no booking posts no cash and creates no elevator lot; a rejected haul never increments `elevator.tickets`.

## GT-007 — Medium — observation fuel view reads nonexistent fields

- **Evidence.** `engine/observe.ts:127-146` maps `machine as { fuelL?, reserveL? }`, producing `fuelL: view.fuelL ?? 0` and `reserveL: view.reserveL ?? 0` for every machine. Real state uses `fuelTankL` and `FUEL_TANK_RESERVE_L` (`engine/machinery.ts:819,889-905`); `buildObservation` therefore reports 0/0 for all machines and counts every machine in `lowReserveCount` (0 ≤ 0). `get_machinery_status` uses the correct helper (`tools/registry/machinery.ts:265-271`).
- **Fix (exact symbols).** Replace the cast block at `observe.ts:127-137` with `lowFuelReserveObservation(machine)` (`engine/machinery.ts:889-905`) mapped to `{ machineId, fuelL: fuelTankL, reserveL: FUEL_TANK_RESERVE_L, usableL, lowReserve }`, and compute `lowReserveCount` from the real flag.
- **Positive regression.** A full 300 L truck tank reports `fuelL:300`, `reserveL:5`, `lowReserve:false`.
- **Negative regression.** A 5 L tank reports `usableL:0`, `alertCode:'FUEL_RESERVE_LOW'` and `lowReserveCount` increments by exactly one.

## GT-008 — Low — `lay_up_machine` closed schema omits advertised aliases/dry_run

- **Evidence.** `tools/registry/machinery-logistics.ts:714-720` declares `{ type:'object', additionalProperties:false, properties:{ machineId } }`; `normalizeToolArgKeys` (`tools/registry-types.ts:276`) maps `machine_id` only **after** validation (`runner/dispatcher.ts:1169-1179` before `:1385-1389`), and `exportToolSchemas` injects `dry_run` for machinery tools (`tools/registry.ts:615-629`) that `validateToolArgs` then rejects against the closed schema.
- **Fix (exact symbols).** Add `machine_id`, `daysUntilFreeze`, `fuelLitres` and `dry_run:{type:'boolean'}` to the `inputSchema` at `machinery-logistics.ts:714-720` (or set `validationInputSchema` with the same keys), keeping `additionalProperties:false`.
- **Positive regression.** `lay_up_machine({machine_id:'<truck>', dry_run:true})` returns a preview with no ledger entry and no `laidUp` stamp.
- **Negative regression.** An unknown key is still rejected with `VALIDATION_ERROR`; a real lay-up posts exactly 8,500¢ once.

## GT-009 — Low — no trailer/securement seam; status never exposes payload

- **Evidence.** `tools/registry/machinery-configure.ts:315-334` stamps only attachment/header/seed-plate/ballast/tyre/weight; no trailer or securement field exists in `engine/state/land-state.ts:20-80`. `catalog/data/equipment.json:266` carries `payload_tons:25` but `tools/registry/machinery.ts:239-300` never publishes it. `tyrePressureKpa` is consumed by soil compaction (`engine/crop-operations.ts:101-140`) only, not by hauls.
- **Fix (exact symbols).** Add `configure.trailerId`/`loadSecured` to `MachineConfigureState` (`engine/state/land-state.ts`) with bounds in `invariants-foundation.ts:267-300`, validate against catalog trailer IDs in `configure_machine` (`machinery-configure.ts:143-334`), and add `payloadTons` from the catalog row plus `trailerId`/`loadSecured` to `get_machinery_status` (`tools/registry/machinery.ts:239-300`).
- **Positive regression.** A configured trailer is persisted and shown in status; an unsecured load is refused at haul activation.
- **Negative regression.** An unknown trailer id returns `IMPLEMENT_INCOMPATIBLE`; the truck reports `payloadTons:25` from catalog, not from a caller label.

## GT-010 — Low — truck-slot floor prevents a real no-truck state

- **Evidence.** `DEFAULT_CAPACITY_RESOURCES.trucks = 1` (`engine/scheduler/capacity.ts:42-46`) and `trucks: base.trucks === 0 ? 0 : Math.max(base.trucks, serviceableTrucks)` (`:94-106`); `createSession` defaults `capacityResources` to that base (`runner/dispatcher.ts:357`), so `boundTruckSlots >= truckSlots` (`scheduler/index.ts:730-738`) never blocks on an out-of-service owned truck. Machine binding still requires a serviceable machine, so hauls do not run on a phantom fleet, but the advertised truck-slot gate is inert.
- **Fix (exact symbols).** Derive `trucks` purely from `serviceableTrucks` (use the base only as a fallback when no state is supplied) at `capacity.ts:94-106`, and add `isTruckMachine`-based gating in `boundTruckSlots` (`scheduler/index.ts:317-327`) so only truck slots count.
- **Positive regression.** One serviceable `grain_truck_25t` yields `trucks:1` in `get_action_capacity` and one concurrent haul.
- **Negative regression.** With the truck `outOfService`, `trucks:0` and a second haul stays queued with an actionable recovery alert.

## GT-011 — Low — buy/lease option arguments absent from generated schemas

- **Evidence.** `tools/registry/machinery.ts:136-166,344-351,713-720` reads `options`/`optionIds`/`option_ids`; `tools/input-schema-fallbacks.json` entries for `buy_machine`/`lease_machine` do not include those keys (the `configure_machine` entry does), so provider-facing closed schemas reject them at `runner/tool-validation.ts:39-71`.
- **Fix (exact symbols).** Add `options`, `optionIds`, `option_ids` to the `buy_machine` and `lease_machine` arrays in `tools/input-schema-fallbacks.json` and regenerate the schema artifacts; keep `additionalProperties:false`.
- **Positive regression.** `buy_machine({equipmentId:'grain_truck_25t', options:['guidance_rtk_kit']})` charges 4,120,000¢ and stamps the option weight.
- **Negative regression.** An unknown option id still returns `VALIDATION_ERROR` from `resolveFactoryOptions` (`engine/machinery.ts:715-725`) with no cash or asset mutation.
