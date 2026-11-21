# Stage 3 — Scheduling

## Intended behavior

Service-interval and inspection-due work should be listed before failure, with lay-up notices for seasonal storage and a deferral tradeoff for upkeep. `lat.md/machinery-labor#Machinery wear` publishes the 100-hour service cadence and distance tracking; `lat.md/machinery-labor#Shop, parts and preventive maintenance` says `maintenanceDue` lists service and inspection work; `lat.md/machinery-labor#Acquisition and auctions` names `MACHINE_LAY_UP_NOTICE`; `lat.md/machinery-labor#Inputs and upkeep` names `dueWindowOpen`, `deferUpkeepItem`, `completeUpkeepItem`, and `deferralTradeoff`; `lat.md/simulation#Phase clock` fixes the four-phase day and non-interactive night.

## What works now

- `maintenanceDue` scans `state.machinery.machines` using `machineHoursUntilService` and `state.extendedSystems?.infrastructure?.assets`, returning `machine:<id> service` and `infrastructure:<id> inspection` items with an `overdue` flag (`src/farmbench/engine/shop.ts:186-217`). Seed-1 `manage_shop due` returned all ten machines (none overdue at hour 100 remaining) plus infrastructure entries.
- `shopAlerts` promotes overdue items to `shop:due:` alerts and ready jobs to `shop:ready:` alerts (`src/farmbench/engine/shop.ts:317-353`), and those alerts are merged into `buildObservation` (`src/farmbench/engine/observe.ts:936`).
- The real service action is `schedule_maintenance`, an Evening-only tool that flags `maintenanceScheduled: true` and quotes `machineMaintenanceCostCents` (`src/farmbench/tools/registry/machinery.ts:542-584`). At Night, `runScheduledMaintenance` runs the pass: probe on seed 1 scheduled M1, advanced to night, and saw condition 85→100 and resale 1,530,000→1,800,000c with the flag cleared.
- `runScheduledMaintenance` is the only path that resets `lastServiceEngineHours` and clears `outOfService` (`src/farmbench/engine/machinery-system.ts:865-948,904-909`).
- Lay-up exists and is fully implemented — `MACHINE_LAY_UP_COST_CENTS = 8,500`, `MACHINE_LAY_UP_NOTICE`, `applyMachineLayUp` posts the prep bill, sets `laidUp`, and emits the notice (`src/farmbench/engine/machinery-system.ts:783-863`).
- Upkeep deferral is live: `defer_upkeep` and `complete_upkeep` mutate `state.upkeep.items` and settle labour/materials through the ledger (`src/farmbench/tools/registry/finance.ts:612-780,786-834`); seed-1 probe completed a `machinery` item for 9,700c.

## What is broken or missing now

1. **Shop jobs do not schedule service (MSH-03).** `openRepairJob`/`completeRepairJob` never touch `maintenanceScheduled` or `lastServiceEngineHours`. After the probe's shop repair, `utility_tractor_75` still had `engineHours: 3200`, `lastServiceEngineHours: 3200`, and an unchanged `maintenanceDue` entry. The agent can "repair" a machine and still see it due for service; the neglect uplift in `machineryNeglectUpliftPct` (`src/farmbench/engine/machinery.ts:248-258`) also survives.
2. **No enabling-tool hint (MSH-05).** `shop:due:` alerts name neither `schedule_maintenance` nor `manage_shop`, unlike `MACHINE_BREAKDOWN` → `repair_machine` (`src/farmbench/engine/observe.ts:1952-1966`).
3. **Lay-up is realism-only (MSH-07).** `applyMachineLayUp` and `applyMachineOdometer` early-return unless `state.runConfig?.rulesetId === 'realism_v1'` (`src/farmbench/engine/machinery-system.ts:788-807`). The default `standard` run — the persona's likely venue — never emits lay-up notices or tracks `MACHINE_SERVICE_DISTANCE_KM` distance.
4. **Upkeep deferral has no standard-ruleset bite (MSH-06).** `machineryLedgerDebtPoints` returns 0 unless `realism_v1` (`src/farmbench/engine/machinery-system.ts:769-775`), and `get_upkeep` hides the ledger outside that ruleset (`src/farmbench/tools/registry/finance.ts:755-763`). Standard breakdown uplift instead uses an overdue-hours proxy, so `defer_upkeep` does not change breakdown odds there.
5. **Service cost is computed from the depreciated basis (MSH-04).** `machineMaintenanceCostCents` uses `machine.purchaseCostCents ?? machine.resaleValueCents` (`src/farmbench/engine/machinery.ts:37-44`), so a low-condition machine is serviced cheaply and restored to full — see stage 6.
6. **`maintenanceScheduled` has no due-day deadline (informational).** `schedule_maintenance` simply sets a boolean; there is no "due by day N" or overdue penalty for failing to schedule, so a deferred service is only punished indirectly through wear/hazard.

## Exact fixes

- In `completeRepairJob` (`src/farmbench/engine/shop.ts:285-315`), add a job `kind` (`'repair' | 'service'`) set at open time; when `kind === 'service'`, reset `lastServiceEngineHours: clock` engine hours and clear `maintenanceScheduled`, matching `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts:904-909`). For pure repair jobs, emit an explicit `shop:service-due` alert naming `schedule_maintenance` instead of silently leaving the due flag.
- Carry `enablingTool` on the `ShopAlert` produced in `src/farmbench/engine/shop.ts:317-353` and add `shop:due:`, `shop:ready:`, and `shop:service-due` to `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1952-1966`).
- Decide explicitly whether lay-up belongs in `standard`. If it does, remove the `realism_v1` guard in `applyMachineLayUp`/`applyMachineOdometer` and accept the golden-hash review; if it does not, state the limitation in `get_machinery_status`/`manage_shop due` output so the agent does not wait for a notice that will never come.
- For standard runs, expose the deferral tradeoff: have `get_upkeep` publish `debtByCategory` and `deferralTradeoff` values from `src/farmbench/engine/upkeep.ts:239` regardless of ruleset, and either feed `assetDebtHaircutPct`/`upkeepTimeWeightedDebtPoints` into `machineryNeglectUpliftPct` in standard or document that deferral is cosmetic there.
- Change `machineMaintenanceCostCents` (`src/farmbench/engine/machinery.ts:37-44`) to price from `fullConditionValueCents(machine)` and the condition points actually restored, mirroring `repairQuoteCents` in `src/farmbench/tools/registry/machinery-repair.ts:174-178`.
