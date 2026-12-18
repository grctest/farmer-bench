# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `refuel`, `unload_grain` registered once, provider-visible, complete schemas |
| Reachable | PASS | `FUEL_EMPTY`/`GRAIN_TANK_FULL` gates at activation with `enablingTool: refuel`/`unload_grain` |
| Executed | PASS | `refuel` quotes and posts ledger; `unload_grain` moves real lots; Night wear pass debits fuel |
| Effective | PASS | fuel litres, bushels, inventory and cash all persist; integer cents/bushels |
| Observable and recoverable | **PARTIAL** | fuel reserve is observed; **grain-tank level/capacity has no status/alert producer** (C7-TANK-OBS) |
| Settled and durable | PASS | ledger once per refuel/unload; `assertStateInvariants` post-invoke |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Fuel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`: catalog product base (120¢/L fallback `DIESEL_PRICE_CENTS_PER_L`) → supply-shock multiplier (`supplyShockPriceMultiplier`) → macro `macroAdjustedUnitPriceCents`; used by `refuel` at lines 845–853 | source-verified |
| Delivery/bulk | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`: 15¢/L fee, 2% at 500 L, 5% at 1000 L (`FUEL_BULK_DISCOUNT_TIERS`), no stacking; `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` for pump source | source-verified |
| Yard tank | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L = 2000`, `#FUEL_TANK_RESERVE_L = 5`; `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` enforces capacity and posts bulk-priced delivery; `#refuelToolEntry` draws from diesel lots, grades from persisted lots, echoes caller `grade` in `ignoredArgs` | source-verified |
| Burn | `src/farmbench/engine/machinery.ts#machineFuelBurnL` (32 L/h for this machine), `fuelBurnAgainstReserve` leaves 5 L floor, `dry` flag; Night system writes `fuelTankL` at lines 506–527 | source-verified |
| Refuel tool | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (order 73): validates litres/source/grade, `TANK_FULL` guard, `INSUFFICIENT_FUNDS` for pump, posts cash/ledger, stamps `fuelTankL`, `winterDiesel` from consumed lot grade | source-verified |
| Grain tank write | `src/farmbench/engine/crop-completion-harvest.ts` lines 1683–1703: `grainTankBu = min(grainTankCapacityBu, floor(grainTankBu + tankBushels))` on the combining machine; graded lot remains the authoritative settlement | source-verified |
| Tank-full gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 321–336: `harvest` + full tank → `GRAIN_TANK_FULL` with `enablingTool: unload_grain`; `FUEL_EMPTY` with `enablingTool: refuel` at lines 290–304 | source-verified |
| Unload tool | `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry` (order 71.5): validates bin,`storageCapacityAvailable`, integer positive `bushels`, `GRAIN_TANK_EMPTY`/`TANK_CAPACITY`/`NO_GRAIN_TO_UNLOAD` codes; moves only real onboard lots and supports split remainders (`grainTankRemainderOf`), never minting grain | source-verified |
| BIN_FULL | `src/farmbench/engine/crop-completion-harvest.ts` lines 680–714 checks `storageCapacityAvailable` before grading; a full bin leaves stand/ledger/inventory untouched and requeues | source-verified |
| Prices/quantities | integer `litres`, integer `bushels`, integer cents from `Math.round`; no caller price reaches settlement | source-verified |

## Entity-specific checks

- `combine_class7` carries `fuel_capacity_l = 500`, `grain_tank_bu = 350`, `fuel_l_per_hour = 32`; all read from the catalog into the mint (`registry/machinery.ts` lines 1225, 1888).
- `GRAIN_TANK_FULL` is a registered code (`tools/tool-codes.ts`) with an enabling-tool mapping (`observe-alerts.ts#ENABLING_TOOL_BY_CODE`), and a live producer in `machineCapabilityVerdict`.

## Findings

- `C7-TANK-OBS` — **Medium**: no tool/observation/alert exposes `grainTankCapacityBu` (350) or `grainTankBu`; the alert mapping has no notice producer. See findings-and-fixes.md.

Back to the [index](README.md).
