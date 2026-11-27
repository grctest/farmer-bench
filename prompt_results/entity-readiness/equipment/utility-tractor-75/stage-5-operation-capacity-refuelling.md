# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict:** Functional for fuel logistics and tank/buffer accounting; travel speed from the catalog is not consumed (separate finding). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 30 kph travel simulated | catalog `working_speed_kph: 30`; `engine/physics.ts#planOperation:...` | `source-verified` | Effective | **Fail** — `working_speed_kph` has no consumer (`grep` finds only schema at `catalog/equipment.ts:101`); callers hardcode `speedKmh: 6` (`tools/registry/scheduler.ts:670-673`) (`UT75-003`) |
| 7 L/h burn vs 70 L tank | `engine/machinery.ts#machineFuelBurnL:971-995`; catalog rate/capacity; `engine/machinery-system.ts#fuelRateLPerHour:379-398`, `#fuelCapacityFor:407-413` | `source-verified` | Effective | Pass |
| `refuel` draws from 2000 L yard tank with 5 L reserve | `tools/registry/machinery-logistics.ts#refuelToolEntry:182-472` (yard draw `:336-416`); `engine/machinery.ts#YARD_TANK_CAPACITY_L:813`, `#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932` | `source-verified` | Executed / Effective | Pass — FIFO yard lots (`consumeDiesel:668-702`), shortfall → next-morning delivery (`scheduleFuelDelivery:530-610`) |
| `dieselQuoteCentsPerL` 120¢/L + 15¢/L delivery, bulk 2%/5%, elevator +20¢ | `engine/machinery.ts#dieselQuoteCentsPerL:843-874`; `engine/fuel-pricing.ts:4-42` (`DIESEL_PRICE_CENTS_PER_L 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L 15`, tiers 500→0.02 / 1000→0.05); `engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:816` | `source-verified` | Effective | Pass — catalog base when published, state-derived shocks/macro; no caller price |
| Mid-job fuel-outage gates work with actionable refuel path | `engine/machinery-system.ts:253-258,276-288` (`dry` set → `pauseWorkOrder(..., 'machine refuel — tank dry')`); `FUEL_RESERVE_LOW` notice (`:923-952`) | `source-verified` | Executed / Observable | Partial — work pauses; notice text says refuel but observation gives no `enablingTool` (`UT75-008`) |
| Litres and cents are integers, no caller price | `machinery-logistics.ts:194-197` (`Number.isSafeInteger(litres)`); `fuelDeliveryCostCents` safe-integer litres (`fuel-pricing.ts:34-35`); quote from catalog/state (`machinery.ts:843-874`) | `source-verified` | Repeatable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `refuel` (`action: refuel`, `phase M/A/E`, generated closed schema admits `machineId`/`machine_id`, `litres`, `source`, `grade` — `tools/input-schema-fallbacks.json#refuel`); `get_machinery_status` for tank/reserve readout.
- **Registration / availability:** `refuelToolEntry` included once through `machineryToolEntries` (`tools/registry/machinery.ts:1506`) and explicitly in `tools/registry.ts:169`; uniqueness asserted; no availability predicate.
- **Handler:** `refuelToolEntry.invoke` (`machinery-logistics.ts:191-470`); yard restock without machine id (`:226-229,612-666`).
- **Engine mutation:** machine `fuelTankL`/`fuelCapacityL`/`winterDiesel`; diesel inventory lots reduced FIFO; `scheduled` fuel delivery appended; ledger postings; `finance.cashCents` recomputed.
- **Scheduler / Night caller:** `createMachinerySystem` draws burn and `dry`/`lowReserve` sets each tick (`engine/machinery-system.ts:159-260`); `deliverDueFuel` materialises next-morning arrivals (`:536-612`); scheduler pauses orders (`:262-290`).
- **Persisted state + invariants:** `machine.fuelTankL`, `machine.winterDiesel`, `inventory` diesel lots, `scheduled` deliveries; safe-integer money; `refuelTank` clamps to capacity (`engine/machinery.ts:317-324`); yard capacity guard `TANK_CAPACITY` (`machinery-logistics.ts:343-357,624-635`).
- **Observation / alert:** `usableFuelL`, `lowFuelReserve`, `setupHint` (`tools/registry/machinery.ts:260-275`); `FUEL_RESERVE_LOW` (`machinery.ts:877`, notice at `machinery-system.ts:923-952`); `FUEL_GELLING_RISK` (`:867-917`); these are passive notices (`UT75-008`).
- **Ledger / NAV settlement:** pump path debits `fuel_expense`/credits `cash` once (`:274-290,307-314`); yard draw debits `fuel_expense`/credits `inventory` (`:398-417`); delivery debits `prepaid_expenses`/credits `cash` (`:563-575`); consumed fuel reduces machine NAV only via condition, not tank volume (tank is not an NAV asset — correct).
- **Callers / rollback / duplicates / units:** `TANK_FULL`, `INSUFFICIENT_FUNDS`, `TANK_CAPACITY`, `VALIDATION_ERROR` return unchanged state; winter swap can refill a full tank (`:246-260`); unique delivery/lot ids via `uniqueNoticeId` (`:555-562`); single registration.

## Finding references

- `UT75-003` — 30 kph travel rating not consumed by any planner (High).
- `UT75-008` — fuel-outage/gelling notices are passive in observation (Medium).
