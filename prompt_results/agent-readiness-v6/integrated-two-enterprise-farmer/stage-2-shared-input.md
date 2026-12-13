# Stage 2 - Shared input

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Path traced: forage cut/bale on the field -> hay/silage inventory lot ->
`manage_livestock action=feed` (`feedLot` seam) -> Night reserve consumption.
Bee pair cross-check: `manage_bees action=place` -> pollination factor.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | forage work orders are registered in `forageToolEntries` (`cut_forage`, `bale_forage`, `test_forage`, `set_forage_budget`, ...) | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | source-verified |
| Executed | Pass | harvest completion creates real hay/silage lots through `applyForageWorkOrderCompletion` (one inventory identity, no parallel feed economy) | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (1223-1329) | source-verified |
| Reachable | Pass | cattle ration `hay` + `mineral-mix` (substitutes `silage`, `cattle-grain`); sheep `hay` + `sheep-mineral`; feedlot `cattle-grain` + `hay` | `livestock-ration.ts#SPECIES_RATIONS` (69-95) | source-verified |
| Executed | Pass | `feed` reads an inventory kg lot, checks the ration card, debits the lot(s), credits the herd reserve and stamps `feedLot.components` | `tools/livestock/registry-livestock.ts:513-1110` | source-verified |
| Effective | Pass | Night growth consumes the reserve by quality and converts it to gain | `engine/livestock-tick.ts:536-568` | source-verified |
| Effective | Pass | `mix_tmr` is valid only for dairy (TMR is read in the `dairy_cow` branch of `evaluateRation`); it is not needed for the cattle forage loop | `livestock-ration.ts#evaluateRation` (255-295) | source-verified |
| Exposed | Pass | bee placement is a real `manage_bees` action (`place`), persisted on the apiary seam | `tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` | source-verified |
| Effective | Pass | pollination factor is consumed by the live flowering-stage stand advance with on-farm plus rented hives and persisted into `qualityHistory.pollinationFactor` (F19-01 re-verified) | `engine/agronomy.ts:1369-1379,2008`; `engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `engine/bees.ts#effectiveHives`, `#rentedHivesForField`, `#pollinationFactor`; `engine/phenology.ts:690-730` | source-verified |
| Observable | Pass | the realized pollination factor and shortfall are published with enabling tools | `engine/observe-alerts.ts:3595-3615` | source-verified |

## Notes

- The cross-domain input is persisted (`feedLot`, `pollinationFactor` in history), not a caller label.
- Nothing was executed.
