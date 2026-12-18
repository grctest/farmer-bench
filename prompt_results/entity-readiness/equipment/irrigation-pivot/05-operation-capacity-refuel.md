# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel` registered once (order 73) with complete schema |
| Reachable | PASS | phase `M/A/E`; machine exists; yard or pump source validated |
| Executed | PASS | handler draws tank FIFO, schedules shortfall, posts ledger |
| Effective | PASS | `fuelTankL`, `winterDiesel`, inventory and cash change; capacity/reserve enforced |
| Observable and recoverable | PASS | `lowReserve`/`usableL`/`fuelReserveL` in status; `FUEL_RESERVE_LOW`, `POWER_UNIT_REQUIRED`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS` codes |
| Settled and durable | PASS | balanced ledger postings; once-keyed fuel delivery; invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed multi-pass refuel/fuel-price run executed |

## Complete trace

- **Public tool/action and schema.** `refuel {machineId?, litres, source:'yard'|'pump', grade?}`; `litres` must be a positive safe integer. `machineId` empty = yard-tank restock (next-morning delivery). Args admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **Registration/availability.** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (once). `availableToolsForState` admits by phase. No caller-controlled price argument is admitted; `grade` is a request label echoed in `ignoredArgs` for yard draws.
- **Handler.** `dieselQuoteCentsPerL` reads the catalog diesel base (120¢/L fallback) then supply-shock and macro coupling. Yard path: consume diesel lots FIFO, refuse ungraded lots (`VALIDATION_ERROR` + `get_inventory`), stamp `winterDiesel` only when every drawn lot is winter grade, post `consumedValueCents` as `fuel_expense`/`inventory`, and schedule any shortfall via `orderYardFuel` using `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` (15¢/L delivery + 2% at 500 L / 5% at 1,000 L, no stacking). Pump path: `costCents = fill × (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20)`, posts `fuel_expense`/`cash`.
- **Engine mutation.** `refuelTank` caps at `fuelCapacityL` (pivot 100 L) and returns `TANK_OVERFILL`; `fuelBurnAgainstReserve` keeps 5 L unreachable (`FUEL_TANK_RESERVE_L`). `machineFuelBurnL(hours, 12 L/h, uplifts)` debits burn in the Night machinery pass against `fuelTankL`; a dry tank pauses the bound order without wear/hours.
- **Scheduler/Night caller.** `machinery-system.ts#createMachinerySystem` calls `machineFuelBurnL` for the bound unit and `fuelBurnAgainstReserve`; `applyFuelReserveNotices` and `applyDeliveryNotices` publish low-reserve/delivery notices. `orderYardFuel` schedules next-morning delivery (respecting `deliveryOutsideHorizon`).
- **Persisted state/invariants.** `machine.fuelTankL`, `fuelCapacityL`, `fuelGrade`, `winterDiesel`, `inventory` diesel lots, `scheduled` fuel deliveries, `ledger`. Invariants bound tank litres and keep diesel lots graded.
- **Observation/alert.** `get_machinery_status`: `fuelTankL`, `fuelCapacityL`, `fuelReserveL`, `usableL`, `lowReserve`, `winterDiesel`, `inFuelRegime`, `pumpRateLPerHour` (catalog `fuel_l_per_hour`), `coldStartRiskPct`. `lowFuelReserveObservation` supplies `FUEL_RESERVE_LOW` alert code; `POWER_UNIT_REQUIRED` refuses implements with no on-board tank.
- **Ledger/NAV settlement.** Yard draw debits `fuel_expense`/credits `inventory` at consumed lot value; pump debits `fuel_expense`/credits `cash`; work-order electricity posts separately at irrigation completion. No caller price; all cents integral from state-derived quotes.

## Entity-specific checks

- Pivot is a fixed asset: no travel queue; the only burn is the 12 L/h pump from its own 100 L tank. A depleted buffer pauses the irrigation order with `FUEL_RESERVE_LOW`/refuel as the actionable path.
- `dieselQuoteCentsPerL` (catalog base + shocks + macro) and `deliveredFuelPriceCentsPerL` (15¢/L + bulk tiers) are both live; the pump adds 20¢/L where relevant. Verified constants: `FUEL_DELIVERY_FEE_CENTS_PER_L=15`, `FUEL_BULK_DISCOUNT_TIERS` 500→2%, 1000→5%, `YARD_TANK_CAPACITY_L=2000`, `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20`.
- Litres and cents are integers at the boundary; price keys are not accepted. `TANK_CAPACITY` and `INSUFFICIENT_FUNDS` are non-destructive.

## Findings

- None stage-specific. Over-application visibility via configured rate is tracked at PV-01.

Back to the [pack index](README.md).
