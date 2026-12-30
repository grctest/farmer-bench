# 9. NAV, write-down and scoring

## Scope

`computeNav` / `computeDetailedNav` must apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`; `FAILED_BIN_SPOILAGE_STEP =
0.25` and `failedStorageSpoilageFactor` must reach the sale side; and a failed
ditch must reduce NAV once and be restored on repair.

## Verdict

**Passes for NAV.** One pricer (`infrastructureAssetNavValueCents`), one
condition basis, one failure step, no double count with linked structures, and
repair restores the mark. The `FAILED_BIN_SPOILAGE_STEP` machinery is a linked
bin/silo concern and is present and wired; it does not change the ditch's NAV
directly. A storm-only write-down figure is under-reported in the alert text
([DITCH-10](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Single NAV pricer | pass | source-verified | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27–54); `infrastructure-service.ts#infrastructureAssetNavCents` delegates to it |
| Basis authority | pass | source-verified | `registrationCostCents ?? infrastructureRegistrationCostCents(kind)`; register writes cash 100,000c and NAV basis 100,000c |
| Condition scaling | pass | source-verified | `bounded(conditionPct, 0, 100, 100)/100`; failed adds one `repairCostCents` step (15,000c for a ditch) |
| No double count | pass | source-verified | `collectRawSums` (`scoring.ts` 847–965) excludes assets linked to a structure from the `structures` sum; `infrastructureAssetNavCents` is an audit bucket only, not added in `total` |
| `computeNav` / `computeDetailedNav` | pass | source-verified | both read `collectRawSums`; `assertNavBreakdownReconciles` keeps parts = whole |
| Failed ditch reduces NAV once | pass | source-verified | condition 100→85 and `failed`→ 85,000 − 15,000 = 70,000 (a 30,000c drop); one pricer runs once per NAV call |
| Repair restores NAV | pass | source-verified | `repairInfrastructureAsset` sets condition 100 / failed false → basis back to 100,000 |
| `applyStructureWeatherDamage` single authority | pass | source-verified | structure resale writedown through `applyStructureConditionWrite`; NAV reads `structureNavBasisCents`; for assets the same event writes `conditionPct` |
| `FAILED_BIN_SPOILAGE_STEP = 0.25` | pass | source-verified | `infrastructure-assets.ts` 1372; used by `failedStorageSpoilageFactor` (1387–1422) for linked bin/silo/flower cooler |
| Spoilage reaches sale side | pass | source-verified | `engine/crop-quality.ts` 1401 (flower decay), `engine/market-system.ts` 652 (Night shrink), `tools/registry/storage.ts` 2686 (refuses entry), `observe-views-slices.ts` 375 (display) |
| Storm write-down reported | **fail (low)** | source-verified | `applyStructureWeatherDamage.writeDownCents` excludes asset loss — DITCH-10 |
| Audit bucket serialization | pass | source-verified | `NavBreakdownSchema` optional `infrastructureAssetNavCents`; slots in `runner/results.ts`; not counted in total |
| Persistence | pass | source-verified | `FarmState` serialization carries `extendedSystems.infrastructure`; NAV is recomputed from state, never cached in a mutable ledger |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public nav tools | `get_nav_breakdown` (observability), `get_observation` NAV view, `computeNav`/`computeDetailedNav` in scoring | source-verified |
| Pricer | `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | source-verified |
| Aggregation | `engine/scoring.ts#collectRawSums` (877–885) → `assembleNav` (1040–1105) | source-verified |
| Failure write-down authority | condition −15 and `failed` set by `inspect`/`advanceNight`/weather/flood; storm resale write-down for structures by `applyStructureWeatherDamage` | source-verified |
| Restore | `repairInfrastructureAsset` / `applyInfrastructureConstruction` | source-verified |
| Observation | `get_nav_breakdown` rows, `infrastructureAssetNavCents` bucket with `basis` label (`NAV_BUCKET_BASES` line 158) | source-verified |
| Ledger | registration debits `structures`/credits `cash`; repair debits `repairs`/credits `cash`; NAV is not a ledger account | source-verified |
| Invariants | `assertNavBreakdownReconciles`; `assertInfrastructureState` | source-verified |
| Exact source symbols | `infrastructureAssetNavValueCents`, `computeNav`, `computeDetailedNav`, `collectRawSums`, `assembleNav`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor` | source-verified |

## Worked NAV arithmetic (source-derived)

| Event | Condition | failed | NAV (c) | Δ |
|---|---|---|---|---|
| Register (`100,000c` cost) | 100 | false | 100,000 | 0 total (cash → structures) |
| Inspection failure (−15) | 85 | true | 85,000 − 15,000 = 70,000 | −30,000 |
| Direct repair (15,000c) | 100 | false | 100,000 | +30,000 NAV, −15,000 cash |
| Storm severity 1 (40%) | 60 | false | 60,000 | −40,000 |

The cost side is in cash/ledger; the asset mark is `basis × condition/100 −
repairStep`. A ditch failure therefore costs NAV once through the condition
scaling plus the single repair-cost step, and is restored once on repair.

## Evidence class

`source-verified`. No runtime probe was run.

