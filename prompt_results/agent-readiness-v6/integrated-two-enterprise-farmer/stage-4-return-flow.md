# Stage 4 - Return flow

Verdict: **Fully functional**.

Goal: manure haul/compost/application returns nutrients to soil, or honey harvest/grading becomes a saleable lot, with real mutation, inventory identity and no duplicate credit.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Manure nutrients | `calculateManureNutrients` (`src/farmbench/engine/manure-application.ts:calculateManureNutrients`) from calibrated profile bands and canonical units | source-verified |
| Storage | `advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts`) fills from herd-pool delta, draws applications, reconciles variance; called on Night | source-verified |
| Compost | `applyFinishedCompost` (`manure-storage.ts`) through `applySoilAmendment` (`soil-amendments.ts`) | source-verified |
| Tools | `manureStorageToolEntries` (`src/farmbench/tools/registry/manure-storage.ts`), `manureToolEntries` (`manure.ts:19 apply_manure`) | source-verified |
| Setback/winter gates | `manureSetbackCheck`, `manureWinterSpreadAssessment` with only state-issued variance (`manureVarianceActive`) | source-verified |
| Honey harvest | `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`), evening-only, excludes pollinating colonies, one harvest/day, `honeyTradeBlocked` shared | source-verified |
| Honey grade/sale | `honeyGrade` (`src/farmbench/engine/apiary-quality.ts`), `sellLivestockProduct` (`registry-livestock-sales.ts:461`) | source-verified |
| Mass conservation | manure invariant `assertManureStorageMassConservation` reconciles filled minus applied/hauled/windrow within 1 kg | source-verified |

## Gate results

All applicable gates pass: one nutrient ledger, one honey lot identity, withdrawal/quality gates at every outlet.

No findings at this stage.
