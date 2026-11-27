# Stage 2 — Planting for thermal time

**Verdict: Exposed, reachable and functional for settlement, but there is no forward sowing-date lever and the only light-sensitive crop cannot mature in-year.** Plant work orders create stands with catalog GDD targets and a correct sowing day; the agent cannot project a sowing date's light/thermal consequence through a public tool.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` says planting windows bound coverage and timing curves price calendar risk; `lat.md/crops.md#Crop development` expects GDD to accrue from the sowing date; `lat.md/season-workflows.md` fixes a 365-day horizon.

## Traced caller chain

`plant_field` work order → `tools/registry-work-order-planting.ts#...` → `engine/crop-completion.ts#applyPlantCompletion` → `engine/phenology.ts#createCropStand:352-404` (sets `plantingDay`, `gddTarget`, `predictedFloweringDay`, `vernalizationHours`) → `agronomy.ts#createAgronomySystem:880-890` → `quarterlyCropGdd` → `advanceFieldCrop` → `advanceCropStandTick`.

## What works (source-verified)

- `createCropStand` validates the planting day/year, stores `plantingDay`, `gddTarget`, `baseTempC/upperTempC` and derives `predictedFloweringDay` (`phenology.ts:352-404`, `:23-50`).
- `daysSincePlanting` (`agronomy.ts:227-235`) anchors accumulated days to the stand's sowing date; `quarters` GDD is scaled by `croppedAcreFraction` (`agronomy.ts:880-890`).
- Planting-time frost/soil gates are enforced in the work-order tool (`registry-work-order-planting.ts:1160-1220`; see the frost-chain audit).

## What is broken / missing for an AI agent

- No tool projects a *proposed* sowing day into flowering date, chill satisfaction or season-ending thermal time. `get_planting_thermal_advice` is advertised in `input-schema-fallbacks.json#tools` with `cropId/plantingDay` but has no handler anywhere under `src/farmbench/tools/**` (source scan). `get_crop_guide` returns `ZONE_GDD_TARGETS[crop]` (`observability.ts:1487`), a duplicate table, with no base temperature or vernalization/photoperiod requirement.
- `[runtime-probed]` Seed `"1"`: a winter-wheat stand planted on run day 250 accumulates only **249 GDD** by day 365 at base 0/upper 25 °C; `stageForGdd(249, 1650)` = `vegetative` (flowering opens at 0.5 × 1650 = 825, maturity at 0.95 × 1650 ≈ 1568). Planting at day 230 yields 471 GDD, still `vegetative`. The catalog crop cannot reach a saleable mature stage inside the scored year, so the light/thermal strategy has no payoff object.
- The flowering-date projection published at planting uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`) rather than the realized temperature path, so it is not a trustworthy date-steering signal (source-verified divergence from `gddForDay`).

## How to fix

Register a `get_planting_thermal_advice` read tool that takes `cropId/plantingDay` and publishes projected flowering day, remaining seasonal GDD from `gddForDay` over the seeded weather path, chill and photoperiod gates, with `enablingTool: 'plant_field'`. Source GDD target/base/upper from the crop catalog rather than `ZONE_GDD_TARGETS`. Make a light-sensitive vernalizing crop financeable inside the horizon (lower target, spring-planted sensitive variety, or bounded cross-year carry-over) and assert a seeded planting reaches `mature` and sells by day 365.
