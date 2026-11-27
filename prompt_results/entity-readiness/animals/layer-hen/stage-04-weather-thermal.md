# Stage 4 — Weather and thermal conditions (layer)

Intent: daily heat/humidity reach a thermal factor consumed by the tick; photoperiod/molt are real state and observable.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Thermal factor | runtime-probed + source-verified | `heatIntakeFactor` bands (32→0.95, 38→0.7, humidity uplift 0.05/0.15/0.25) at `livestock-ration.ts:786-845`; live caller `livestock-tick.ts:236-237`. |
| Shelter relief | source-verified | `mitigateThermalLoad:861+` consumed by husbandry (`warmth`/cold-wet), so standing shelter measurably changes load. |
| Photoperiod/molt production | source-verified | `poultry.ts#layerProductionFactor:446` live via `livestock-tick-helpers.ts:353` and `species-husbandry.ts:242`. |
| Observation of heat window | source-verified | `buildObservation:2280` + `observe-alerts.ts` heat alerts; no dispatcher probe run. |

## Works
Heat and season are numeric state inputs, not cosmetic text; `layerProductionFactor` is consumed at the tick.

## Broken / missing
No agent-facing forecast of the *molt window* was found in the observation code paths read; only general heat/weather alerts. Record as a partial gap if the agent must time a forced molt.

## Fix
Add `photoperiodDaysToMolt` and `heatWindowDays` fields to the flock observation block.

**Regression:** positive temperate day → intake factor 1, production factor stable; negative 38 °C → factor 0.7, lower egg output and higher mortality.
