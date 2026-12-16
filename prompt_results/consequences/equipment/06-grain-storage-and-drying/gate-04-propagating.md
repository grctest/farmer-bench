# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | co-store a warm wet lot with dry lots; let a bin fail |
| Engine | `drying.ts#coStoredContagionUplift` (`CO_STORAGE_CONTAGION_SHARE` 0.25, cap 25 points), `#applyCoStoredRiskIndexesNight`; `infrastructure-assets.ts#failedStorageSpoilageFactor` (`FAILED_BIN_SPOILAGE_STEP` 0.25); `storage-logistics.ts#siloHeatingRiskLots`, `#storagePestNightGrowth`/`#advanceStoragePestsNight` contaminating co-stored lots. |
| Spread path | one wet lot -> mates' risk indexes -> drying capacity -> trucks -> elevator refusal; one failed bin -> all lots inside. |
| Persistence | mate risk indexes clamped/sorted; stamps cleared on transfer. |
| Observation | storage alerts. |
| Recovery | move the wet lot out (500c), repair the bin. |
| Buyer/disposal gate | persisted grade. |
| Ledger/NAV | write-downs. |
| Exact source symbol | `drying.ts#coStoredContagionUplift`; `infrastructure-assets.ts#failedStorageSpoilageFactor` |
| Evidence class | source-verified |

**Verdict: PASS.**
