# Verification

## Fixed evidence setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no
  check chain, no model provider).

## Verified (source-verified)

- `rotationAcceptance` refuses planting only under `policy: 'strict'`
  (field-history.ts:190-198; registry-work-order-planting.ts:1419-1441).
- `rotationDiversityIndex` only called by `rotationDiversityAdvisory`, which has
  no caller.
- `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` are live in
  `agronomy.ts:2031-2039`; the dated lead's line 1507 is stale.
- `harvestedYield` receives continuous-corn context at
  `crop-completion-harvest.ts:603-608`; history is written at line 1526.
- `record_crop_plan` handler omits `amend`; `record_farm_plan` forwards it.

## Not verified

- Runtime planting/harvest success, seeded profit, NAV, second-season
  repeatability, year-boundary history persistence.

## Search queries used

- `rotationAcceptance|rotationDiversityIndex|plantingRotationQuality|withPlantingHistoryQuality|yearsSinceHistoryCrop|withFieldHistory`
- `zonedRotationPenaltyFactor|rotationPenaltyForZone|rotationPenaltyForFieldZone|historyForFieldZone|mergeFieldZoneHistoriesToField`
- `continuousCornYieldFactor|continuousCornFactorForHistory|soilMemoryYieldFactor`
- `refinedRotationQualityFactor|rotationPathogenPressure|rotationWeedPressure|ROTATION_INTERVAL_YEARS`
- `recordCropPlan|cropPlanBudget|latestCropPlan|recordFarmPlan|farmPlanVariance`
- `harvestedYield`, `withHarvestHistoryOncePerCropYear`

## Evidence summary

- source-verified: all findings.
- committed-artifact: 0 used.
- runtime-probed: 0.
- historical: dated prompt leads only.

## Enhancement pass

Re-verified against current source (all **source-verified**; runtime not re-probed):

- **R-01:** strict-only refusal `field-history.ts:190-198`; default `advisory`
  `registry-work-orders.ts:127-143`; strict gate `registry-work-order-planting.ts:1415-1441`.
  Confirmed at Medium; the prompt's "(High) R-01 never refuses" lead is stale.
- **R-06:** handler `field-work.ts:1785-1801` omits `amend`; engine precondition
  `crop-plan.ts:332-334`; revision/supersedes `:352-357`. Confirmed.
- **R-07:** `rotationDiversityIndex` called only at `field-history.ts:227` by
  `rotationDiversityAdvisory`; no caller of the advisory. Confirmed.
- **R-08:** `withPlantingHistoryQuality` (`field-history.ts:669`) and
  `rotationPenaltyForZone` (`crop-zones.ts:1239`) have definitions only; live call
  `zonedRotationPenaltyFactor` at `agronomy.ts:2035`. Confirmed.
- **R-09:** live call is `agronomy.ts:2035`; `1507` is stale (also in the prompt's current
  implementation notes). Confirmed.
- **R-02:** `crop-completion-harvest.ts:603-608` passes `{ fieldHistory, cropId }` to
  `harvestedYield`; harvest field/history changes applied at `:1526`. Not reproducible.

Could not re-verify: runtime planting/harvest behaviour, seeded profit, second-season
repeatability (no dispatcher probe authorized).

Evidence-class summary for this pass: source-verified for every re-checked claim;
committed-artifact 0; runtime-probed 0; historical = dated prompt leads.
