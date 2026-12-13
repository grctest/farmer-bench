# Stage 3 - Ration and nutrition (good and bad)

**Status: Partially functional (source-verified).** The four-part TMR and its yield/health penalties are live, as are heat intake, water and calf colostrum. The catalog's 22 kg feed and 80 L water are consumed, and 6.5 FCR is the growth fallback.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| TMR requires hay, silage, cattle-grain, mineral-mix (or a persisted mixed TMR) | `feed` | `livestock-ration.ts#SPECIES_RATIONS.dairy_cow`, `#TMR_COMPONENTS`, `#evaluateRation` | `feedLot.components`, lot `components` | feed result `RATION_INCOMPLETE` | output multiplier | source-verified |
| Missing component cuts milk and health | Night | `livestock-husbandry.ts#herdDiscipline`: dairy `yieldMultiplier *= rationOutput`, `healthPenalty += (1-outputMultiplier)*DAIRY_TMR_HEALTH_PENALTY_MAX`; `registry-livestock.ts#feedLivestock` | feedLot | notice | yield/health | source-verified |
| 22 kg/day intake, 80 L water | tick | `animals.json`; `livestock-tick-helpers.ts#herdSufficiency` (min feed/water); `updateLivestock` usable-water share | reserves | reserve alerts | production/condition | source-verified |
| Heat depresses intake | tick | `heatIntakeFactor`, `heatFactorForHerd` (temp, humidity, airflow, density, water) | derived | heat notice | gain/yield | source-verified |
| 6.5 FCR consumed in growth | Night | `livestock-growth.ts#SPECIES_GROWTH_CURVES.dairy_cow.feedConversionRatio=6.5` fallback in `calibratedFeedConversionRatio` path | weight | status | value | source-verified |
| Calf colostrum window | `give_colostrum` | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS=2`, `#colostrumMortalityInputs` in `herdSufficiency` | `herd.colostrum` | alert | newborn mortality | source-verified |
| Ration switch acidosis | `feed` | `#rationSwitchPenalty` in `herdDiscipline` | last change stamp | notice | 0.6 health/day | source-verified |
| Overconditioning depresses intake | tick | `conditionDrift`/`stressLoad` from `livestock-reserves.ts`; `heatFactorForHerd` | `conditionScore` | status | production | source-verified |

## Trace

The feed handler resolves the lot and component list; dairy completeness treats a bare `tmr-ration` label as a 0.75 substitute until the persisted mix composition is recorded, and a full TMR or all four components as complete. Night discipline re-scores the persisted list and applies both the milk and the health leg from the same completeness authority. Water sufficiency is the minimum of feed and usable water; heat, humidity, airflow, density and a dry trough all multiply intake.

## Findings

No new live-path finding in this stage. The mycotoxin hazard-table defect found in the swine audit (SW-M3) is species-generic (`livestock-depth.ts#feedHazard`), so the same DON-refusal gap applies to dairy feed; it is recorded once there to avoid duplicating one root cause across audits.
