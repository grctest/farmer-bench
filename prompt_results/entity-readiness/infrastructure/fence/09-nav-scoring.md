# 9. NAV, write-down and scoring

## Scope

Verify `computeNav`/`computeDetailedNav` apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`, that
`FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the
sale side, and that a failed fence reduces NAV once and is restored on repair.

## Verdict

**Functional (single pricing path).** A registered fence is priced once:
`infrastructureAssetNavValueCents` values it as
`(registrationCostCents ?? 100,000) × conditionPct/100 − (failed ? repairCostCents : 0)`,
included inside the `structures` NAV bucket and repeated in the
`infrastructureAssetNavCents` audit sub-bucket. `computeNav` and
`computeDetailedNav` both route through `collectRawSums`, so the write-down is
single and the audit bucket cannot double count. The forced-liquidation basis
haircuts the `structures` bucket at 0.5. `FAILED_BIN_SPOILAGE_STEP` and
`failedStorageSpoilageFactor` are live but scoped to bin/silo/flower-cooler
structures, not fences. A failed fence reduces NAV once (condition loss plus one
`repairCostCents` write-down) and repair restores it to the condition-100 basis.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Single NAV pricer | pass | source-verified | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 27–48) |
| Included in `computeNav` | pass | source-verified | `collectRawSums` adds unlinked assets into `structures` and sets the `infrastructureAssetNavCents` audit bucket (`scoring.ts` 877–886, 907–915) |
| `computeDetailedNav` | pass | source-verified | `computeDetailedNav` (`scoring.ts` 2045–2060) calls `computeNav`; no second asset path |
| No double count | pass | source-verified | a linked asset (structure with `infrastructureAssetId`) is excluded from the bucket sum; a fence has no link so it is included once |
| Failed write-down once | pass | source-verified | `writeDown = asset.failed === true ? asset.repairCostCents : 0` — a flat per-failure write-down, not per-night |
| Restored on repair | pass | source-verified | `repairInfrastructureAsset` sets condition 100 / `failed:false`; NAV returns to `basis` × 1 |
| Forced-liquidation haircut | pass | source-verified | `structures: 0.5` in `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts` ~1155) |
| Structure write-down authority | pass (structures) | source-verified | `applyStructureWeatherDamage` writes structure condition and resale together; fencing assets use `conditionPct` only and the single pricer above |
| `FAILED_BIN_SPOILAGE_STEP` | pass (not fence) | source-verified | `infrastructure-assets.ts` 1372 = 0.25; `failedStorageSpoilageFactor` returns `min(2, 1 + step)` for failed linked bin/silo/cooler |
| Spoilage reaches sale side | pass (not fence) | source-verified | `market-system.ts` 652, `crop-quality.ts` 1401, `observe-views-slices.ts` 375, `registry/storage.ts` 2686 |
| Audit bucket serialization | pass | source-verified | `NavBreakdownSchema` optional `infrastructureAssetNavCents` (`runner/results.ts` 116); `NAV_BUCKET_BASES` labels it `basis` (`scoring.ts` 158) |
| Observation of NAV | pass | source-verified | `get_nav_breakdown` / `navFor` expose the bucket; `NAV_BUCKET_PRODUCERS` names the live producer |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | read via `get_nav_breakdown` (observability, `*`, order 6.6); scoring is a reserved tick slot run by `runTick` | source-verified |
| Exact schema | `NavBreakdownSchema` fields include `infrastructureAssetNavCents?: MoneySchema`; no fence-specific schema | source-verified |
| Availability predicate | always available (read) | source-verified |
| Dispatcher | read-only | source-verified |
| Handler | `get_nav_breakdown` → `computeDetailedNav`; no mutation | source-verified |
| Engine mutation | none on the NAV read; condition/failed written by inspection, Night, storm, flood, repair and construct | source-verified |
| Scheduler/Night caller | scoring runs in every `runTick` (`tick.ts` 83) | source-verified |
| Persisted state & invariants | reads `extendedSystems.infrastructure.assets[*].conditionPct/failed/registrationCostCents/repairCostCents`; all bounded by `assertInfrastructureState` | source-verified |
| Observation/alert | NAV bucket carried on run score cards; `get_infrastructure_status` shows condition/`serviceAvailable` | source-verified |
| Ledger/NAV settlement | registration `structures` 100,000c; failure writes down 15,000c condition + 15,000c impairment; repair posts 15,000c cash and restores 30,000c NAV; no cash on failure | source-verified |
| Exact source symbols | `computeNav`, `computeDetailedNav`, `collectRawSums`, `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor` | source-verified |

## Notes

- The `failed` write-down is the flat `repairCostCents` (15,000c), independent
  of how far condition fell; the condition term already carries the physical
  loss, so a fence failed at condition 85 sees a 30% NAV reduction
  (15,000c condition + 15,000c impairment).
- `applyStructureWeatherDamage` returns `writeDownCents` counting only
  structures; the damage to infrastructure assets is not added to that number,
  which can understate the reported event write-down. See FENCE-12.
- The `infrastructureAssetNavCents` audit bucket is not added to NAV sums again
  (it is already inside `structures`), so it cannot double count.
