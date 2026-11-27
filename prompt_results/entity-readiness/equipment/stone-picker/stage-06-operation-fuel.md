# Stage 6 — Operation, capacity, buffers and refuel

**Status: Partially functional.** Fuel pricing and reserve math are live, but the
picker has no catalog tank or burn rate, the reserve is enforced mid-tick rather than
before the order starts, and an unfuelled picker bypasses the fuel regime entirely.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| 120¢/L base + 15¢ delivery, 2% @500 L, 5% @1000 L | source-verified | `engine/fuel-pricing.ts:4-12`, `#fuelBulkDiscountRate` 15-23, `#fuelDeliveryCostCents` 30-42; used in `machinery-logistics.ts#refuel` and `registry.ts#buy/lease` | pass |
| 5 L reserve enforced before the order starts | source-verified | `FUEL_TANK_RESERVE_L=5` (`machinery.ts:819`); `fuelBurnAgainstReserve` 912-932 called in `machinery-system.ts:243,254` **after** work progressed; activation has no fuel gate | **fail (SP-07)** |
| Condition / service / weather scale the 3 ac/h rate and engine-hour accrual | source-verified | `machineWorkRateFactor` at `scheduler/index.ts:598-602`; `applyMachineWear` hours at `machinery-system.ts:166,249`; `lastProgressHours: hours` at `scheduler/index.ts:619` | pass for condition scaling; catalog rate unused (SP-01) |
| Partial field stops at stored boundary | source-verified | `progressAcres` `engine/physics.ts:206-225`; `advanceWorkOrder` `work-orders.ts:847-866` with `progressPct = doneAcres/acres*100` (`lat.md/scheduler.md:23`) | pass |
| Empty tank queues refuel rather than silently completing | source-verified | `dry` set at `machinery-system.ts:255`; `pauseWorkOrder(...,'machine refuel — tank dry')` at 276-288; `FUEL_RESERVE_LOW` notice at 923-951 | pass **only** for machines already in the fuel regime (`fuelTankL !== undefined`) |
| Picker has published tank / burn rate | committed-artifact | `equipment.json stone_picker`: `fuel_l_per_hour: null`, `fuel_capacity_l: null`; `machinery-system.ts#FALLBACK_BURN_L_PER_H` has no `stone_picker` key → 12 L/h; `machinery-logistics.ts#catalogFuelCapacity` falls back to `defaultFuelCapacityL()` = 100 L | partial (implied fallbacks only) |

## Full trace

- **Public tool/action + exact schema.** `refuel` (action `refuel`, phase `M/A/E`;
  keys `machineId`, `litres` safe integer, `source: yard|pump`, `grade: summer|winter`),
  `start_work_order` (`fieldId`, `acres`, optional `implementWidthM`/`speedKmh`),
  `get_machinery_status` (`fuelTankL`, `usableL`, `lowFuelReserve`, `setupHint`).
- **Registration/availability.** `refuelToolEntry` in `machineryToolEntries`
  (`machinery.ts:1506`); dry-run wrapper applies (`registry.ts:198-209`); phase `M/A/E`.
- **Handler.** `refuel.invoke` resolves a single delivered price via
  `dieselQuoteCentsPerL` (`machinery-logistics.ts:217-225`), yard FIFO draw or pump
  purchase, schedules next-morning delivery for shortfall (`scheduleFuelDelivery`
  531-610), and stamps `fuelCapacityL`/`fuelTankL`/`winterDiesel` on the machine.
- **Engine mutation.** `fuelBurnAgainstReserve` caps burn at `tank - 5 L`; the tank
  never goes below 5 L. `dry` pauses the active order; `lowReserve` emits a notice.
- **Scheduler/Night caller.** scheduler posts fuel cash through `postWorkOrderCosts`
  (`scheduler/index.ts:1212-1254`, amount from `deliveredFuelPriceCentsPerL` × shock
  multiplier); machinery Night pass performs the physical tank draw
  (`machinery-system.ts:192-203, 253-258`) and `deliverDueFuel` restores ordered
  diesel on morning ticks (535-612).
- **Persisted state + invariants.** `MachineState.fuelTankL`, `fuelCapacityL`,
  `winterDiesel`, `mudWorkHours`; inventory diesel lots; `scheduled` fuel deliveries.
  `assertLedgerBalanced` at `invariants.ts:697-700`.
- **Observation/alert.** `lowFuelReserveObservation` (`machinery.ts:889-905`),
  `FUEL_RESERVE_LOW_ALERT_CODE`, `FUEL_GELLING_RISK` (`machinery-system.ts:867-917`),
  `get_machinery_status.usableL`/`setupHint` (`machinery.ts:265-275`).
- **Ledger/NAV settlement.** refuel pump → `fuel_expense`/`cash`; yard draw →
  `fuel_expense`/`inventory`; delivery → `prepaid_expenses`/`cash`; work-order fuel →
  `fuel`/`cash` (`machinery.ts:274-290, 398-417, 563-575`;
  `scheduler/index.ts:1232-1248`).
- **Exact source symbols.** `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`,
  `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`;
  `engine/machinery.ts#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`,
  `#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L`, `#defaultFuelCapacityL`;
  `engine/machinery-system.ts#FALLBACK_BURN_L_PER_H`, `#workOrderFuelBurnL`, `#deliverDueFuel`;
  `tools/registry/machinery-logistics.ts#refuelToolEntry`, `#scheduleFuelDelivery`.
- **Evidence class.** source-verified; committed-artifact for the null catalog fuel
  fields; no runtime probe.
