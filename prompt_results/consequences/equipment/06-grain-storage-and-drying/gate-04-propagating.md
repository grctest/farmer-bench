# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Co-store lots (`store_grain`, `move`), let a bin fail, hold warm wet grain, enter a bin. |
| Registration/availability predicate | storage domain; no caller flag can set the spread or mate indexes. |
| Handler | `storage.ts#storeGrain`/`#moveStorageLot`; Night passes in `market-system.ts` and `automation.ts`. |
| Engine mutation | `drying.ts#applyCoStoredRiskIndexesNight` stamps each resident's mates' clamped risk (self excluded, sorted, capped at 16); `#coStoredContagionUplift` adds `0.25 * peak` capped at 25 points to the sale grade; `infrastructure-assets.ts#applyStorageCombustionNight` adds +6 wet hours to non-heating co-stored lots per night; `storage-logistics.ts#advanceStoragePestsNight` contaminates every co-stored lot at population >= 40; `infrastructure-assets.ts#failedStorageSpoilageFactor` multiplies Night shrink up to 2x for lots in a failed linked bin; `elevator.ts#binGradeAfterMixing` downgrades the grade of every lot in a bin with spread > 2 points. |
| Scheduler/Night caller | `market-system.ts#createMarketSystem` (co-storage stamp L755, mixing grade L712); `automation.ts#runNightAutomations` -> `advanceInfrastructureNight` (combustion, pests). |
| Persisted state | `coStoredMateRiskIndexes`, `wetHoldingHours`, `pestContaminated`, grade, storage loss. |
| Observation/alert | `STORAGE_HEATING_CONTAGION`, `STORAGE_PEST_SPREAD`, `SILO_HEATING` on each lot. |
| Recovery action | Move the wet lot out (`manage_storage move`, 500-cent isolation once-key), aerate, dry, bait, repair. |
| Buyer/disposal gate | `effectiveGradeForLot` reads `coStoredMateRiskIndexes`; mixing grade persists into the sale grade. |
| Ledger/NAV settlement | Night loss postings; isolation 500c; bait 4,000c. |
| Exact source symbol | `src/farmbench/engine/drying.ts#coStoredContagionUplift`; `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Co-storage spreads through the persisted mate indexes, combustion adds wet hours, pests contaminate co-stored lots, mixing downgrades the whole bin and failed linked bins raise spoilage. The pest contamination then stops at the buyer: only the haul path reads it (F-06-02). The opening `grain_bin`/`silo` asset failures do not reach the hopper lots (F-06-07). Spread is farm-bounded by `OFF_FARM_SPREAD_SCOPE = 'farm_only'`.
