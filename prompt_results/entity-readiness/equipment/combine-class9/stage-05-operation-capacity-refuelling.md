# Stage 5 — Operation, capacity, buffers and refuelling

Verdict: **Partially functional**. Fuel logistics are complete and state-derived; the grain-tank buffer and its unload gate are not implemented, so the 420 bu capacity has no operational consequence.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| 45 L/h burn from 700 L onboard tank | Confirmed | source-verified | `catalog/data/equipment.json:231,245`; `engine/machinery-system.ts:379-398`; `engine/machinery.ts:971-995` | Effective |
| `refuel` draws from 2000 L yard tank with 5 L reserve | Confirmed | source-verified | `tools/registry/machinery-logistics.ts:182-472`; `engine/machinery.ts:813,819,912-932` | Effective |
| 120¢/L + 15¢/L delivery; bulk 2% @500 L, 5% @1000 L; elevator +20¢/L | Confirmed | source-verified | `engine/fuel-pricing.ts:4-12,15-42`; `engine/machinery.ts:816,843-874`; `machinery-logistics.ts:217-225,261-263` | Effective |
| Grain-tank-full or fuel-outage gates the pass with actionable path | Fuel: confirmed (`pauseWorkOrder`); grain: **absent** | source-verified | `engine/machinery-system.ts:255,276-289`; no `unload_grain` tool/tank state | Effective ✗ (CC9-002) |
| Bushels and cents are integers; no caller-controlled price | Confirmed | source-verified | `engine/harvest.ts:434-459`; `engine/core/money.ts` assertions; fuel quoted from catalog at `machinery-logistics.ts:217-225` | Settled |

## Full trace

**Public tool / action + exact schema.** `refuel` (`tools/registry/machinery-logistics.ts:182-472`, action `refuel`, phase `M/A/E`) schema keys `machineId`/`machine_id`, `litres` (safe integer >0), `source` (`yard|pump`), `grade` (`summer|winter`); no `yard` restock requires `machineId` (`:227-229`). Harvest work orders carry `fieldId`, `machineId`, `operatorId`, `trafficOverride`. There is no `unload_grain` tool entry (registry search across `tools/registry/*.ts` finds none).

**Registration / availability predicate.** `refuelToolEntry` spliced once at `tools/registry/machinery.ts:841`; no availability predicate. `unload_grain` exists only as a string in `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:18`) and `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:25`) — it is not a registered tool.

**Handler → engine mutation.** `refuel` resolves one shared quote (`dieselQuoteCentsPerL`, `:217-225`), rejects invalid args/`TANK_FULL`/`TANK_CAPACITY`/`INSUFFICIENT_FUNDS` (`:195-205,250-257,343-357,359-368`), draws yard diesel FIFO via `consumeDiesel` (`:369-397`, `:668-702`), posts `fuel_expense`/`inventory` (`:398-417`) or schedules a next-morning delivery with bulk discount (`:425-434`, `:530-610`). `fuelBurnAgainstReserve` (`engine/machinery.ts:912-932`) keeps the tank at ≥5 L and marks `dry`/`lowReserve`.

**Scheduler / Night caller.** `createMachinerySystem` burns fuel per active order (`machinery-system.ts:192-203,253-258`); a dry tank pauses the bound order with reason `machine refuel — tank dry` (`:276-289`). `deliverDueFuel` materializes yard orders on the morning they arrive (`:536-612`). No grain-tank fill/drain runs anywhere.

**Persisted state + invariants.** `machine.fuelTankL` / `fuelCapacityL` / `winterDiesel` validated at `invariants-foundation.ts:315-322` (tank ≤ capacity). Grain bushels live only as `inventory` lots produced by `harvestToInventory` (`engine/harvest.ts:418-476`); no lot has an onboard-tank origin.

**Observation / alert.** `get_machinery_status` exposes `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `setupHint` (`tools/registry/machinery.ts:260-275`); `FUEL_RESERVE_LOW` notice at `machinery-system.ts:923-952`. No grain-tank-full notice exists.

**Ledger / NAV settlement.** Fuel expense posts to `fuel`/`inventory` or `fuel_expense`/`cash` (`machinery-logistics.ts:274-290,398-417,563-575`); bushels settle as graded inventory lots and downstream receivables. Prices are catalog/state-derived, never caller-supplied.

**Exact source symbols.** `catalog/data/equipment.json:231,245`; `tools/registry/machinery-logistics.ts:182-472,530-702`; `engine/fuel-pricing.ts:4-42`; `engine/machinery.ts:813,816,819,843-874,912-932,971-995`; `engine/machinery-system.ts:192-203,253-289,536-612`; `engine/harvest.ts:418-476`.

**Evidence class.** `source-verified` throughout; fuel/catalog constants `committed-artifact`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ for tank buffering (CC9-002) · Observable+recoverable ✓ for fuel only · Settled+durable ✓ · Repeatable+economical ✓ for fuel loop; grain tank not modeled.
