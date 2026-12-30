# 9. NAV, write-down and scoring

## Scope

Verify `computeNav`/`computeDetailedNav` apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`, that
`FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the
sale side, and that a failed pump reduces NAV once and is restored on repair.

## Verdict

**Functional.** Registered infrastructure is priced once per asset by the
single pricer `infrastructureAssetNavValueCents` (cost basis × condition/100
minus one `repairCostCents` write-down when failed) and counted in the
`structures` bucket of both NAV bases; `infrastructureAssetNavCents` is a
reconcilable sub-bucket, not a double count. A pump write-down reduces NAV once
and repair restores it. `FAILED_BIN_SPOILAGE_STEP`/`failedStorageSpoilageFactor`
are storage-only (bin/silo/cooler) and do not apply to a pump.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Single NAV pricer | pass | source-verified | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 27–48): `basis = registrationCostCents ?? infrastructureRegistrationCostCents(kind)`; `basis × condition/100 − (failed ? repairCostCents : 0)` |
| `computeNav` includes it | pass | source-verified | `collectRawSums` adds unlinked infrastructure assets to `structures` (`scoring.ts` 866–890); `computeNav` at 1141 and `computeDetailedNav` at 2045 reconcile via `reconcileNavBreakdown` |
| Sub-bucket reconciliation | pass | source-verified | `infrastructureAssetNavCents` exposed as an audit bucket; linked assets excluded from the structure bucket to avoid double counting (`scoring.ts` 872–884, 963, 1101) |
| Failed pump reduces NAV once | pass | source-verified | failed asset gets one `repairCostCents` (15,000c) write-down plus its condition loss; no second write-down path (weather writes condition only) |
| Repair restores | pass | source-verified | `repairInfrastructureAsset` sets condition 100 and `failed:false`, so the pricer returns the full basis again |
| `applyStructureWeatherDamage` write-down authority | pass | source-verified | storm/flood write condition and `failed` on the same asset; NAV sees the change through the single pricer (`scoring.ts` 866–890) |
| `FAILED_BIN_SPOILAGE_STEP` | pass (storage only) | source-verified | `FAILED_BIN_SPOILAGE_STEP = 0.25` (`infrastructure-assets.ts` 1372); `failedStorageSpoilageFactor` returns 1.5× for failed grain_bin/silo/cooler (1387–1422) |
| Sale-side spoilage | pass (storage only) | source-verified | `crop-quality.ts` 1401 and `market-system.ts` 652 apply the factor to stored lots; a pump is not a storage structure |
| Power availability bucket | opt-in | source-verified | `extendedSystems.power.availabilityFactor` is written only by `applyPowerAvailabilityBucket` when `runConfig.enablePowerAvailabilityBucket` is set (`power-system.ts` 228–262); `environmentalQualityBreakdown` consumes it with neutral default (`scoring.ts` 711–780). Not credited for pump |
| Registered pump basis | pass | source-verified | `register_infrastructure_asset` does not stamp `registrationCostCents`, so the pricer uses the 100,000c published rate (a registered pump's basis equals cash spent) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_nav_breakdown` / scoring reads; registration/repair mutate the asset that NAV prices | source-verified |
| Exact schema | n/a (NAV read tools generated) | source-verified |
| Availability predicate | NAV computed at scoring tick and by detail reads | source-verified |
| Dispatcher | `computeNav`/`computeDetailedNav` invoked by score/settlement tools and `scoreFarmRun` | source-verified |
| Handler | n/a | source-verified |
| Engine mutation | registration post + condition/failed writes; no second pricing write | source-verified |
| Scheduler/Night caller | `scoring` tick system recomputes NAV; `structuresWearNight` does not touch infrastructure (PUMP-04) | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets`; `registrationCostCents`, `conditionPct`, `failed`, `repairCostCents`; `assertInfrastructureState`; `assertNavBreakdownReconciles` | source-verified |
| Observation/alert | `get_infrastructure_status` shows condition/failed; NAV breakdown shows `structures` + `infrastructureAssetNavCents` | source-verified |
| Ledger/NAV settlement | registration: `structures` debit / `cash` credit; repair: `repairs` debit / `cash` credit; NAV write-down is condition-driven | source-verified |
| Exact source symbols | `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `computeNav`, `computeDetailedNav`, `failedStorageSpoilageFactor`, `FAILED_BIN_SPOILAGE_STEP` | source-verified |

## Notes

- Because registration costs and immediately prices the same basis, NAV is
  unchanged by registration; the pump is a fair-value asset with no
  appreciation.
- `infrastructureAssetNavCents` (`infrastructure-service.ts` 356–362) delegates
  to `infrastructureAssetNavValueCents` with a one-asset synthetic state; it is
  a convenience wrapper and not a second pricer.
- No runtime NAV probe was executed; these are source-derived.

