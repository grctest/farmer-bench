# Gate 2 — Immediate and stateful

**Gate verdict: PASS for harvest lot/field/machine state; FAIL for grain-tank state on the opening combine and for rock-trap/cleanout/spill state.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `start_work_order` (harvest effect), `activate_work_order`, `configure_machine`, `calibrate_equipment`, `unload_grain`, `repair_machine`, `manage_shop`, `manage_sprayer` (cleanout records), `sell_machine` |
| Registration / availability | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/field-work.ts]] |
| Handler | [[src/farmbench/tools/registry-work-orders.ts]] (`createOperationWorkOrder` for harvest), [[src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry]] |
| Engine mutation | [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]] → [[src/farmbench/engine/harvest.ts#harvestToInventory]] |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]]; [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Persisted state | Harvest `InventoryLot` (`L-<order id>`: quantity, moisture, testWeight, grade, value, harvestReport, combineLossApplied, wet-holding clock), field stand removal/residue, machine `condition`, `engineHours`, `grainTankBu`, `grainTankCapacityBu`, `rockTrap`, `outOfService`, `readyTick`, `calibrationDays`, `combineSettings` |
| Observation / alert | `COMBINE_SETTINGS_LOSS`, `GRAIN_TANK_FULL`, `MACHINE_GROUNDED`, `MACHINE_FIRE`, `SERVICE_DUE`, header mismatch codes, moisture/grade readouts |
| Recovery action | `configure_machine` (settings/header), `calibrate_equipment`, `repair_machine`, `manage_shop`, `unload_grain`, custom harvest, `dry`/`sell` |
| Buyer / disposal gate | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]; [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]] |
| Ledger / NAV | Rock/stone repairs `repairs`/cash; harvest cost `crop_*`; lot enters inventory NAV; machine resale in NAV |
| Evidence class | source-verified |

## First persisted mutation

The harvest completion removes the stand and mints one graded grain lot with moisture, test weight, grade, value, disease/sprout/DON stamps, `combineLossApplied: true`, a wet-holding clock, and a harvest report. Stone/rock damage posts `repairs`/cash and may lower machine condition. For a combine with the tank seam, `grainTankBu` increases, capped at capacity.

## Failures

- Opening combine: no `grainTankCapacityBu`, so the tank is never filled and `unload_grain` refuses.
- No writer for `rockTrap` or grain-path cleanout records.
