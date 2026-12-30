# 9. NAV, write-down and scoring

## Scope

Verify `computeNav`/`computeDetailedNav` apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`, that
`FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the
sale side, and that a failed gate reduces NAV once and is restored on repair.

## Verdict

**Functional for NAV (partial only in that the gate has no production value).**
Registered infrastructure is priced once inside the `structures` bucket by the
single pricer `infrastructureAssetNavValueCents`: `registration basis ×
condition/100` minus one repair-cost write-down when `failed`. A failed gate at
condition 85 values at `85,000 − 15,000 = 70,000c`; repairing it restores
`100,000c` for 15,000c cash. The audit bucket `infrastructureAssetNavCents`
repeats the same number but is excluded from the totals (no double count).
`FAILED_BIN_SPOILAGE_STEP = 0.25` / `failedStorageSpoilageFactor` do reach the
Night spoilage and flower-decay/sale side, but are scoped to bin/silo/cooler
and correctly return 1.0 for a gate.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Single pricing authority inside `structures` | pass | source-verified | `computeRawNavSums` computes `unlinkedInfrastructureAssetNavCents` via `infrastructureAssetNavValueCents(state, linkedIds)` and adds it to `structures` (`scoring.ts` 867–892) |
| Audit bucket not double-counted | pass | source-verified | `infrastructureAssetNavCents` is set as a named audit sub-bucket and excluded from `total` sums (comment at `scoring.ts` 867–876; totals 1060–1120) |
| Condition-scaled write-down | pass | source-verified | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 27–48): `basis × condition/100`, minus `repairCostCents` if `failed` |
| Failed gate reduces NAV once | pass | source-verified | 100,000c at condition 100 → failed at 85: `round(100000×0.85) − 15000 = 70,000c`; no other price path writes the asset NAV |
| Repair restores NAV | pass | source-verified | `repairInfrastructureAsset` returns condition 100 + `failed:false`; NAV reprices to 100,000c (cash −15,000c) |
| Weather write-down single authority | pass | source-verified | `applyStructureWeatherDamage` writes structure condition/resale (`machinery.ts#applyStructureConditionWrite`) and asset `conditionPct`; scoring prices `fullResaleValueCents`/condition once (stage 7) |
| `applyStructureWeatherDamage` also returns a direct write-down | pass (structures only) | source-verified | `writeDownCents` sums structure resale deltas only; infrastructure asset damage is priced by the NAV read (no double write) |
| `FAILED_BIN_SPOILAGE_STEP = 0.25` | pass | source-verified | constant at `infrastructure-assets.ts:1372` |
| `failedStorageSpoilageFactor` reaches sale side | pass | source-verified | `crop-quality.ts:1401` (flower decay), `market-system.ts:652` (night stored-grain spoilage), `storage.ts:2686`, `observe-views-slices.ts:375` |
| Gate spoilage effect | none (correct) | source-verified | `failedStorageSpoilageFactor` returns 1 unless asset kind is `grain_bin`/`silo`/`flower_cooler` (`infrastructure-assets.ts` 1387–1422) |
| `structureProvidesService` gate effect | none (correct) | source-verified | only barn/shed callers (`registry/housing.ts:320`, `registry/machinery-logistics.ts:1521`) |
| Environmental quality bucket / power continuity | not gate | source-verified | `environmentalQualityBreakdown` power bucket reads `extendedSystems.power.availabilityFactor` written only by opt-in `applyPowerAvailabilityBucket` (`derivePowerAvailabilityFactor` 228–250); no gate credit |
| Score survival across tick/year | pass | source-verified | `infrastructureAssetNavCents` is recomputed from persisted asset state; `assertStateInvariants` runs at Night close and on snapshot read |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_nav_breakdown` / `get_infrastructure_status`; no gate-specific NAV tool | source-verified |
| Exact schema | read-only | source-verified |
| Availability predicate | `phase '*'` | source-verified |
| Dispatcher | read-only | source-verified |
| Handler | `scoring.ts#computeNav` (1141) / `computeDetailedNav` (2045) → `computeRawNavSums` (867–972) → `infrastructureAssetNavValueCents` | source-verified |
| Engine mutation | none (NAV is computed from persisted condition/failed) | source-verified |
| Scheduler/Night caller | NAV is read each snapshot/result, not a tick mutation; condition is mutated by inspect/Night/weather | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets[i].conditionPct` + `failed`; `assertInfrastructureState` bounds; `assertNavBreakdownReconciles` keeps buckets summing | source-verified |
| Observation/alert | `get_infrastructure_status.serviceAvailable`; NAV breakdown exposes `infrastructureAssetNavCents` inside `structures` | source-verified |
| Ledger/NAV settlement | registration 100,000c `structures`/`cash`; repair 15,000c `repairs`/`cash`; NAV tracks condition/failed | source-verified |
| Exact source symbols | `computeNav`, `computeDetailedNav`, `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `failedStorageSpoilageFactor`, `FAILED_BIN_SPOILAGE_STEP` | source-verified |

## Notes

- `infrastructureAssetNavCents` (the audit field) equals the sum over all
  assets, while the `structures` bucket uses only unlinked assets; a linked
  bin/cooler is priced once via its structure. For a gate (never linked) the
  two numbers agree.
- The power-continuity bucket is opt-in and generator-driven; it does not
  credit a gate.

