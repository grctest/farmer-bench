# Stage 5 — Application gates and setbacks

## Scope

Verify `manureSetbackCheck` (water 30 m, well 30 m, house 90 m; feet table 200/50/800 ft), `manureWinterSpreadAssessment` and prohibition rules gate a real spread work order and change the field's nutrient state, not just a report.

## Evidence matrix

| Gate | Trace |
|---|---|
| Base setbacks | `MANURE_SETBACK_M` = `{ waterM: 30, wellM: 30, houseM: 90 }`; `MANURE_SETBACK_FT` = `{ highQualityWaterFt: 200, outstandingIowaWaterFt: 800, mitigatedFt: 50, feetToMetres: 0.3048, minimumVegetatedBufferFt: 50 }` (`source-verified`). |
| Calibrated water setback | `manureSetbackMetres` returns 800 ft for `outstanding_iowa_water`, 200 ft for `high_quality` unless incorporated within 24 h same date or ≥50 ft buffer (then 50 ft), and 30 m for `ordinary`; inputs come from `FieldState`, not caller `water_class` (ignored and echoed) (`source-verified`). |
| Setback check | `manureSetbackCheck` sets `waterOk`, `wellOk`, `houseOk`, `breach`, `efficacyFactor = 0.5` on breach and warnings `setback_breach:*`. Missing distance fields are handled by the handler (unknown distances get 0.5 efficacy and a violation) (`source-verified`). |
| Winter rules | `MANURE_WINTER_RULES`: snow-covered Dec 21–Apr 1 (crop days 296–365, 1–32, ≥10 cm); frozen Feb 1–Apr 1 (338–365, 1–32); applies only to liquid `thousand_gallons` manure above 500 AU; exemption only `emergency_dnr_variance` (`manureVarianceActive`, state-issued via `issueManureVariance`; caller booleans ignored) (`source-verified`). |
| Winter fallback | When the calibrated rule is not applicable, `isWithinProvisionalWinterManureBan` still flags Dec 21–Apr 1; at exactly 500 AU the calibrated assessment is not applicable, so the legacy ban remains active (`source-verified`). |
| Executed | `apply_manure` handler reads field and herd state, validates `manure_kg` (finite > 0) and `acres` (≤ field.acres), resolves the species profile, checks profile band/unit validation, computes gross nutrients, then applies winter, frost, heavy-rain, setback, incorporation-timing, freeboard and repeat-runoff checks. Each breach multiplies `efficacyFactor`, calls `recordViolation` and adds warnings; it does not block (`source-verified`). |
| Effective | `scaleNutrientsByEfficacy` scales `soilApplication` and summary nutrients; `applyNutrients(field.soil, scaled.soilApplication)` and `withOrganicMatter` mutate `fields[].soil`. The persisted `ManureApplicationRecord` keeps gross nutrients plus `efficacyFactor`, `setbackBreach` and `setbackWarnings`; mass is drawn once via `removeManureFromPool` and `drawManureFromStorage`; the record is stamped `storageDrawn: true` (`source-verified`). |
| Work order / spreader | No spread work order exists: `apply_manure` mutates immediately and declares `laborMachineryAndSpreadingCost: 'not_modeled'`. There is no spreader capacity gate or refusal for insufficient spreader capacity — **PIT-04 (Medium)** (`source-verified`). |
| Persisted state | `fields[].soil` N/P/K and organic matter; `extendedSystems.compliance.manureApplicationRecords[]`; `extendedSystems.compliance.violations[]`; `state.livestock[].manureKg`; `extendedSystems.manureStorage.facilities[].levelKg`; `massLedger.appliedKg` (`source-verified`). |
| Invariants | `assertManureApplicationState` validates record units/bounds; nutrient mass balance checks in soil invariants (`src/farmbench/engine/state/manure-invariants.ts`, `invariants*.ts`). |
| Observation / alert | `apply_manure` result returns `applicationRules` (setbacks, winter windows, plan-required, gross/applied nutrient effects), `warnings`, `ignoredArgs` and `nutrientEvidenceStatus`; `get_manure_applications` and `manureReadinessObservation.applications` expose records; `manureAlerts` is the storage alert surface (`source-verified`). |
| Ledger / NAV | `apply_manure` itself posts no cash cost (explicitly not modelled); `applyFinishedCompost` posts through `applySoilAmendment`; field soil N/P/K feed `environmentalQualityBreakdown` NAV (`source-verified`). |
| Evidence class | `source-verified`; `tests/unit/manure-fixes-gates.test.ts` is `committed-artifact`, not executed. |

## Trace

- **Public tool/action:** `apply_manure` (order 19, phase `*`); `manage_manure action=apply` (compost path); `issue_dnr_variance` (order 19.05).
- **Availability:** `apply_manure` in every phase; `issue_dnr_variance` `M/A/E`; no `available` predicate on either.
- **Handlers:** `applyManure` in `src/farmbench/tools/registry/manure.ts`; `manureStorageToolEntries` apply branch.
- **Engine mutations:** `calculateManureNutrients`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming`, `manureStorageSafe`, `applyNutrients`, `withOrganicMatter`, `recordViolation`, `removeManureFromPool`, `drawManureFromStorage`; compost path `applyFinishedCompost` → `applySoilAmendment`.
- **Night caller:** none for the gate itself; the `storageDrawn` flag prevents the Night pass from double-debiting mass.
- **Persisted state:** field soil; `manureApplicationRecords`; `violations`; herd pool; storage level; `manureVariances`.
- **Invariant:** `assertManureApplicationState`; soil and ledger invariants.
- **Observation:** `applicationRules`, `warnings`, `get_manure_applications`, `manureReadinessObservation`, `manureAlerts`.
- **Ledger / NAV:** no spread cost; compost amendment cost through `applySoilAmendment`; soil state in NAV.
- **Exact symbols:** `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `MANURE_WINTER_RULES`, `manureSetbackCheck`, `manureSetbackMetres`, `manureWinterSpreadAssessment`, `isWithinProvisionalWinterManureBan`, `manureVarianceActive`, `issueManureVariance`, `manureIncorporationTiming`, `calculateManureNutrients`, `manureStorageSafe`, `applyNutrients`.
- **Evidence class:** `source-verified`.

## Findings touching this stage

- **PIT-04 (Medium):** application is a direct mutation, not a spread work order; no spreader capacity gate, no machine/labour gate, no spread cost.
- **PIT-10 (Low):** `apply_manure` has no required-argument groups in the registry schema, so an empty call reaches the handler and returns `UNKNOWN_FIELD`/`UNKNOWN_ID` instead of a boundary `VALIDATION_ERROR`.
- **PIT-08 (Low):** `manage_manure action=apply` closed schema rejects snake_case `windrow_id`/`field_id` aliases that the handler accepts.

## Verdict

**Partially functional** — the setback and winter gates are live, consequential and change field nutrients; the intended work-order/spreader gate is absent.
