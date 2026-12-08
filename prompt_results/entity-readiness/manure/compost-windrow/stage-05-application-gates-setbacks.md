# Stage 5 - Application gates and setbacks

## Verdict: partially functional

Finished compost does pass through `manureSetbackCheck` and
`manureWinterSpreadAssessment` and does change field nutrient state, but it is
gated more weakly than `apply_manure`.

## Evidence matrix

| Gate | Compost path | `apply_manure` path | Gap | Source | Evidence |
| --- | --- | --- | --- | --- | --- |
| Setback distances | `manureSetbackCheck` with field distances; missing distances are treated as "no breach" | missing distances are penalised (`setback_unknown` -> efficacy *0.5 + violation) | compost does not penalise unknown distances | `manure-storage.ts:998-1034` vs `registry/manure.ts:570-591` | source-verified |
| Winter applicability | `manureStorageAnimalUnits(state)` | `manureManagementStatus(...).animalUnitCapacity` | different AU authority | `manure-storage.ts:1044` vs `registry/manure.ts:324-330` | source-verified |
| Water class | field `waterClass` only | field `waterClass` + caller validation/ignore echo | acceptable | `manure-storage.ts:1008-1027` | source-verified |
| Variance | `manureVarianceActive` (state-issued) | same | none | `manure-storage.ts:1036,1047,1052` | source-verified |
| Nutrient state | `applyNutrients` on scaled soil | same | none | `manure-storage.ts:1078-1088` | source-verified |

## Trace

- Setbacks: base 30/30/90 m and calibrated 200/50/800 ft apply through the shared `manureSetbackCheck`.
- Winter: `applyFinishedCompost` derives snow cover and frozen ground from live weather (`dailyWeather`) and the field's soil temperature, which is stronger than the registry's weather-only source; but it uses storage AU rather than the capacity authority (`animalUnitCapacity`) `apply_manure` uses, so a herd-only MMP farm can be misclassified.
- The breach is committable with efficacy *0.5 and a recorded violation, matching the documented free-will-with-fines model.
- Recorded as CW-03.
