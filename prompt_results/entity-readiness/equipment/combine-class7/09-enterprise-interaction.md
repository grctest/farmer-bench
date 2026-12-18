# Stage 9: Interaction with the enterprise it serves (grain handling, storage, custom-hire fallback)

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `unload_grain`, `hire_contractor`, `manage_storage`, work-order tools registered once |
| Reachable | PASS | capacity/catalog/cash gates state-derived; contractor capacity checked in market view |
| Executed | PASS | completion writes real lots; unload moves lots to a real bin; contractor harvest writes real field effect |
| Effective | PASS | storage capacity and wet-holding clocks persist; no grain from a job that never ran |
| Observable and recoverable | PASS | BIN_FULL/TANK_CAPACITY codes, storage and contractor market reads |
| Settled and durable | PASS | inventory/ledger post once; invariants post-invoke/tick |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` + `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` count only delivered, serviceable, non-grounded, non-laid-up fleet machines | source-verified |
| Receiving asset | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` (loaded by `catalog/loader.ts`); `crop-completion-harvest.ts` resolves `handlingProfile = grainHandling?.profiles.find(...)`, carries `handling_class`, `safe_storage_moisture_pct.max`, `short_term_holding_hours.min` onto the lot | source-verified |
| Storage gate | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` + `storedQuantityInStructure`; BIN_FULL gate in `crop-completion-harvest.ts` lines 680–714; unload gate in `registry/machinery-logistics.ts#unloadGrainToolEntry` lines 683–701 | source-verified |
| Wet clock | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest` + `#safeStorageMoisture` + `#clearWetClockIfDry`; `storage-logistics.ts` advances `wetHoldingHours` by elapsed hours and emits `WET_HOLDING_LIMIT`; clocks begin at harvest | source-verified |
| Grain reality | `src/farmbench/engine/harvest.ts#harvestToInventory` mints `L-<order id>` only at work-order completion; `unload_grain` moves only lots whose id/lineage resolves to a real harvest order for that machine | source-verified |
| Custom combine | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` accepts `combine_harvest`, checks real contractor market capacity, locks cost, and writes a genuine `harvest_crop` effect (contractor brings its own combine/header); a downown farm combine is thus substitutable capacity | source-verified |

## Entity-specific checks

- The combine is counted as capacity only from the serviceable delivered fleet; a grounded/laid-up unit fails binding rather than completing for free.
- Grain only appears from a completed combine job or a capacity-checked custom-hire booking; no phantom lots.

## Findings

- No stage-specific finding.

Back to the [index](README.md).
