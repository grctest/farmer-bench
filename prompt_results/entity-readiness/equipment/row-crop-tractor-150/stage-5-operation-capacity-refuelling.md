# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict:** Functional for tank/yard/delivery accounting; travel-speed physics not simulated (separate finding). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 14 L/h burn from a 250 L tank | `catalog/data/equipment.json:42,56`; `machinery.ts#machineFuelBurnL:971-995`; `machinery-system.ts#fuelRateLPerHour:378-398`; #refuelTank `machinery.ts:317-324` | `source-verified` | Effective | Pass |
| `refuel` draws from 2000 L yard tank with 5 L reserve | `tools/registry/machinery-logistics.ts#refuelToolEntry:182-472` (yard draw `:336-417`); `machinery.ts#YARD_TANK_CAPACITY_L:813`, `#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932` | `source-verified` | Executed / Effective | Pass — FIFO lots `consumeDiesel:668-702`, shortfall → next-morning delivery `scheduleFuelDelivery:530-610` |
| `dieselQuoteCentsPerL`: 120¢/L + 15¢/L delivery, 2%/5% bulk, +20¢ elevator | `engine/machinery.ts#dieselQuoteCentsPerL:843-874`; `engine/fuel-pricing.ts:4-42` (120, 15, 500→0.02, 1000→0.05); `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:816` | `source-verified` | Effective | Pass — catalog base when published, state-derived shocks/macro; no caller price |
| Mid-job fuel outage gates work with an actionable refuel path | `machinery-system.ts:253-258,276-288` (`dry` → `pauseWorkOrder(...,'machine refuel — tank dry')`); `FUEL_RESERVE_LOW` notice at `:923-952` | `source-verified` | Executed / Observable | Partial — work pauses; notice text says refuel but observation gives no `enablingTool` (`RC150-007`) |
| Litres and cents are integers, no caller-controlled price | `machinery-logistics.ts:194-197` (`Number.isSafeInteger(litres)`); `fuel-pricing.ts:34-35`; quote from catalog/state (`machinery.ts:843-874`) | `source-verified` | Repeatable | Pass |
| 30 kph travel rating consumed | `catalog/data/equipment.json:40`; no consumer (`catalog/equipment.ts:101` only) | `source-verified` | Effective | **Fail** (`RC150-003`) |

## Full end-to-end trace

- **Public tool / exact schema:** `refuel` (`action: refuel`, phase `M/A/E`, closed schema admits `machineId`/`machine_id`, `litres`, `source`, `grade`, plus `dry_run` via machinery dry-run wrapper — `input-schema-fallbacks.json#tools.refuel`, `registry.ts:385-397`); `get_machinery_status` for tank readout.
- **Registration / availability predicate:** `refuelToolEntry` included once via `machineryToolEntries` (`tools/registry/machinery.ts:1506`, `registry.ts:169`); uniqueness asserted (`registry.ts:431-441`); no availability predicate.
- **Handler:** `refuelToolEntry.invoke` `machinery-logistics.ts:191-470`; yard restock without machine id `:226-229,612-666`; winter swap `:246-260`.
- **Engine mutation:** writes `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`; reduces `inventory` diesel lots FIFO; appends `fuel_delivery` to `scheduled`; recomputes `finance.cashCents` through `applyEffects`/`postLedgerEntry`.
- **Scheduler / Night caller:** `createMachinerySystem` computes draw/dry/low-reserve sets each tick (`machinery-system.ts:159-260`); `deliverDueFuel` materialises next-morning arrivals (`:535-612`); scheduler pauses dry orders (`:262-290`).
- **Persisted state + invariants:** `machine.fuelTankL/winterDiesel`, `inventory` diesel lots, `scheduled` deliveries; `refuelTank` clamps to capacity (`machinery.ts:317-324`); yard capacity guard (`machinery-logistics.ts:343-357,624-635`); safe-integer money (`invariants.ts:896-905`).
- **Observation / alert:** `usableFuelL`, `lowFuelReserve`, `setupHint` (`machinery.ts:260-275`); `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_DELIVERED` notices are passive (`RC150-007`).
- **Ledger / NAV settlement:** pump path debits `fuel_expense`/credits `cash` once (`machinery-logistics.ts:274-290`); yard draw debits `fuel_expense`/credits `inventory` (`:398-417`); delivery debits `prepaid_expenses`/credits `cash` (`:563-575`); consumed fuel reduces NAV only via condition (tank is not an NAV asset — correct).
- **Callers / rollback / duplicates / units:** `TANK_FULL`, `INSUFFICIENT_FUNDS`, `TANK_CAPACITY`, `VALIDATION_ERROR` return unchanged state; winter swap can refill a full tank (`:246-260`); unique delivery/lot ids via `uniqueNoticeId` (`:555-562`); single registration.

## Finding references

- `RC150-003` — 30 kph rating unwired (High).
- `RC150-007` — fuel-outage/gelling notices passive (Medium).
- `RC150-012` — `lay_up_machine` schema omits `machine_id` alias (Low) — same hand-written-schema pattern as `refuel` but only `lay_up_machine` is affected because `refuel` uses the generated closed schema.
