# Stage 1 — Field soil texture orientation

Before it can reason about infiltration and water holding, the agent must see each field's texture and its derived water properties. The read surface is **partial**: texture itself is published by `get_fields`, and soil class/ceiling by `get_soil_report`, but the core observation exposes none of the derived water limits, stress, or irrigation need, and the only starting field is a hardcoded loam with no in-run texture contrast.

## What works

- `get_fields` returns each field's `soil.texture` alongside `soil.waterMm` and `soil.temperatureC`. The field projection is at `src/farmbench/tools/registry/observe.ts:278-327` (texture at `:309`); the tool has a hand-written cursor/limit schema (`:285-292`) so it is reachable through the provider surface. [[lat.md/tool-catalog#Observation and memory]]
- `get_soil_report` publishes `field.soilClass`, a live `soilClassYieldMultiplier`, catalog provenance, and — when no lab test is complete — `createSoilClassCoarseEstimate(field.soil.texture, state.clock)`, a low-confidence texture-derived class estimate (`tools/registry/observe.ts:758,932-988`). Its generated schema exposes `fieldId`/`field_id` (`tools/input-schema-fallbacks.json`, `input-schema-fallbacks.ts:115-247`).
- Texture-derived water limits are real state, not prose: `createSoil` (`src/farmbench/engine/soil.ts:177-203`) copies texture-indexed `CAPACITY` (120–260 mm) and `WILTING` (40–110 mm) tables (`:145-161`) into `SoilState.fieldCapacityMm/wiltingPointMm` and starts water at 70% of field capacity (`:189`). [[lat.md/crops#Soil]]
- `get_observation` publishes trafficable, soil water, soil temperature, GDD and stage for each field (`engine/observe.ts#buildObservation:667-704`), plus forecast and climate reads (`tools/registry/observe.ts:412`, `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`). [[lat.md/tools#Observations]] [[lat.md/weather#Forecasts]]
- A soil probe installed through the information/sensor seam narrows the seeded moisture error used by irrigation advice (`engine/sensor-irrigation.ts:30-61`; [[lat.md/information-programs#Sensors and subscriptions]]).

## What is broken or missing for an AI agent

- **No derived water properties in any observation.** `FieldObservation` (`engine/observe.ts:173-190`) and `buildObservation` (`:667-704`) carry `soilWaterMm`, `soilTemperatureC`, `trafficable`, GDD and crop stage — but no `fieldCapacityMm`, `wiltingPointMm`, `availableWaterMm`, `waterStress`, texture, or irrigation need. A source-wide tool search finds no tool returning those fields. An agent must know the provisional texture tables by heart to interpret a raw `waterMm` reading. [[lat.md/tools#Observations]]
- **Texture and soil class are different axes and both are shown without disambiguation.** The starting field is `createSoil('loam')` but `soilClass: 'B'` (`src/farmbench/engine/scenario.ts:364-374`; `catalog/data/parcels.json:8-16`). `get_soil_report` reports the `B` class and its 0.85 ceiling, plus a *low-confidence* texture-derived class estimate (`:932-945` of `registry/observe.ts`); it never reports field capacity or wilting point. An agent cannot tell which number reflects water physics. [[lat.md/enterprise-economics#Varieties and soil grading]]
- **No in-run texture contrast.** `buildStartingState` creates exactly one field (`scenario.ts:364-390`), and `applyOpeningVariation` changes only water, N pools and machine condition (`state/opening-scenarios.ts:83-115`). Texture varies only if the agent leases/buys land, through a duplicated three-way proxy that can never produce sand or clay (`tools/registry/leases.ts:45-50`, `tools/registry/land-auctions.ts:38-45`). The "read each field's texture" premise has at most three possible values on purchased land.
- **The trafficability reason is dead.** `soilTrafficabilityReason` (`soil.ts:322-326`) and its alias `trafficabilityReason` (`:342`) have no production callers; `get_fields` gives only a boolean `trafficable`. The "explains a blocked field" helper in [[lat.md/crops#Soil]] is not wired.
- **The named texture helpers are dead even though their values are live.** `fieldCapacityMmForTexture`, `wiltingPointMmForTexture` (`soil.ts:251-258`), `drainageRateMmPerHour` (`:288-297`), `infiltrationCapacityMm` and `hydraulicConductivityMmPerHour` (`:261-285`) have no callers outside `soil.ts`; only the raw tables feed `createSoil`. This is documentation/schema drift, not a functional loss for field capacity/wilting point (see [stage 3](stage-3-water-holding-and-stress-onset.md)).

## How to fix

- Add `texture`, `fieldCapacityMm`, `wiltingPointMm`, `availableWaterMm`, `waterStress` and a `trafficabilityReason` to `FieldObservation` (`engine/observe.ts:173-190`) and populate them in `buildObservation` (`:667-704`) from `field.soil` plus `soil.ts#waterStress` and `soil.ts#soilTrafficabilityReason`.
- Have `get_soil_report` (`tools/registry/observe.ts:758,932-945`) label the parcel soil class and the texture-derived properties separately, and drop the "low-confidence" qualifier for texture itself, which is exact state.
- Make at least the canonical opening carry fields of contrasting texture (e.g. a loam and a clay field) or expose a documented texture-setting so a fixed seed exercises the physics; consolidate the duplicated `soilTextureForClass` proxies into one engine helper.
- Route the `soilTrafficabilityReason` helper into the `get_fields` projection and into any work-order trafficability rejection data.

## Evidence

Source-verified: `soil.ts:89-132,145-161,177-203,251-297,322-342,438-456`; `engine/observe.ts:173-190,667-704`; `tools/registry/observe.ts:278-327,758,932-988`; `scenario.ts:364-390`; `state/opening-scenarios.ts:83-115`; `leases.ts:45-50`; `land-auctions.ts:38-45`; `parcels.json:8-16`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
