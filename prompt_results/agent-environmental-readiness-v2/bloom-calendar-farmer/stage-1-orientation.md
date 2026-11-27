# Stage 1 — Orientation (bloom-calendar)

**Status: partially working.** Crop bloom stage and projected flowering are observable, but there is no dedicated bloom-calendar tool and one cited tool name is dangling.

## Design intent

`lat.md/crops.md#Crop development` says phenology is GDD-driven and stage-gated, with `predictedFloweringDayFor` exposed so risk can be planned ahead. `lat.md/agent-readiness.md` requires bloom state to surface through `buildObservation` with enabling tools.

## What works

- `get_fields` is registered (`src/farmbench/tools/registry/observe.ts:287`) and the field observation carries live stand stage plus `predictedFloweringDay` (`src/farmbench/engine/observe-views.ts:1295-1297`; `src/farmbench/engine/phenology.ts:227,360-364`).
- `manage_bees action=forage` returns `blooming`, `bloomFieldIds` and `floraBasis` (`seam field bloom` vs `bloom calendar`) from live field stands and `apiaryBloomActive` (`registry-livestock-bees-actions.ts:1325-1369`).
- `get_apiary_quality` (`tools/registry/foundation.ts:122,733`) exposes colony grade, placement and split readiness.
- `apiaryAlerts` emits `apiary:bloom` outside calibrated windows (`src/farmbench/engine/bees.ts:600-607`).
- Schema fallbacks expose all handler arguments (bloom-relevant keys at `input-schema-fallbacks.ts:22-161`, merged at `:331,471-477`).

## What is broken / missing

- `get_field_status` is cited as the enabling tool for the flowering-heat alert (`observe-alerts.ts:856`) and used by the lifecycle driver (`runner/lifecycle-drivers.ts:912`) but is **not registered**; the live name is `get_fields`. An agent following the alert's hint gets an unknown tool.
- No tool returns the raw `APIARY_BLOOM_CALENDAR` windows or the nectar season start/end with a single call; the agent must infer from `floraBasis`/`inBloom` and `get_climate`.

## How to fix

Register `get_field_status` as an alias of `get_fields` (or correct the alert/driver strings), and add a `get_bloom_calendar` read tool returning `APIARY_BLOOM_CALENDAR`, `nectar_season_start_day/end_day` and per-field stand stage.
