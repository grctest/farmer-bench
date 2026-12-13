# Stage 1 - Field soil texture orientation

Goal: the agent sees each field's texture and the water properties that follow from it.

Status: **works, with an evidence-label gap.**

## What works

- Six textures are a closed set: sand, sandy_loam, loam, silt_loam, clay_loam, clay
  (`src/farmbench/engine/soil.ts:27`-`34`).
- `createSoil` derives field capacity and wilting point from texture
  (`soil.ts:191`-`217`, `:265`, `:270`), and the values are published to the agent:
  `fieldCapacityMm`/`wiltingPointMm` in the field observation
  (`src/farmbench/engine/observe-views.ts:3045`-`3046`) and as metres of depth in
  `get_soil_report` (`src/farmbench/tools/registry/observability.ts:2692`-`2693`).
- `get_field_status` publishes `soil.texture`, organic matter, N/P/K and pH per field
  (`observability.ts:593`-`600`), so a text-only agent can orient itself.
- `get_soil_report` adds a coarse texture estimate when no completed test exists
  (`observability.ts:1072`), so the readout is not empty before a lab result.

## What is broken or missing

- Texture-derived observation fields carry no evidence flag. The values are plain numbers in
  `observe-views.ts:3045`-`3049`; an agent cannot tell a calibrated measurement from a
  provisional texture lookup. See TEX-05.
- Six texture names map to only three distinct field-capacity/wilting-point pairs
  (`soil.ts:159`-`175`): sand and sandy_loam are identical, loam and silt_loam identical,
  clay_loam and clay identical. The names suggest more resolution than the water model has.
  See TEX-04.

## Fix

Carry an `evidenceStatus` (or the existing provisional label convention) beside the
texture-derived capacity/conductivity values in `buildObservationTail` and `get_soil_report`.
If the coarse pair table is intentional, state it in `lat.md/crops.md#Soil`; otherwise give
each texture its own calibrated band.

Positive regression: an agent can discount a provisional texture band.

Negative regression: the numeric values and all hashes are unchanged.
