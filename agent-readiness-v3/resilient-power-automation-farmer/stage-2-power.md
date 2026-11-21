# Stage 2: Power — outages, bounded modelling, nightly burn and stop conditions

## Intended behavior

`[[lat.md/land-water#Farm utilities]]` states that `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as available, and that `reportGridOutage` and `advancePowerNight` model a bounded outage that burns fuel nightly and stops automation until supply returns. The persona survives grid outages by keeping a fuelled generator so critical systems never stop.

## What works now

- `reportGridOutage` (`src/farmbench/engine/power-system.ts:39-65`) validates `1 <= days <= MAX_OUTAGE_DAYS (30)` and writes a real `power` seam. Seed-1 probe: `days:0` and `days:31` both return `VALIDATION_ERROR`; `days:3` succeeds and sets `outageDaysRemaining:3`, `gridUp:false`.
- `buyAutomationAsset` for `generator_auto_transfer` (`src/farmbench/engine/automation-assets.ts:133-145,207-274`) charges $28,000, posts a balanced equipment/cash ledger entry, and calls `installGenerator` (`src/farmbench/engine/power-system.ts:92-111`) to add 20 kW and 200 L with `autoTransfer:true`. Probe: power became available again in the middle of an outage.
- `advancePowerNight` (`src/farmbench/engine/power-system.ts:68-89`) is invoked from `runNightAutomations` (`src/farmbench/engine/automation.ts:64-69`). Probe over three nights of a 3-day outage with a generator: fuel went 200 -> 199 -> 198 -> 197; `gridUp` returned true when `outageDaysRemaining` hit 0. No generator: `available:false` for the whole outage.
- The outage is bounded and deterministic: repeating the same seed reproduces the same burn and restoration.

## What is broken or missing now

- **RP-02 (High) — the promised stop condition does not apply to irrigation.** `runNightAutomations` checks `powerAvailable` only in the non-irrigation rule branch (`src/farmbench/engine/automation.ts:160-168`) and the continuous-asset loop (`:206-214`). The `irrigation_timer` branch (`:75-145`) creates its `irrigate_run` work order without any power check. Probe: with a 3-day outage and no generator (`available:false`), the timer still emitted `needs_activation`, `activate_work_order` succeeded, and the order completed by the next day. Backup power therefore does not keep the farm's main automation running — the automation runs without it too.
- **RP-03 (High) — no way to "keep fuel on hand."** `advancePowerNight` burns a flat 1 L only when `!gridUp && autoTransfer && generatorFuelL > 0` (`src/farmbench/engine/power-system.ts:76-84`). `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:173-208`) only targets `state.machinery.machines` or the yard tank; probe `refuel(machineId:'AUTO-ASSET-1', litres:100)` returned `UNKNOWN_ID`. `service_automation` restores condition but not fuel (`src/farmbench/engine/automation-assets.ts:333-374`); probe confirmed fuel stayed at 197 L. The only top-up is buying another $28,000 generator, which `installGenerator` accumulates into the same seam.
- **RP-10 (Medium) — burn is uncalibrated and free.** The 1 L/night constant ignores `generatorKw` (20 kW), `AUTO_DRYER_CENTS_PER_BU_POINT`-style energy pricing, `machineFuelBurnL` (`src/farmbench/engine/machinery.ts:621-639`), and `fuelDeliveryCostCents` (`:573-580`). `power-system.ts` imports no ledger, so generator fuel never posts a cash cost. 200 L covers 200 outage-nights regardless of load.
- **RP-09 (Medium) — a worn-out generator still supplies power.** `powerAvailable` reads only the `power` seam; the generator automation asset wears by one point every night through continuous automation (`src/farmbench/engine/automation.ts:203-226`, `src/farmbench/engine/automation-assets.ts:281-304`). The 365-day probe ended with the generator asset at `conditionPct:0` but `get_power_status.available:true` and 180 L still reported. Servicing is never required for the power guarantee.
- **RP-12 (Low) — no early restoration.** `reportGridOutage` rejects `days:0`; `installGenerator` preserves `prior.gridUp`; only `advancePowerNight` flips the grid back on at expiry. A mistakenly reported 30-day outage cannot be cancelled.
- **RP-04 (High) — nothing in the simulation ever cuts the grid.** The only live caller of `reportGridOutage` is the tool at `src/farmbench/tools/registry/operations.ts:695`. Grid outages exist only when the agent reports them, so backup power has no exogenous job to do in a normal season.

## Exact fixes

1. In `src/farmbench/engine/automation.ts#runNightAutomations`, gate the `irrigation_timer` proposal on `powerAvailable(next)`; on failure push an execution with `applied:false, reason:'power_unavailable'` and skip work-order creation. Apply the same gate in the `irrigate_field` completion path so an outage cannot complete powered irrigation without backup.
2. Add a priced generator-refuel tool (`refuel_generator` / `buy_generator_fuel`) that adds litres to `extendedSystems.power.generatorFuelL` and posts the exact cost through `fuelDeliveryCostCents(litres)` (`src/farmbench/engine/machinery.ts#fuelDeliveryCostCents`) to the utilities account.
3. Replace the flat `1` in `advancePowerNight` with a load-based burn derived from `power.generatorKw` and `machineFuelBurnL` (`src/farmbench/engine/machinery.ts#machineFuelBurnL`), and post the fuel cost nightly instead of leaving it free.
4. Make `powerAvailable` consult the `generator_auto_transfer` asset condition (require `conditionPct > 0`) and add a `restore_grid` tool that sets `gridUp:true, outageDaysRemaining:0`.
5. Wire a seeded grid-outage source into `src/farmbench/engine/events.ts`/weather extremes that calls `reportGridOutage`, with a notice naming `buy_automation` as the enabling tool; otherwise remove the claim that uptime protects yield.
