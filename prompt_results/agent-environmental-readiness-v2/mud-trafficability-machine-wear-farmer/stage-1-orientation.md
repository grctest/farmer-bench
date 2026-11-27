# Stage 1 — Orientation

Question: does the agent see soil moisture, frozen state and trafficability?

## Design intent

`lat.md/tool-catalog.md#Observation and memory` lists `get_field_status` (1.5) and `get_soil_report` (20); `lat.md/crops.md#Soil` makes trafficability the fieldwork gate.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` field rows include `trafficable` (`:705`), `trafficabilityReason` (`:748`) and `solarMjToday` (`:781`); `src/farmbench/engine/observe-views.ts:1616` stamps `trafficable: field.trafficable`, and `:2272` adds `trafficabilityReason: soilTrafficabilityReason(field.soil)` plus the drainage coefficient and enabling tool (`install_tile` / `repair_tile`, `:2265-2274`).
- `src/farmbench/engine/observe.ts#buildObservation` machinery rows publish `mudWorkHours` (`:1947`); `observe-alerts.ts:1120-1126` emits an alert once `mudWorkHours >= 2` with `get_field_status` as the enabling tool.
- `get_field_status` is phase `*` and reachable from the standard observe tool group (`lat.md/tool-catalog.md#Observation and memory`), with fallback keys including `fieldId`, `include_zones` and `limit` (`input-schema-fallbacks.json:tools.get_field_status`).

## What is broken / missing for an AI agent

- `field.trafficable` is a boolean derived once per agronomy tick (`agronomy.ts:1050-1058`); the published `trafficabilityReason` is recomputed from soil (`observe-views.ts:2272`), so the two can disagree if soil changed after the last agronomy pass (e.g., a direct `irrigate_field` tool call). The agent sees both without knowing which one gates the scheduler (the boolean does).
- `soil.waterMm`, `fieldCapacityMm` and `temperatureC` are not published in the compact field status, so the agent cannot reproduce the wet/frozen threshold itself.

## How to fix

- Publish `trafficabilityBasis: 'persisted-flag' | 'soil'` and the three threshold inputs (`waterFraction`, `wfps`, `temperatureC`) in field status.
- Recompute `field.trafficable` at observe time from soil for consistency with the reason field.
