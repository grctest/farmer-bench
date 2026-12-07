# Gate 2 — Immediate and stateful

Verdict: **Pass** for pen/ration/grade inputs; disease mutation unverified.

| Trace field | Value |
|---|---|
| Handler | `species-husbandry.ts#performSpeciesChore` (:275); `livestock-reserves.ts#conditionDrift` (:138). |
| Engine mutation | litter `+20` capped 100 (:339-342); brooder temp stamp (:334); `conditionDrift` returns new `conditionScore` + `healthDelta` (:182-188). |
| Persisted state | `speciesDetail.litterConditionPct`, `brooderTempC`, `HerdState.conditionScore`, `healthPct`. |
| Grade input | `meatChickenGrade` reads `avgWeightKg`, `healthPct`, `welfareScore`, `diseaseActive`, `quarantined`, `feedConversionRatio` (livestock-processing.ts:891-899). |
| Observation | shell/light/molt/hatch alerts (`poultryAlerts`:723). |
| Exact symbols | `conditionDrift` (:138), `meatChickenGrade` (:891). |
| Evidence class | **source-verified**. |

`advanceHerdDisease` pen-to-pen mutation is documented but not re-read → **not verified**.
