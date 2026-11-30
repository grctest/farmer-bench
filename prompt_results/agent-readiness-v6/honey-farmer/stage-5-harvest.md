# Harvest — honey farmer

**Verdict: Fully functional for technical harvest — advisory distinction now explicit (HNY-02 resolved).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `harvestApiaryHoney:62`, `manageBeesExtraction`, `manageBeesGrade`, `manageBeesStanding`, `manageBeesStorage` | distinct registries | source-verified |
| Lot mint | Evening harvest (`registry-apiary-harvest.ts:68-72`) mints integer-lb `honey_extracted` | live | source-verified |
| Advisory extraction | `mintsLot: false` + `enablingTool` (`registry-livestock-bees-actions.ts:1333,1386`) | HNY-02 resolved | source-verified |
| Grade/standing | state-derived, overrides echoed in `ignoredArgs` | HNY-03 partial | source-verified |
| Withdrawal | `apiarySaleBlocked`, `honeyLotHoldUntilTick` (`food-safety.ts`) | retryable hold | source-verified |

## Trace

Evening harvest mints the saleable lot after capacity/contract/withdrawal/labor/grade/storage checks; advisory extraction now explicitly advertises that it mints no lot (HNY-02 resolved). Only the grade/standing alias remains (HNY-03).

## How to fix

Add dedicated grade/standing status aliases with `gradeSource: 'state'`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Now fully functional — HNY-02 closed by the current symbols listed below. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.
