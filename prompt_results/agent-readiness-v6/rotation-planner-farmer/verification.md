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
