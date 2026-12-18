# Stage 5 — Operation, capacity, seed buffer and refuel

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Seed pieces debited at 2200 lb/ac from inventory when the order first binds; no order starts without on-hand seed | `engine/scheduler/index.ts:1440–1504` → `engine/input-market.ts#requireSeedInventoryForPlantOrder` (1421–1493) / `#consumeSeedInventoryForPlantOrder` (1509+); queued with `order_input` enabling action at 1471–1472 | source-verified | Confirmed; committed regression `#PP4-10` (committed-artifact) |
| Integer seed quantities enforced | `input-market.ts:1441–1453`: `Number.isSafeInteger(request.seedUnits)` else `VALIDATION_ERROR` "seedUnits must be a whole-number quantity" | source-verified | Confirmed |
| 3 ac/h published; condition/weather/hours scale the actual rate | `registry-work-orders.ts#createOperationWorkOrder` (696–707); `scheduler/index.ts:1109–1115`; `machinery.ts#machineWorkRateFactor` | source-verified | Confirmed (finding PP4-ORDER-RATE, Low) |
| Diesel 120¢/L + 15¢ delivery; 2% at 500 L, 5% at 1000 L | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L=120`, `#FUEL_DELIVERY_FEE_CENTS_PER_L=15`, `#FUEL_BULK_DISCOUNT_TIERS` (16–19), `#fuelBulkDiscountRate` | source-verified | Confirmed; catalog/shock/macro quote in `machinery.ts#dieselQuoteCentsPerL` (1424–1455) |
| 5 L reserve enforced; empty tank queues a refill, not a silent completion | `machinery.ts#FUEL_TANK_RESERVE_L=5` (1400), `#fuelBurnAgainstReserve` (1493–1513), `#lowFuelReserveObservation` (1470–1486); `machinery-system.ts:410–420, 511–517, 588–600` (pause `machine refuel — tank dry`) | source-verified | Confirmed |
| Partial field stops at a stored boundary | `scheduler/work-orders.ts#advanceWorkOrder`, coverage/zone commit bits (`#commitZone` idempotent); `scheduler/index.ts` zone completion | source-verified | Confirmed |
| Condition, `machineHoursUntilService` and weather scale work | `machinery.ts#machineHoursUntilService` (240–247), `#machineWorkRateFactor`; `machinery-system.ts#createMachinerySystem` wear/fuel pass | source-verified | Confirmed |
| Yard tank 2000 L, refuel caps capacity | `machinery.ts#YARD_TANK_CAPACITY_L=2000` (1394), `#refuelTank` (613–643) with `TANK_OVERFILL` result | source-verified | Confirmed |
| `refuel` tool is provider-visible | `machinery-logistics.ts` `refuel` entry (line 799) | source-verified | Confirmed |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `order_input` (inputs registry) for seed; `refuel` (machinery-logistics, order 68.x); `plant_field`/`start_work_order`/`activate_work_order`; `get_inventory`, `get_action_capacity`. Generated schemas admit `seedUnits` (integer-checked in handler), `litres`, `machineId`.
- **Registration / availability.** Field-work and machinery tools are `M/A/E`; input orders report `dueDay`/`etaTick`, and planting before delivery returns `NEEDS_INPUT_DELIVERY` (`tool-catalog.md#Markets and logistics`).
- **Handler.** At first bind, `runScheduler` checks `planting.seedInventoryRequired`, calls `consumeSeedInventoryForPlantOrder`, stamps `seedSettled: true` in `effectData`, and posts exactly one `Crop seed use` ledger entry (debit `seed`, credit `inventory` or `cash`). On shortage it returns `INSUFFICIENT_INVENTORY` and leaves the order queued.
- **Engine mutation.** Inventory quantity decremented; `effectData.seedSettled` persisted; machine `fuelTankL` reduced by `machineFuelBurnL(hours, rateLPerHour, fuelUplift)`; order progress advanced by productive hours; `switchHoursPending` consumed first.
- **Scheduler/Night caller.** `createSchedulerSystem` runs fuel/wear at each tick's completed clock; `deliverDueFuel`, `completeReadyRepairs` at Night; dry tank pauses the order and emits `FUEL_RESERVE_LOW`.
- **Persisted state / invariants.** Order `status`, `progressPct`, `effectData.seedSettled`, `lastProgressHours`, `lastMachineId`; machine `fuelTankL`; inventory lots. Invariants enforce cash/ledger and finite quantities.
- **Observation/alert.** `get_action_capacity` publishes governing constraint; `pendingInputs` lists undelivered orders (`tools.md#Observations`); `FUEL_RESERVE_LOW` alert names `refuel`.
- **Ledger/NAV settlement.** Seed expense debits `seed`; fuel debit `fuel` / credit `inventory` via `fuelConsumptionPosting`; both once per work order / tick.
- **Exact symbols.** `input-market.ts#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder`; `scheduler/index.ts#runScheduler`; `machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#refuelTank`, `#dieselQuoteCentsPerL`; `fuel-pricing.ts#fuelBulkDiscountRate`.

## Best/worst

- **Best:** 2200 lb/ac seed on hand (whole-number), delivered diesel in the yard tank, full-condition planter → order binds, seed debited once, 3 ac/h, fuel above 5 L reserve.
- **Worst:** fractional `seedUnits` → `VALIDATION_ERROR`; no seed → `INSUFFICIENT_INVENTORY` with `order_input`; tank at reserve → order paused `machine refuel — tank dry` with no wear/hours that tick.

Back to [index](README.md).
