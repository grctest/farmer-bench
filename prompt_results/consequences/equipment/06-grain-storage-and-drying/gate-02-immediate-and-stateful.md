# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage dry_batch`, `aerate`, `prep_bin`, `bait`, `move`, `refuel_dryer`; `store_grain`; `bin_entry`; `repair_structure`; `repair_infrastructure_asset`. |
| Registration/availability predicate | storage domain, phase `M/A/E`; bin-entry safety gate; repair tools require a construct order (structure) or the asset id (infrastructure). |
| Handler | `storage.ts#dryBatch` (L1151), `#aerateStorage` (L1705), `#prepBin` (L822), `#moveStorageLot` (L1868), `#refuelDryer` (L635); `infrastructure.ts` repair/inspect entries. |
| Engine mutation | `drying.ts#dryGrainLot` moves moisture to target, re-prices quantity by dry matter, resets `storageLossPct` to 0, moves the storage-quality moisture copy, drops a stale aeration target and clears the wet clock when at/below the catalog safe maximum; `#recordFinishedDryingBatch` appends a batch; `storage-logistics.ts#transferGrainLot` re-homes a lot and `#clearCoStorageStamps` drops stale mate stamps; `#baitStoragePests` zeroes the population and clears `pestContaminated`. |
| Scheduler/Night caller | `market-system.ts#createMarketSystem`: `advanceWetHoldingClocks` each phase, Night shrink/heating/grade. `scheduler/index.ts#createSchedulerSystem` -> `runNightAutomations` -> pest growth, explosion, combustion. |
| Persisted state | First effect is a persisted lot write: `moisturePct`, `quantity`, `valueCents`, `grade`, `wetHoldingHours` cleared or retained on partial batches, `storageQuality`, `dryingBatches`; or a structure write: `pestPopulation`, `lastPestBait*`, `lastBinPrep*`, `condition`, `stormDamagePct`; or an asset write: `conditionPct`, `failed`, `lastInspected*`. |
| Observation/alert | Post-action tool data (`moisturePct`, `quantityBu`, `costCents`, `batchId`, `heatDamageShare`, `overflowBu`); Night notices. |
| Recovery action | Re-dry, aerate, move, bait, prep, inspect, repair. |
| Buyer/disposal gate | The mutated lot grade/moisture is what `effectiveGradeForLot` and `settledLotPriceCents` read at every outlet. |
| Ledger/NAV settlement | Fuel and fee post once per batch (`dryerBatchOnceKey`/`dryerBatchFeeOnceKey`); bait 4,000c; prep 2,500c; aeration fan 120c/h; repairs at recorded cost. |
| Exact source symbol | `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/tools/registry/storage.ts#recordDryingBatch`. |
| Evidence class | source-verified |

**Verdict: PASS.** The first effect is always a persisted lot/structure/asset mutation, never a response-only label; a replayed `dry_batch` returns `replayed: true` without a second write or charge.
