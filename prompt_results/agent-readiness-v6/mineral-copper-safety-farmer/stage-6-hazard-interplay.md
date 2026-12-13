# Stage 6 - Hazard and condition interplay

Do `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path reach condition, mortality and observations without bypassing mineral safeguards?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Surface | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Feed hazard | `manage_livestock action=feed` | `assessFeedHazard` (mycotoxin, moisture, abrupt switch, species cross-use) | `herd.feedLot` | herd detail | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` | source-verified |
| Night active lot | `advanceHerdForTick` | `feedHazardTrigger`, `feedHazardHealthFactor`; wet holding, damp, spoilage; copper mismatch from `assessCopperPoisoning` on a sheep mineral-mix lot | condition, health, mortality debt | `feedHazardLotNotice` | `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Condition/mortality | - | `conditionDrift`, `dailyMortality` | `conditionScore`, head | BCS trend, mortality notices | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality` | source-verified |
| Mineral safeguard | - | the copper mismatch downgrade feeds the same hazard factor - no second copper rule; the mineral dosing path remains the withdrawal authority | - | - | `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` | source-verified |

## Assessment

The hazard helpers are live in the Night tick (prompt note confirmed), the copper mismatch reuses the same assessment rather than a parallel rule, and a hazardous lot raises a named notice while reducing feed quality and raising mortality. The mineral withdrawal authority is not bypassed: a copper-poisoned animal is blocked through the treatment/individual stamps, not through the hazard factor. No finding at this stage.
