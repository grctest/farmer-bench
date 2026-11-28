# Stage 09 — NAV, write-down and scoring (fence)

**Intent.** One authority prices the fence and its failure; NAV and cash post once and restore on repair.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Single NAV authority | `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (lines 35-48): `basis * condition/100` minus `repairCostCents` when `failed`; consumed by `engine/scoring.ts#computeNav` at line 557 (`infrastructureAssetNavCents`) | Pass |
| Write-down source | `failed` is set by inspection/Night and cleared by repair or `clearLinkedStorageFailure`; `applyStructureWeatherDamage` owns structure write-down (separate structures bucket) | Pass |
| Spoilage reach | `FAILED_BIN_SPOILAGE_STEP = 0.25` / `failedStorageSpoilageFactor` (lines 691-719) reach sale via `market-system.ts` and `tools/registry/storage.ts` — scoped to `grain_bin`/`silo`, correctly not a fence | Pass (N/A) |
| Cash / ledger | Registration, repair and protection each post one ledger pair; repair at stored cost only (lines 523-542) | Pass |
| Divergent helper | `infrastructureAssetNavCents` (`infrastructure-service.ts` lines 299-305) re-exported but has no value caller | F-06 |
| Opening asymmetry | Register at condition 80 -> NAV bucket ~80,000c against 100,000c cash debit | F-07 |
| Invariants | `assertInfrastructureState` + `assertStateInvariants` hold on the asset fields; recomputed resale not applicable to non-structure assets | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Single aggregator | `scoring.ts` line 557 / `computeDetailedNav` line 725 | source-verified | Pass |
| Failed write-down once | `infrastructureAssetNavValueCents` lines 40-46 | source-verified | Pass |
| Restore on repair | `repairInfrastructureAsset` line 513 | source-verified | Pass |
| Divergent helper uncalled | grep: only definition/re-export | source-verified | F-06 |
| Opening NAV/cash gap | register condition 80 + basis 100,000c | source-verified | F-07 |

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** positive — failure reduces NAV once, repair restores it; negative — replayed repair or duplicate registration posts no second cash/NAV change.
