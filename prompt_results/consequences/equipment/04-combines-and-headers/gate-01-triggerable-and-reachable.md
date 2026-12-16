# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field` / `create_harvest_work_order` / zoned harvest (`registry-work-order-harvest.ts`), `activate_work_order`, `configure_machine`, `unload_grain`, `calibrate_equipment`, `repair_machine`, `refuel`, `lay_up_machine` |
| Registration/availability predicate | machinery/field_work; `scheduler/machine-capability.ts#machineCapabilityVerdict` (combine capability, header mount `combine`, header crop scope, service, delivery, grain tank, fuel) |
| Handler | `registry-work-order-harvest.ts#createHarvestWorkOrder`, `#parseHarvestSettingFields`; `machinery-logistics.ts#unloadGrainToolEntry` |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest.ts#combineLossFromSettings`, `#harvestToInventory`, `#rockIngestionOutcome`, `#applyHarvestDowntime` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `machinery-system.ts#applyCombineLoss` |
| Persisted state | harvest lots `L-<order.id>`, `grainTankBu`, header condition, combine settings/calibration, stand removed, stone load |
| Observation/alert | harvest window, tank, `SERVICE_DUE`, `COMBINE_SETTINGS_LOSS`, `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK` |
| Recovery action | reconfigure, calibrate, unload, repair, dry |
| Buyer/disposal gate | lot grade/dockage outlets |
| Ledger/NAV settlement | harvest lot book value, repair/rock postings |
| Exact source symbol | `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest.ts#combineLossFromSettings` |
| Evidence class | source-verified |

**Verdict: PASS.** All four assets reach the harvest seam; both headers are opening.
