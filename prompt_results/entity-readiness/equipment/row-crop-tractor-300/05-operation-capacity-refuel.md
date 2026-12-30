# 5. Operation, capacity, buffers and refuelling

## Scope

Verify the 26 L/h burn from a 500 L tank, `refuel` from the 2,000 L yard tank with the 5 L reserve, the shared diesel quote and delivery/bulk pricing, the elevator +20 c/L pump premium, an actionable dry-tank gate and integer litres/cents with no caller price.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Operating burn | `start_work_order` dispatch | `machineFuelBurnL`, `fuelRateLPerHour`, `fuelBurnAgainstReserve` | catalog `fuel_l_per_hour` 26; burn = hours x rate x (1+uplifts), 2 dp; tank floored at `FUEL_TANK_RESERVE_L` 5 | `machine.fuelTankL` | `get_machinery_status.usableFuelL` / `lowFuelReserve`; `FUEL_RESERVE_LOW` notice | fuel consumption debits `fuel_expense` / credits `inventory` at refuel cost | `source-verified` |
| Refuel from yard or pump | `refuel` (generated schema: `machineId`, `litres`, `source`, `grade`) | `refuelToolEntry` (`tools/registry/machinery-logistics.ts`) | `litres` must be a positive safe integer; `source` `yard`/`pump`; `VALIDATION_ERROR` otherwise; `TANK_FULL`; `TANK_CAPACITY` against `YARD_TANK_CAPACITY_L` 2000 | `fuelTankL`, `fuelCapacityL`, `winterDiesel`, FIFO diesel inventory draw | result publishes `fuelReserveL`, `usableL`, `effectiveCentsPerL` | yard draw debits `fuel_expense`/credits `inventory`; shortfall schedules next-morning delivery; pump posts `fuel_expense`/`cash` | `source-verified` |
| Diesel quote | `refuel`, `orderYardFuel` | `dieselQuoteCentsPerL` (`machinery.ts:1499`) | catalog diesel base (120 c/L fallback via `DIESEL_PRICE_CENTS_PER_L`), supply-shock multiplier, macro coupling | — | `quotedDeliveryCents` | — | `source-verified` |
| Delivery pricing | `refuel` | `fuelDeliveryCostCents`, `fuelBulkDiscountRate`, `FUEL_BULK_DISCOUNT_TIERS` | +15 c/L delivery; 2% at >=500 L, 5% at >=1000 L, no stacking; integer cents | `state.fuel`/pending delivery | `delivery` payload | delivery cash debit at next morning (`deliverDueFuel`) | `source-verified` |
| Elevator pump premium | `refuel { source: 'pump' }` | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` 20 | pump price = quote + 20 c/L | `winterDiesel` from requested grade | — | `fuel_expense`/`cash` | `source-verified` |
| Dry-tank gate | dispatch | `machinery-system.ts` `fuelDraw.dry` -> `pauseWorkOrder(..., 'machine refuel — tank dry', ...)` | dry tank pauses the active order (no wear or engine hours that tick) and maps to `refuel` | order `paused_operator` | `enableTool: refuel` (notice/alert mapping) | — | `source-verified` |
| Caller price rejection | `refuel` | `dieselQuoteCentsPerL` read internally; `grade` label echoed as `ignoredArgs` | no `priceCents` input path | — | `ignoredArgs` | — | `source-verified` |

## Derived arithmetic

- Full 500 L tank holds 495 L usable (5 L reserve).
- 26 L/h over 19 h = 494 L, just at the usable limit; typical field passes are well inside one tank.
- Yard delivery: 1000 L at 120 c/L + 15 = 135,000, less 5% = 128,250 c.

## Stage verdict

**Fully functional (source-verified)** — burn, tank, reserve, shared quote, delivery/bulk maths and the dry-tank path are real and persisted.
