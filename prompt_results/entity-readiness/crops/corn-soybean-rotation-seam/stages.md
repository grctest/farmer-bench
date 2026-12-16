# corn-soybean rotation seam - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - History write
All gates pass.

| Claim | Source Symbol | Class |
|---|---|---|
| One record per crop year, four-season bound | `src/farmbench/engine/field-history.ts#withFieldHistory` | source-verified |
| Once-per-crop-year guard | `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` | source-verified |
| Sequence survives the year boundary | `src/farmbench/engine/field-history.ts#cropHistorySequence` | source-verified |
| Years-since query | `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` | source-verified |

## Stage 2 - Continuous-corn penalty
All gates pass. `src/farmbench/engine/yield.ts#consecutiveCornSeasons` counts a
corn/corn_early streak from history and `#continuousCornYieldFactor` returns the
5/10/15% ladder; `#harvestedYield` applies it when history and crop id are supplied.
A soybean season breaks the streak (source-verified in the loop).

## Stage 3 - Rotation acceptance
Gates: E pass, R pass, X pass, F partial, O pass, S pass, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Acceptance never refuses, returns a penalty factor | `src/farmbench/engine/field-history.ts#rotationAcceptance` | source-verified |
| Establishment quality helper | `src/farmbench/engine/field-history.ts#plantingRotationQuality`, `#withPlantingHistoryQuality` | source-verified |
| Production callers of the helper | none outside `field-history.ts` | source-verified |

Finding RS-01 (Medium): `withPlantingHistoryQuality`/`plantingRotationQuality` have
no production caller, so the soybean year gets no real establishment bonus from
the rotation; only the harvest-side penalty factors run.

## Stage 4 - Nutrient hand-off
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Corn removal debits the pool at harvest | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Soybean fixation reduces demand | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` | source-verified |
| Flat 40 lb/ac legume credit banked | `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC`; `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |

Finding RS-02 (Medium): the 40 lb/ac credit is a flat catalog constant, not derived
from the settled N balance of the soybean stand, so a failed or low-yielding
soybean year banks the same credit as a strong one.

## Stage 5 - Repeatability
Gates E/R/X/F/O/S pass; P not verified. Two corn-soybean cycles were not executed;
the source loop is history-bounded and fails closed on missing history.
