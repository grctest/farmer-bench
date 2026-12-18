# Stage 5 — Application gates and setbacks

**Verdict: Functional** for the synchronous land-return path; the "real spread work order" premise is stale (F-WD-04) and the spreader-capacity guard is unmodeled (F-WD-06).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Gate | Requirement | Source symbol / line | Class | Result |
|---|---|---|---|---|
| Constants | `MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m | `manure-application.ts#MANURE_SETBACK_M :560-564` | source-verified | Pass |
| Constants | feet table 200/50/800 ft | `manure-application.ts#MANURE_SETBACK_FT :573-579`, `manureSetbackMetres :603-629` | source-verified | Pass |
| Gates | `manureSetbackCheck`, `manureWinterSpreadAssessment`, variance | `manure-application.ts#manureSetbackCheck :646-703`, `#manureWinterSpreadAssessment :204`, `#manureVarianceActive :182` | source-verified | Pass |
| Effective | gates change field nutrient state | `tools/registry/manure.ts#applyManure :559-710` calls `applyNutrients` with efficacy-scaled nutrients; `manure-storage.ts#applyFinishedCompost :1013-1130` calls `applySoilAmendment` then `applyNutrients` | source-verified | Pass |
| Effective | caller cannot forge nutrients/variance/AU | `applyManure` echoes ignored `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance` (`:325-338,459-483`); state-derived `waterClass`/`fieldBufferFt`/`incorporatedWithin24hSameDate` at `:557-576`; AU from `manureManagementStatus` (`:328-332`) | source-verified | Pass |
| Reachable / Effective | freeboard gate live | `tools/registry/manure.ts:615-633` uses `manureStorageSafe` with `MANURE_PROVISIONAL_FREEBOARD_PCT` | source-verified | Pass |
| Recoverable | specific rejections | `UNKNOWN_FIELD`, `UNKNOWN_ID`, `INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, `VALIDATION_ERROR`, `UNSUPPORTED`, `NOT_READY` | source-verified | Pass |
| Premise | "real spread work order" | no `createManureWorkOrder`; `apply_manure` is a synchronous `field_work` tool (`manure.ts:841-848`) | source-verified | **N/A (F-WD-04)** |
| Premise | "insufficient spreader capacity" guard | no spreader check in manure tools; `applyManure :819` publishes `laborMachineryAndSpreadingCost: 'not_modeled'` | source-verified | **Fail (F-WD-06)** |

## Complete trace

- **Public tool / schema:** `apply_manure` (`field_work`, `*`, generated schema from `input-schema-fallbacks.json`: `herdId`, `fieldId`, `manureKg`, `acres`, `applicationMethod`, optional `hoursToIncorporation`, `waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt`, `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance`, `animalUnitCapacity`); `manage_manure action=apply` (`field_work`, `M/A/E`, `windrowId` + `fieldId`).
- **Registration / availability:** `manureToolEntries` (`tools/registry.ts:165`) and `manureStorageToolEntries` (`:166`); no hidden prerequisite.
- **Handler → engine mutation:** `applyManure` validates ids, mass, acres≤field acres and application method, computes profile nutrients (`:418-435`), validates record units (`:681-701`), applies state-derived winter/setback/incorporation/freeze/rain/freeboard efficacy cuts (`:448-644`), scales nutrients once (`:648`), writes `applyNutrients` + organic matter (`:702-710`), draws mass from pool and storage (`:711-719`), and appends a `DrawnApplicationRecord` with `storageDrawn: true` (`:653-680,808`). `applyFinishedCompost` requires `cured`, applies the amendment, reuses the same setback/winter gates with the windrow's feedstock species and writes scaled nutrients.
- **Scheduler / Night caller:** `appliedTodayKg` (`manure-storage.ts:539-556`) lets `advanceManureStorageNight` (Night, `finance-system.ts:186`) skip `storageDrawn` records so the same mass is not debited twice.
- **Persisted state / invariants:** `extendedSystems.compliance.manureApplicationRecords`, `field.soil`, `extendedSystems.compliance.violations`, `manureStorage` levels; validated by `manure-invariants.ts#assertManureApplicationRecords :27-125` (gross/applied reconciliation, date/tick consistency) and `#assertManureStorageMassConservation`.
- **Observation / alert:** `applicationRules` projection (`:759-796`) is display-only; `get_manure_applications` and `get_mmp_status` expose records/threshold; violations feed the inspection lottery notices.
- **Ledger / NAV settlement:** efficacy-scaled N/P/K change `field.soil`, which `environmentalQualityBreakdown` prices; no cash is minted by a forged nutrient value because all nutrient inputs are engine-derived.

## Notes

- `manureSetbackCheck` itself defaults an omitted distance to compliant (`waterOk = input.distanceToWaterM === undefined || ...` at `:681-689`); both `applyManure` and `applyFinishedCompost` add an explicit `setbackDistancesUnknown` 0.5 efficacy cut and runoff violation, so the fail-closed behaviour is at the caller layer.
- Winter ban applies only to liquid CFO manure above 500 AU via `manureWinterSpreadAssessment`; the provisional calendar ban covers the rest; a caller boolean cannot lift either.

## Regression scenarios

- Positive: a field with water distance 10 m (or a high-quality water class at 200 ft) receives `apply_manure` → efficacy 0.5, one `manure_runoff` violation, soil N lower than the gross band, and a `setback_breach` warning in the result.
- Negative: `emergency_dnr_variance: true` from the caller is echoed in `ignoredArgs` and does not lift the winter efficacy cut; `hours_to_incorporation: -1` is rejected with `VALIDATION_ERROR` before any soil/nutrient write.
