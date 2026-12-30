# 9. NAV, write-down and scoring

## Scope

Verify `computeNav`/`computeDetailedNav` apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`, that
`FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the
sale side, and that a failed culvert reduces NAV once and is restored on
repair.

## Verdict

**Functional (with a notice-accuracy caveat).** A culvert is priced once by
`infrastructureAssetNavValueCents` inside the `structures` bucket (with the
audit sub-bucket repeated without double counting); a failed culvert is written
down once (condition × basis − repair cost) and restored on repair; structure
storm write-downs are single-authority; the spoilage step is live. The
`STRUCTURE_STORM_DAMAGE` notice under-reports the monetary write-down
(CULVERT-11).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| NAV aggregator | pass | source-verified | `computeNav`/`computeDetailedNav` (`scoring.ts`) call `collectRawSums` → `assembleNav` |
| Infrastructure pricing | pass | source-verified | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 27–48): `basis = registrationCostCents ?? infrastructureRegistrationCostCents(kind)`, `max(0, round(basis × condition/100) − (failed ? repairCostCents : 0))` |
| Single counting | pass | source-verified | `collectRawSums` (`scoring.ts` 866–890) excludes assets linked to `state.structures` from the bucket sum (avoiding double count with the linked structure); a culvert is unlinked and counted once in `structures`; `infrastructureAssetNavCents` is an audit sub-bucket outside the NAV sums |
| Failed culvert write-down | pass | source-verified | condition 100 → fail at 85 and `repairCostCents = 15,000c`: 100,000 → 85,000 → 70,000; repair → 100,000 (source arithmetic) |
| Restored on repair | pass | source-verified | `repairInfrastructureAsset` sets condition 100, `failed:false`; the nav helper then returns the full 100,000c basis |
| Structure single authority | pass | source-verified | `applyStructureWeatherDamage` writes `condition` + `resaleValueCents` via `applyStructureConditionWrite` (`machinery.ts` 527–541); `structureNavBasisCents` prices `fullResaleValueCents` (no second write-down) |
| Spoilage step | pass | source-verified | `FAILED_BIN_SPOILAGE_STEP = 0.25` (`infrastructure-assets.ts` 1372); `failedStorageSpoilageFactor` returns `min(2, 1 + 0.25 × failedCount)` or per-structure 1.25 |
| Spoilage reaches sale value | pass (storage) | source-verified | `market-system.ts` ~652 multiplies nightly spoil by `failedStorageSpoilageFactor`; `crop-quality.ts` 1401 and `observe-views-slices.ts` 375 use the same authority; `registry/storage.ts` 2686 blocks storing into a failed bin (`STRUCTURE_FAILED`) |
| Culvert spoilage | n/a | source-verified | culvert is not a storage asset, so `failedStorageSpoilageFactor` never applies to it (correct) |
| Storm notice write-down | **fail** | source-verified | notice `writeDownCents` sums structures only (CULVERT-11) |
| Scoring includes asset | pass | source-verified | the `structures` bucket is part of `environmentalQualityBreakdown` / NAV sums; forced basis applies `FORCED_LIQUIDATION_HAIRCUTS` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_nav_breakdown` (reads `computeDetailedNav`); no mutation tool | source-verified |
| Availability predicate | phase-compatible read | source-verified |
| Handler | `get_nav_breakdown` reads the reconciled NAV rows including the `infrastructureAssetNavCents` audit field (`registry`/`observability.ts` 1555) | source-verified |
| Engine mutation | none (NAV is recomputed from persisted state each read) | source-verified |
| Scheduler/Night caller | NAV is computed on demand; `covenantsNight` also calls `computeNav(next).total` (finance-night) | source-verified |
| Persisted state & invariants | reads `extendedSystems.infrastructure.assets[*].conditionPct/failed/repairCostCents/registrationCostCents`; `assertInfrastructureState` bounds them | source-verified |
| Observation/alert | `infrastructureAssetNavCents` audit bucket; `get_nav_breakdown` reconciliation; no separate culvert alert | source-verified |
| Ledger/NAV | registration 100,000c post; repair 15,000c post; failed state reduces NAV once; repair restores | source-verified |
| Exact source symbols | `computeNav`, `computeDetailedNav`, `collectRawSums`, `infrastructureAssetNavValueCents`, `structureNavBasisCents`, `applyStructureWeatherDamage`, `applyStructureConditionWrite`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor` | source-verified |

## Notes

- The failed-state write-down `repairCostCents` is subtracted once as a
  separate term in addition to the condition write-down; the two together
  encode the loss (not a double count of the same quantity). A repair pays the
  same `repairCostCents` in cash and restores the condition basis.
- Pledged/collateral and lien mechanics (`lienSaleGuard`,
  `SALE_REQUIRES_LIEN_RELEASE`) do not apply to the culvert: it has no sale
  outlet (only `dispose_infrastructure_asset`, which posts no cash) and is not
  a freezing asset; the lien-blocked sale in stage 10 is a farm-wide gate, not
  a culvert mechanic.
