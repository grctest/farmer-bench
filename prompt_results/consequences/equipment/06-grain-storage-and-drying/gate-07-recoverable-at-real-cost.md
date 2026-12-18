# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage aerate` (120 c/h), `dry_batch` (fuel + catalog fee), `move` (500-cent isolation once-key), `prep_bin` (2,500c + 2 owner hours), `bait` (4,000c), `protect_clamp` (1,200c), `refuel_dryer`; `repair_structure`; `repair_infrastructure_asset`; `inspect_infrastructure_asset`; `protect_from_flood`; `sell_structure`; commercial drying (helper only). |
| Registration/availability predicate | Phase `M/A/E`; repairs require a completed construct order (structure) or the asset id; protection charges 25,000c when no flood window is active. |
| Handler | `storage.ts#aerateStorage`/`#dryBatch`/`#prepBin`/`#moveStorageLot`/`#protectClampPaid`; `machinery-repair.ts#repair_structure`; `infrastructure.ts` repair/inspect/flood entries. |
| Engine mutation | `drying.ts#aerateGrainLot` moves moisture toward the air equilibrium and re-prices grade/value retention; `#dryGrainLot` resets loss share and clears the wet clock; `storage-logistics.ts#baitStoragePests` zeroes pests; `infrastructure-assets.ts#repairInfrastructureAsset` restores condition 100 and clears `failed`; `machinery-repair.ts#repair_structure` restores up to `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` at resale-proportional cost and calls `clearLinkedStorageFailure` at 100. |
| Scheduler/Night caller | Recovery is agent-driven; the Night then prices the improved state. |
| Persisted state | Moisture, quantity, grade, wet clock, prep/bait stamps, asset condition/failed, structure condition. |
| Observation/alert | Tool response (`costCents`, `moisturePct`, `equilibriumMoisturePct`, `conditionPct`) and the next status read. |
| Recovery action | The actions above. |
| Buyer/disposal gate | Post-recovery grade/moisture at the same outlets. |
| Ledger/NAV settlement | Each recovery posts once: aeration `utilities`/`cash`; drying `storage`/`cash` + `fuel_expense`/`cash` behind batch once keys; bait/prep/repair `storage` or `repairs`/`cash`; isolation `labor`/`cash`; protection `operations`/`cash` (25,000). Repair value gain is capped by the full-condition basis so it cannot mint NAV. |
| Exact source symbol | `src/farmbench/engine/storage-logistics.ts#baitStoragePests`; `src/farmbench/engine/drying.ts#aerateGrainLot`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Most recovery is real, bounded and charged once with no free full-value restoration: aeration can only approach the air equilibrium, drying posts shrink + fuel + fee, repair is priced from the full-condition basis, bait is 4,000c. Two required recoveries are unreachable: dryer service (`serviceDryer`, F-06-01) and dust cleanup (`cleanStorageStructure`, F-06-04).
