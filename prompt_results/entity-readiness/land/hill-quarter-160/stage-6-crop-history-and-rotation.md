# Stage 6 — Crop history and rotation memory (`hill_quarter_160`)

**Stage verdict: Fully functional.** The four-season history store persists, the rotation penalty uses the exact published coefficients, and the penalty and legume credits reach yield and soil N. Zone history is merged into field history and read by the zoned rotation factor.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `withFieldHistory` keeps most recent four seasons, year-authoritative | source-verified | `engine/field-history.ts#withFieldHistory:24-46` |
| `cropHistorySequence`, `yearsSinceHistoryCrop` | source-verified | `field-history.ts:102-126` |
| `rotationAcceptance`: 0.12 gap interval, 0.04/yr consecutive cap 0.15, floor 0.7 | source-verified | `field-history.ts#rotationAcceptance:149-210` |
| `rotationDiversityIndex`, `plantingRotationQuality`, `ROTATION_INTERVAL_YEARS` | source-verified | `field-history.ts:214-225,638-663`; `crop-quality.ts:1680` |
| `zonedRotationPenaltyFactor` reads zone history | source-verified | `field-history.ts#zonedRotationPenaltyFactor:538`; `agronomy.ts:79,2042` |
| Repeated corn penalised at harvest; soybean/cover legume N credit | source-verified | `yield.ts#continuousCornFactorForHistory:63-69`; `crop-completion-harvest.ts:824-844`; `field-history.ts:66-85` |
| History writes are idempotent per crop-year | source-verified | `field-history.ts#withFieldHistoryOncePerCropYear:92-99`; `crop-completion.ts:1616`, `crop-operations.ts:1500` |

## Complete trace

- **Public tool/action + exact schema.** `plant_field` / planting work-order tools and `harvest_field` carry `fieldId`, `cropId`, `variety` and admission of `rotation` advisory keys; `get_field_status` publishes `rotationPathogenPressure` and `sclerotiniaPressure` (`observability.ts:689-704`). `get_crop_guide`/`get_rotation_status` expose advisory diversity via `rotationDiversityAdvisory` (`field-history.ts:235-247`).
- **Registration and availability predicate.** Planting/harvest work orders are `M/A/E`, bound to machinery/crew; observation reads are `phase: '*'`, no prerequisites.
- **Handler.** Planting work order calls `rotationAcceptance` and `plantingRotationQuality` and stamps `establishmentBonusPct` (`registry-work-order-planting.ts:1514,1537,2112`); `createZonedPlantingWorkOrder` carries field/zones yield factors. Harvest completion calls `withFieldHistoryOncePerCropYear` / `withFieldHistory` and `harvestedYield` with the bounded history (`crop-completion.ts:1616`, `crop-completion-harvest.ts:391,824-829`).
- **Engine mutation.** `withFieldHistory` appends/replaces a `(cropId, yearIndex)` row and keeps `slice(-4)`. `zoneHistories` are keyed `fieldId:zoneId` (`zoneHistoryKey`), merged into `fieldHistory` with latest-year wins (`mergeZonedStoreToFieldHistory`), and seeded into persisted zone store via `withFieldZoneHistories` called from `field-zones.ts#createFieldZones` (`land-water.md:63`).
- **Scheduler/Night caller.** `agronomy.ts` applies `zonedRotationPenaltyFactor` to daily quality for zoned stands (`agronomy.ts:2042`), so rotation changes the realized yield, not just an advisory. Night `advanceStoredCropQuality` is separate from field history.
- **Persisted state and invariants.** `FieldState.fieldHistory`, `zoneHistories`, `cropQuality.standAgeYears`, `serviceCreditPostedYearIndex`. Invariants bound history rows to one per crop-year and four seasons.
- **Observation/alert.** `get_field_status` publishes `rotationPathogenPressure` and advisories; `rotationDiversityAdvisory` reports `empty-history` basis with no fabricated index (`field-history.ts:235-247`). Planting refusals under strict policy name `plant_field` and rotation advice (`field-history.ts:202-209`).
- **Ledger/NAV settlement.** Soybean harvest banks a `nitrogen_credit_lb_ac` into `field.soil` once per field/year (`crop-completion-harvest.ts:837-844`); a cover-mix soil-service credit posts 5,000¢/ac idempotently via `serviceCreditPostedYearIndex` (`field-state.ts:123-130`). Repeated corn reduces `harvestedYield` through `continuousCornFactorForHistory` (`yield.ts:63-69`).
- **Exact symbols.** `field-history.ts#withFieldHistory`, `#rotationAcceptance`, `#rotationDiversityIndex`, `#zonedRotationPenaltyFactor`, `#plantingRotationQuality`, `#withFieldZoneHistories`; `crop-quality.ts#ROTATION_INTERVAL_YEARS`; `yield.ts#continuousCornFactorForHistory`.

## Caveat (helper drift)

`withPlantingHistoryQuality` and `withFieldAndZoneHistoryOncePerCropYear` in `field-history.ts` have no production callers (HQ-05). The live idempotent paths are `withFieldHistoryOncePerCropYear` plus `withFieldAndZoneHistory`; the two orphan helpers are Low-severity documentation/helper drift, not a core-loop blocker for this entity.
