# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` (store, dry_batch, aerate, bin_prep, transfer, bait, enter_bin, assign_bin_observer), `repair_structure`, `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `open_incident`/`respond_to_incident`, `store_grain` |
| Registration/availability predicate | storage/operations/machinery domains; bin entry gated by `binEntryAllowed` + `authorizeStorageEntry` |
| Handler | `tools/registry/storage.ts#storageToolEntries`; `tools/registry/infrastructure.ts#infrastructureToolEntries`; `tools/registry/machinery-repair.ts#repairStructureToolEntries` |
| Engine mutation | `storage-logistics.ts` (wet clocks, heating, mixing, prep, pests), `drying.ts` (dry/aerate/grade), `infrastructure-assets.ts#applyStorageExplosion`, `#applyStorageCombustionNight`, `#authorizeStorageEntry` |
| Scheduler/Night caller | `market-system.ts#createMarketSystem` (co-storage stamps), `finance-system.ts#createFinanceSystem` (structure wear), agronomy/livestock Night passes |
| Persisted state | lot moisture/grade/quantity, wet clocks, aeration metadata, structure condition/failure, prep stamps, pest population, drying batch queue |
| Observation/alert | `get_storage_status`, bin-safety status, heating/capacity/grade alerts |
| Recovery action | aerate, dry, cool, transfer, clean/prep/bait, inspect/repair, commercial dry, dispose |
| Buyer/disposal gate | `elevator.ts#assertLotSaleable`, `effectiveGradeForLot` |
| Ledger/NAV settlement | drying fuel/fee once keys, repair, spoilage write-down |
| Exact source symbol | `storage-logistics.ts`; `drying.ts#effectiveGradeForLot` |
| Evidence class | source-verified |

**Verdict: PASS for storage paths; PARTIAL for the dryer service path
(F-06-01).**
