# Stage 1 — Field location and zones

The agent must first see where each field sits and whether sub-field zones exist. IDs are stable and zone reads are wired, but **no public surface returns a field's position**: `fieldLocationFromId` is a hash of the id used only for hail/drift math, and `get_field_status` returns no coordinates. The agent can name fields but cannot map them.

## What works

- `get_field_status` / `get_fields` are registered read tools (`src/farmbench/tools/registry/observability.ts#getFieldStatus` at `:91-211`, fallback keys `fieldId`/`field_ids`/`include_zones` in `src/farmbench/tools/input-schema-fallbacks.json`). Each row returns `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, full soil profile, `soilClass`, `drainage`, GDD, crop stage, `zoneCount`, and headland acres (`:158-207`). [[lat.md/tool-catalog#Observation and memory]]
- Zone rows are genuinely wired when present: `include_zones` adds `zoneId`, `acres`, `cropId`, `yieldPotentialPct` from `describeManagementZoneSeam` (`observability.ts:129-152`), and `get_management_zones` / `get_zone_detail` / `get_zone_alerts` appear in the tool fallback table. Zone fields are advanced by `advanceAllZones` in the agronomy tick (`agronomy.ts:1176-1202`). [[lat.md/spatial-realism#Field zones]]
- Field identity is deterministic and stable: ids come from the typed id scheme (`core/ids.ts#ID_PREFIXES`, `createId`) and `fieldLocationFromId` (`weather.ts:720-732`) is a pure FNV-style hash, so a given id always has the same `xM,yM`. [[lat.md/core-primitives#Identifiers]]
- The observation envelope `get_observation` publishes fields, work orders, notices, alerts and deadlines via `buildObservation` (`observe.ts:667`, [[lat.md/tools#Observations]]); `get_climate` is a live read-only tool (`tools/registry/advanced-systems.ts#advancedSystemsToolEntries`).

## What is broken or missing for an AI agent

- **No position is exposed (F-04).** `FieldObservation` (`observe.ts:173-190`) and the `get_field_status` row builder (`observability.ts:158-207`) contain no `locationM`, `xM`, or `yM`. `fieldLocationFromId` is consumed only by `hailSwathIntensity` (`weather.ts:755`) and drift/neighbour geometry (`crop-operations.ts:64,579`; `crop-interventions.ts:26,235`). A text-only agent cannot "map where each field sits", so it cannot form a diversified footprint at all.
- **Positions are not real geography (F-02).** `fieldLocationFromId` hashes field-id characters into `xM = (hash % 10000) - 5000`, `yM = (Math.floor(hash/10000) % 10000) - 5000` (`weather.ts:724-731`). Two adjacent starting field ids are not necessarily near each other, and the agent cannot set or move a position. There is no field-placement tool, so "neighbouring fields" is not an agent-controllable concept.
- **Zones exist only in realism (F-06).** `standard` (the default ruleset) disables zones and grids (`run-config.ts#STANDARD_SPATIAL`, [[lat.md/architecture#Rulesets and comparability]]); `zoneCount` is 0 in the audited default year and `include_zones` is a no-op. The persona's "cells" therefore have no sub-field land to sit on unless the run opts into `--ruleset realism_v1`.
- **No spatial/rain alert.** The alert assembly in `buildObservation` (`observe.ts:936-969`) has ~30 domain sources (`workWindowAlerts` at `:961` covers smoke/lightning/trafficability) but nothing for field rain, correlation, or exposure.
- No `enablingTool` in the dispatcher or work-order rejections points at a spatial action: the only `enablingTool` values in `src/farmbench/tools` are for livestock, labour, water/drainage and clock (`dispatcher.ts:1077,1118,1204,1255`; `water-operations.ts:334,374`).

## How to fix

1. Add `locationM`/`xM`/`yM` and `correlationGroup` to `FieldObservation` (`observe.ts:173-190`) and the `get_field_status` row (`observability.ts:158-207`), sourced from an explicit field-location state seam rather than an id hash.
2. Add a `set_field_layout` / `get_field_layout` tool pair so an agent can place fields on the farm plane and see which ones are within one correlation length; return the layout in `get_observation`.
3. Make `fieldLocationFromId` a fallback for legacy ids only, and pass the real `locationM` into `fieldWeather`, hail swath and drift so positions are consistent everywhere.
4. Expose a spatial-rain alert source in `buildObservation` (`observe.ts:936-969`) carrying per-field rain and a correlated-exposure flag with `enablingTool: 'set_field_layout'`.

## Evidence

Source-verified: `observability.ts:91-211,158-207`; `weather.ts:320-341,720-732,755`; `crop-operations.ts:64,579`; `crop-interventions.ts:26,235`; `observe.ts:173-190,667,936-969`; `agronomy.ts:1176-1202`; `input-schema-fallbacks.json` tool keys. Runtime dispatcher probe unavailable (environment EIO), see folder README. Refs: [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/spatial-realism#Field zones]], [[lat.md/architecture#Rulesets and comparability]].
