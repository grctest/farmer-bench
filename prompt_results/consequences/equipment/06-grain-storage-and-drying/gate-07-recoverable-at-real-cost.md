# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `aerate`, `dry_batch`, transfer, `bin_prep`, bait (4,000c), inspect/repair structure, commercial dry, dispose |
| Engine | `drying.ts#aerateGrainLot`, `#dryGrainLot`, `storage-logistics.ts#baitStoragePests`, `infrastructure-assets.ts#repairInfrastructureAsset`; `serviceDryer` exists but is unreachable. |
| Recovery gain | bounded: aeration lowers the equilibrium moisture and the mycotoxin index, drying resets the loss share; bait zeroes the structure's pest population and clears `pestContaminated` flags. |
| Persistence | history not erased. |
| Observation | status after action. |
| Buyer/disposal gate | post-recovery grade. |
| Ledger/NAV | paid once. |
| Exact source symbol | `storage-logistics.ts#baitStoragePests`; `drying.ts#aerateGrainLot` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Most recovery is real and charged once, but a failed dryer
cannot be serviced because no tool or Night pass calls `serviceDryer`.
