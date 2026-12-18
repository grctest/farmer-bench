# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` actions `prep_bin`, `dry_batch`/`dry`, `aerate`, `enter_bin`, `bait`, `move`, `refuel_dryer`, `protect_clamp`, `assign_bin_observer`, `bin_prep_status`, `estimate`; `store_grain`; `bin_entry`; `get_bin_safety_status`; `get_storage_status`; `inspect_infrastructure_asset`; `repair_infrastructure_asset`; `repair_structure`; `protect_from_flood`; `sell_structure`; `build_structure`. Mutation schemas accept the domain-wide migration key set (`registry-types.ts`). |
| Registration/availability predicate | `storageToolEntries` in the storage domain; `manage_storage`/`store_grain` phase `M/A/E`; `bin_entry` gated by confined-space safety resolved from state; infrastructure tools in the operations domain; structure sale/build in machinery/operations. |
| Handler | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`; `src/farmbench/tools/registry/structures.ts#structuresToolEntries`. |
| Engine mutation | `drying.ts` (`dryGrainLot`, `aerateGrainLot`, `applyCoStoredRiskIndexesNight`), `storage-logistics.ts` (`advanceWetHoldingClocks`, `advanceStoragePestsNight`, `baitStoragePests`, `transferGrainLot`), `infrastructure-assets.ts` (`applyStorageExplosion`, `applyStorageCombustionNight`, `advanceInfrastructureNight`, `inspect/repairInfrastructureAsset`), `bin-entry.ts#performBinEntry`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `runNightAutomations` every Night (L2307-2314) -> `automation.ts#runNightAutomations` (L547) -> `infrastructure-assets.ts#advanceInfrastructureNight` (L556); `market-system.ts#createMarketSystem` runs the wet-clock, shrink, heating, grade and co-storage pass (L518-755). |
| Persisted state | Lot moisture/grade/quantity, `wetHoldingHours`/`wetHoldingLimitHours`, `storageQuality`, `aerationEquilibriumTargetPct`, `coStoredMateRiskIndexes`, `pestContaminated`, `grainTemperatureC`; structure condition/prep/baited/pest population; infrastructure asset condition/due/failed/stamps; `dryingBatches`; dryer tank. |
| Observation/alert | `get_storage_status`, `get_bin_safety_status`, `get_infrastructure_status`; notices `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_PEST_SPREAD`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `STORAGE_HEATING_CONTAGION`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_*`. |
| Recovery action | `aerate`, `dry_batch`, `move`, `prep_bin`, `bait`, `enter_bin`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_structure`, `protect_from_flood`, commercial drying (unreachable helper). |
| Buyer/disposal sale gate | `elevator.ts#assertLotSaleable` (severe moisture), `drying.ts#effectiveGradeForLot` (mycotoxin/refusal/co-storage), `market-sale-paths.ts#settledLotPriceCents`, `storagePestBuyerGate` (haul only). |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`/`postOnceKeyedLedgerEntry`; accounts `storage`, `cash`, `repairs`, `losses`, `inventory`, `accounts_payable`, `fuel_expense`, `utilities`, `crop_sales`; `scoring.ts#computeNav` prices structure resale and infrastructure condition. |
| Exact source symbol | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#dryGrainLot`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Every storage-lot, wet/hot, aeration, mixing (fresh store),
overfill, storm/flood, pest-growth, explosion, combustion and drying path is reachable
through a public tool or Night pass. Not reachable: dryer service/derate/disposal
(no caller and no dryer acquisition, F-06-01); heat damage above the 60 C ceiling
(no source of `airTemperatureC > 60`, F-06-06); dust cleanup and the dust entry
refusal (`cleanStorageStructure`/`authorizeStorageEntry` have no caller, F-06-04);
pest refusal at any non-haul outlet (F-06-02). Helpers alone do not count.
