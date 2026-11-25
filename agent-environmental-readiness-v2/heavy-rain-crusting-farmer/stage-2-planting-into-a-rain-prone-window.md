# Stage 2 — Planting into a rain-prone window

**Design intent.** `lat.md/crops.md#Planting timing and weather losses` expects a soil-temperature gate, seedbed/establishment factors and planting work orders that bind machines and operators; `lat.md/scheduler.md#Work orders` defines the capacity-bounded path.

**Exposed / reachable / functional**

- `plant_field` (`src/farmbench/tools/registry/field-work.ts:91`) creates the work order; it refuses untrafficable ground unless `trafficOverride: true`, which is priced with mud wear/fuel (`lat.md/scheduler.md:11`). Generated schema exposes `fieldId`, `cropId`, `seedUnits`, `populationFactor`, `machine_id`, `operator_id`, `trafficOverride` (`input-schema-fallbacks.json` entry `plant_field`).
- Activation requires a machine and operator (`field-work.ts:93-107` description; `lat.md/tool-domains.md:29`); `createPlantingWorkOrder` computes a cold-seedbed warning and a real `germinationFactor` from the legacy `PLANTING_SLOPES` gate (`src/farmbench/tools/registry-work-order-planting.ts:736-752`, `src/farmbench/engine/timing-curves.ts:33`, `:178`). Settled seed/population factors are written by `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:435-475`).
- Realism zone planting uses the calibrated gate `calibratedPlantingSoilTempGate` (`src/farmbench/engine/crop-zones.ts:325`, `timing-curves.ts:334`) as a warn-only advisory.

**Broken / missing for an AI agent**

- The **calibrated** soil-temperature gate (`timing-curves.ts#calibratedPlantingSoilTempGate`, 10 °C corn/soy, 3 °C spring grain) is only called from `validateZonePlant` (`crop-zones.ts:325`). Whole-field planting uses the legacy `PLANTING_SLOPES` `minSoilTempC` and a warn-only `cold_seedbed` string (`registry-work-order-planting.ts:743-746`); an agent cannot choose the calibrated window through the standard field tool.
- Cold seedbed is advisory: `COLD_SEEDBED_ZERO_YIELD` only triggers at a computed `predictedSeedQuality <= 0` (`registry-work-order-planting.ts:748-759`), so planting into a rain-prone cold window is booked, not gated.

**Fix.** Route whole-field `createPlantingWorkOrder` through `calibratedPlantingCropForCrop` + `calibratedPlantingSoilTempGate` and publish the calibrated optimum/late tiers in the `plant_field` result, while keeping the explicit override path for deliberate early planting.
