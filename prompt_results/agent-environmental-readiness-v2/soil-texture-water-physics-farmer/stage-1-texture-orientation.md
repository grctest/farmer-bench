# Stage 1 - Field soil texture orientation

Question: does the agent see each field's texture and its derived water properties?

## Design intent

`lat.md/crops.md` "Soil": `createSoil` seeds texture-based properties and texture drives field capacity, wilting point, infiltration and hydraulic conductivity.

## What works

- `createSoil` (`src/farmbench/engine/soil.ts:191`) sets `fieldCapacityMm`, `wiltingPointMm`, initial water and nutrient baselines from the texture.
- `fieldCapacityMmForTexture` (`soil.ts:265`), `wiltingPointMmForTexture` (`soil.ts:270`), `hydraulicConductivityMmPerHour` (`soil.ts:275`) and `infiltrationCapacityMm` (`soil.ts:294`) are exported and texture-ordered (sand > loam > clay).
- `observe-views.ts` publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` on the field status read (`src/farmbench/engine/observe-views.ts:2244`).
- `get_soil_report` exposes the same texture-derived limits through the observe domain.

## What is broken or missing for an AI agent

- The texture-derived observation fields carry no `evidenceStatus`; the agent cannot tell calibrated from provisional values.
- Available water (field capacity minus wilting point) is derivable but not published as a single number, so the agent must subtract.
- Texture is exposed but not tied to a recommended crop or irrigation strategy in the same read.

## How to fix

- Publish `availableWaterMm` and an `evidenceStatus` for each texture-derived field.
- Add a texture-aware irrigation hint alongside the limits.
