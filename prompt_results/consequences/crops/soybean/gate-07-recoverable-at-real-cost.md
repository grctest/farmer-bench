# Gate 7 — Recoverable at real cost

**Verdict: Pass.** Soybean failures have paid, bounded recovery paths that are charged once and leave residual damage. None silently restores full value.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | `get_replant_advice`, `plant_field` (replant), `spray_field`, `manage_storage` (`dry_batch`, `aerate`, `bait`, `prep_bin`), `store_grain`/`move`, `terminate_crop` (failed/cover), `sell_spot`/`settle_elevator`/`settle_specialty_contract`, disposal. |
| Registration and availability predicate | Registered in `TOOL_REGISTRY`; `manage_storage` and `store_grain` in the storage domain (dry-run enabled); replant requires a failed stand or `replantRecommended`. |
| Handler | `registry-work-order-planting.ts` (replant economics), `registry/storage.ts#storageToolEntries`, `registry-work-orders.ts#createTerminateWorkOrder`. |
| Engine mutation | Replant charges a second seed cost and resets the stand with residual population/quality loss; drying removes moisture but keeps grade/heat damage; aeration lowers equilibrium moisture only; bait zeroes structure pests; isolation clears co-storage stamps. |
| Scheduler/Night caller | `dryerBatchOnceKey` once keys, `CO_STORAGE_ISOLATION_ONCE_PREFIX`, `baitStoragePests` stamp, scheduler completions. |
| Persisted state | New/updated stand, drying-batch queue record (`recordFinishedDryingBatch`), lot moisture copy, structure `lastBait...`, ledger postings. |
| Observation/alert | Drying/queue status, bin_prep_status, pest exposure, post-dry grade. |
| Recovery action | Replant, spray, dry, aerate, bait, isolate, dispose. |
| Buyer/disposal gate | Residual grade/refusal survives recovery (`effectiveGradeForLot`, `refusedLotDisposal`). |
| Ledger/NAV settlement | Costs post to seed, drying, repairs, labour; NAV rises only by the residual value actually recovered. |
| Exact source symbol | `timing-curves.ts#replantEconomics` (live at `registry-work-order-planting.ts:874` and `crop-zones.ts:970`); `drying.ts#planDryerBatch`, `#dryerBatchFuelGallons`, `#recordFinishedDryingBatch`, `#assertDryingBatchState`; `storage-logistics.ts#baitStoragePests`; `drying.ts#CO_STORAGE_ISOLATION_COST_CENTS`. |
| Evidence class | source-verified. |

**Residuals.** A dried lot keeps its storage-loss share and heat damage; a replanted stand keeps the lost seed and the season delay; a baited bin keeps the contaminated-lot flags until cleared; a year-late harvest is capped at 100% loss. Recovery is real but never a reset.
