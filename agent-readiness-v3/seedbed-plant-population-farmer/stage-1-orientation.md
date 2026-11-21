# Stage 1 — Orientation (field status, soil, trafficability, history)

## Intended behavior

The agent must first read the ground it will plant. `lat.md/crops#Soil` says texture drives field capacity, wilting point, infiltration and hydraulic conductivity, and that `isTrafficable` gates fieldwork while `soilTrafficabilityReason` explains a blocked field. `lat.md/crop-operations#Harvest losses and field history` records rotation/field history as a priced input, and `lat.md/tools#Observations` says `buildObservation` projects fields, alerts, deadlines, and notices into one agent-visible view. The design intent is that a stand-establishment specialist can see texture, trafficability, temperature, and prior stands before choosing a seedbed plan.

## What works now (probe-confirmed)

- `get_field_status` is exposed, reachable, and returns real per-field data. On seed 1, F-001 (40 ac) returned `trafficable: true`, `soilWaterMm: 140`, `soilTempC: 10`, `gddAccrued: 0`, `crop: null`, `fieldHistory: []`, and `plowRequiredNext: false` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, rows at `:159-192`). Field history is the last four `{cropId, yearIndex, yieldPerAcre}` entries — prior-stand history is visible once a season has run.
- Texture is reachable through a second exposed tool: `get_soil_status` returned `soilClass: "B"`, `soilClassYieldMultiplier: 0.85`, and `coarseEstimate.texture: "loam"` for F-001 (`src/farmbench/tools/registry/observability.ts`).
- `buildObservation` publishes `trafficable`, `soilWaterMm`, and `soilTemperatureC` per field (`src/farmbench/engine/observe.ts#buildObservation`, `:652-654`), so the morning/afternoon/evening prompt already carries the trafficability bit.
- Planting honours the bit: `plant_field` refuses non-trafficable ground with `FIELD_NOT_TRAFFICABLE` before any order is created (`src/farmbench/tools/registry-work-order-planting.ts:192-194`).

## What is broken or missing now

1. **Trafficability is a bare boolean, not a reason (NEW, Medium).** `soilTrafficabilityReason` returns `'saturated'`, `'frozen'`, or `'trafficable'` from water/temperature thresholds (`src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `:321-325`), but no tool surfaces that reason. An agent told only `trafficable: false` cannot tell whether to wait for drainage or for a thaw, and `fieldCapacityMmForTexture` (`:250`) is likewise invisible. Fix: add `trafficabilityReason` and `fieldCapacityMm` to the `get_field_status` row and to `buildObservation`'s field view.
2. **Texture is split across tools (NEW, Medium).** Texture appears in `get_soil_status`, not in `get_field_status`; an agent that only reads field status has no texture. Fix: include `soilTexture` and `soilClass` in the field-status row so the establishment decision is made in one read.
3. **Stand outcome is not observable (NEW, High).** After planting, `get_field_status` shows only `{id, stage}` for the crop; no tool reads back `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, or the seedbed/downforce arguments just supplied. The persona cannot confirm that a good stand was bought. Fix: extend the field-status crop view with these establishment fields (see stage 4/6 and SB-04).

## Exact fixes

- `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`:159-192`): add `trafficabilityReason: soilTrafficabilityReason(field.soil)`, `fieldCapacityMm: field.soil.fieldCapacityMm`, `soilTexture: field.soil.texture`, and `establishment: {populationFactor, seedQuality, yieldPotentialPerAcre}` under `crop`.
- `src/farmbench/engine/observe.ts#buildObservation` (`:648-679`): mirror the same establishment fields and the trafficability reason into the field view.
- Reuse the existing helpers (`soil.ts#soilTrafficabilityReason`, `soil.ts#fieldCapacityMmForTexture`) rather than inventing new thresholds.
