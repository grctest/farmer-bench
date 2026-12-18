# Stage 2 — Capability and compatibility

**Stage verdict: Fully functional.**

## Public tool / action and schema

- `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts`, order ~43.x, domain `machinery`, phase `M/A/E`) accepts `machineId`/`machine_id`, `litres`, `source` (`'pump' | 'yard' | ...`), `grade`; provider schema admits these keys via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- `manage_livestock action:'water'` (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`) is the stock-water consumer; `manage_water_ops action:'trough'|'heater'` is the maintenance path.
- Availability: phase `M/A/E`, no hidden prerequisite for a fresh farm with the opening fleet; `src/farmbench/tools/registry.ts#availableToolsForState`.

## Handler → engine mutation → persisted state

- Tank stores only diesel: `#refuel` reads `state.inventory.filter(lot => lot.productId === 'diesel')` via `src/farmbench/tools/registry/machinery-logistics.ts#yardDieselLitres`, consumes through `#consumeDiesel`, and refuses an ungraded lot with `VALIDATION_ERROR` (lines ~1025–1043). `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate` returns `{allowed: true}` for a non-diesel product only because such a lot never enters the diesel consume path; `FUEL_LOT_EXIT_OUTLETS` covers sale/burn/collateral/custom-hire/feed/insurance for diesel exclusively.
- `src/farmbench/engine/machinery.ts#machineFuelBurnL` is a pure burn calculator whose live caller is `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (line ~404), drawing from the persisted machine `fuelTankL`. A caller cannot supply a free quantity: burn comes from `fuelRateLPerHour(machine, equipment)` and persisted `machine.fuelTankL`, never from an argument; work-order fuel price comes from state-derived `dieselQuoteCentsPerL` in `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (lines ~2135–2155).
- Water: `src/farmbench/engine/water-operations.ts#waterSystemStatus` resolves `state.structures.find(id === 'water_system')`, the herd's `waterReserveL`, `waterQuality.heated`, failed pump assets and `dailyWeather(seed, day).tMinC`. Its live caller is `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (line ~401), which compares `supplyL` to the herd's per-tick water need and emits `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` / `STOCK_WATER_PUMP_FAILED`.
- The two utilities are not interchangeable: no handler accepts a `fuel_tank` id as a water source or a `water_system` id as a diesel lot id; `structureInUse` and `waterSystemStatus` key strictly on literal ids (`'fuel_tank'`, `'water_system'`).

## Scheduler / Night caller

`src/farmbench/engine/machinery-system.ts#deliverDueFuel` materialises next-morning diesel into a persisted inventory lot (lines ~1124–1184); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` runs the daily herd water gate; `src/farmbench/engine/labor-system.ts` calls `advanceWaterOpsNight` (line ~546).

## Observation / alert / ledger / NAV

`#refuel` posts one balanced ledger entry (`fuel_expense`/`cash`) for a pump fill, or consumes inventory value plus a `prepaid_expenses` posting for a scheduled shortfall; water heater/install posts to `repairs`. The observation leak is tracked as FS-WATER-OBSERVABILITY (Low) and does not break compatibility.

## Exact source symbol

`src/farmbench/tools/registry/machinery-logistics.ts#refuel` · `src/farmbench/engine/machinery.ts#machineFuelBurnL` · `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate` · `src/farmbench/engine/water-operations.ts#waterSystemStatus` · `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Burn draws only from persisted machine tank, no caller free litres | source-verified | `machinery-system.ts#createMachinerySystem` line ~404 | Pass |
| Diesel-only tank / ungraded lot refusal | source-verified | `machinery-logistics.ts#refuel` lines ~1025–1043 | Pass |
| Water status from persisted structure + weather, live caller | source-verified | `water-operations.ts#waterSystemStatus`, `livestock-tick.ts#herdHasTickReserves` | Pass |
| Utilities not cross-usable | source-verified | literal id keys in both handlers | Pass |
| Failed water system stops stock water | source-verified | `herdHasTickReserves` supply gate | Pass (threshold caveat → Stage 8) |

Back to the [pack index](README.md).
