# Stage 1 — Orientation

**Can the agent see trafficability, why the field is blocked, and texture-driven drainage before it commits a pass?**

## Intended behavior

`lat.md/crops.md#Crops and soil#Soil` says one soil model tracks water, temperature, nutrients, pH and compaction per field, that texture drives field capacity, wilting point, infiltration and hydraulic conductivity, and that `isTrafficable` gates fieldwork while `soilTrafficabilityReason` explains a blocked field. `lat.md/tool-catalog.md#Tool catalog#Observation and memory` and `lat.md/tools.md#Agent tools#Observations` say observation tools ground the agent in farm truth before acting. `lat.md/land-water.md#Land, leases, and water#Drainage` says drainage state (tile, condition, blowout, outlet) changes trafficability and waterlogging, so a structure guardian must be able to read it.

## What works now

- `get_field_status` is callable and returns a per-field row with `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, crop, field history, zone count and sensor note (`src/farmbench/tools/registry/observability.ts#getFieldStatus:91`, row at `:158-192`). Seed-1 probe on `F-001` returned `trafficable: true, soilWaterMm: 140, soilTempC: 10`.
- `get_fields` returns the full public field record including `soil.texture`, `soil.waterMm`, `soil.temperatureC` and the whole `drainage` seam (`src/farmbench/tools/registry/observe.ts:278-327`). An agent that knows to call this tool can see loam texture and installed tile state.
- `buildObservation` publishes `trafficable`, `soilWaterMm`, `soilTemperatureC` and optional `compaction` on each field view (`src/farmbench/engine/observe.ts#buildObservation:643`, field row `:648-682`), so the default prompt carries the boolean gate.
- The texture helpers named in the prompt exist and are real: `fieldCapacityMmForTexture` (`src/farmbench/engine/soil.ts:250`), `wiltingPointMmForTexture` (`:255`), `hydraulicConductivityMmPerHour` (`:260`), `infiltrationCapacityMm` (`:279`), and `createSoil` seeds `waterMm = fieldCapacity * 0.7` (`:176-201`).

## What is broken / missing now

- **No reason is surfaced.** `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:321`, alias `:341`) has no production caller anywhere in `src/`; `get_field_status` and `buildObservation` publish only the boolean `trafficable`. A blocked field is reported without `saturated` vs `frozen`, so the agent cannot choose between waiting and tiling. (CT-04)
- **`get_field_status` omits texture, compaction and every drainage field.** Its row builder (`src/farmbench/tools/registry/observability.ts:158-192`) has no `texture`, `compaction`, `tileInstalled`, `tileCondition`, `tileBlowout`, `outletControl` or `waterwayCondition`. Only the separate `get_fields` tool exposes them, and nothing in the prompt or observation names that tool as the drainage read. (CT-04)
- **The consolidated window statuses are not in the observation.** `buildObservation` imports only `workWindowAlerts` (`src/farmbench/engine/observe.ts:155`, `:933`), which yields smoke/lightning ids; `assessWorkWindow` statuses are available only through `manage_work_windows action=read` (`src/farmbench/tools/registry/work-windows.ts:38-55`). (CT-03/CT-04)

## Exact fixes

1. In `src/farmbench/tools/registry/observability.ts#getFieldStatus`, add `reason: soilTrafficabilityReason(field.soil)`, `texture: field.soil.texture`, `compaction: field.compaction`, and a `drainage: { tileInstalled, tileCondition, tileBlowout, outletControl, outletSetDay, waterwayCondition }` subobject to the row at `:158-192`.
2. Mirror the same fields in `src/farmbench/engine/observe.ts#buildObservation` field rows (`:648-682`) so text-only callers see them without a second tool; extend `FieldObservation` (`:169-186`) accordingly.
3. Either call `assessWorkWindow(state, field.trafficable)` inside `buildObservation` and expose a `workWindows` view, or add a `drainage` read to `manage_work_windows` that names `install_tile` and `manage_water_ops` as enabling tools.
4. Add the schema keys above to `src/farmbench/tools/input-schema-fallbacks.ts` only if a hand-written schema is not added to `get_field_status`.

## Status

CT-04 NEW (Medium).
