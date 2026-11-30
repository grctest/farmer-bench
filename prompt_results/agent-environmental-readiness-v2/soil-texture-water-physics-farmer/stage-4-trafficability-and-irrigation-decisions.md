# Stage 4 — Trafficability and irrigation decisions

Texture must change work windows and irrigation need.

## What works
`soilTrafficabilityReason` and `isTrafficable` gate work on frozen or saturated states (`soil.ts:462-472,631`), and `lat.md/weather.md#Work windows` documents the `WORK_WINDOW_CLOSED` result. Texture affects ponding via `pondDepthMmForField(... infiltrationCapacityMm(...))` (`agronomy-field-weather.ts:318-331`), and registered tools `irrigate_field`, `schedule_irrigation` and `get_field_status` expose irrigation decisions (`lat.md/land-water#Water rights`).

## What is broken or missing for an agent
Because F1 removes texture-limited infiltration from the live soil update, the texture signal reaching trafficability and irrigation is only partial. There is no single read that states texture-specific irrigation need from stored water.

## Fix
After F1, publish a bounded `textureIrrigationNeed` derived from available water and ET deficit; keep the advisory label explicit.

## Evidence
[S] source-verified; design basis `lat.md/land-water#Irrigation timing`.

## Renewal (current source)

Stage is functional: `isTrafficable`/`soilTrafficabilityReason` (`soil.ts:631`) gate work and texture affects ponding via `pondDepthMmForField(... infiltrationCapacityMm(...))` (`agronomy-field-weather.ts:318-331`). With `hours: 6` now passed, texture-limited water reaches these decisions; no current-source finding remains.
