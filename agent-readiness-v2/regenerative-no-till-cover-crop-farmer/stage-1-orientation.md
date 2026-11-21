# Stage 1 — Orientation

**Question:** can the agent see which fields exist, their soil, budget and crop guide, rotation history, and can it tell whether a field is eligible for no-till?

## Intended behavior (design docs)

- `lat.md/crops.md#Tillage strategy and field plans` — whole-field tillage strategy is an optional field record that defaults to conventional; `set_tillage_system` exposes it.
- `lat.md/land-water.md#Land, leases, and water#Crop history and rotation` — bounded field and zone history drives rotation penalties and acceptance.
- `lat.md/tool-catalog.md#Tool catalog#Observation and memory` and `lat.md/tools.md#Agent tools#Observations` — a compact observation grounds the agent before acting, with opportunities surfaced through `get_profit_levers`.

## What works now (verified, seed 1)

- `get_field_status({ field_id: 'F-001' })` → `OK` with real data: 40 acres, trafficable, 140 mm soil water, 10 °C, no crop, zone count 0 (probe). Registered in `src/farmbench/tools/registry/observability.ts`, phase `*`.
- `get_field_budget({ field_id })` → `OK`, `plan: null` before filing; reads the crop-plan seam (`src/farmbench/engine/crop-plan.ts:137-145`).
- `get_crop_guide({ crop: 'corn' })` → `OK`, `gddTarget: 1425` plus a bulletin with stages and an intercrop note.
- `buildObservation` now includes `intercropAlerts` (`src/farmbench/engine/observe.ts:101,689`), so a standing cover produces at least a low-severity alert.
- Starting fields are legible enough to decide where to farm; no-till eligibility is a policy choice, not a soil predicate, which is consistent with the docs.

## What is broken / missing now

- **RN-4 (High, still-open):** `FieldObservation` (`src/farmbench/engine/observe.ts:149-160`) and the field rows built at `observe.ts:493-510` still contain only `id, acres, trafficable, soilWaterMm, soilTemperatureC, gddAccrued, crop`. There is no `tillageSystem`, `compaction`, `soilNitrateKgHa`, amendment or intercrop summary. The seed-1 probe confirmed `get_field_status` is byte-identical in shape before and after setting `no_till` and applying amendments.
- **RN-4 (High, still-open):** `get_profit_levers` response contains none of `set_tillage_system`, `record_crop_plan`, `plant_intercrop`, `terminate_intercrop`, `apply_soil_amendment` (probe; lever list at `src/farmbench/engine/profit-opportunities.ts:17-140`). `buildObservation.opportunities` uses the same catalog. A text-only agent is never told the regenerative tools exist.
- The standing-cover alert is generic (`intercropAlerts`, `src/farmbench/engine/intercropping.ts:292-310`): "Companion crop clover on F-001 still standing", low severity, no `requires`/tool name and no termination deadline.
- **RN-5 is FIXED here:** the provider-facing schema for `get_amendment_status` now includes `fieldId` because `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-59,144-152`); the seed-1 probe printed the generated schema with the expanded property set.

## Exact fixes

1. Extend `FieldObservation` (`src/farmbench/engine/observe.ts:149-160`) and its builder (`:493-510`) with `tillageSystem: field.tillageSystem ?? 'conventional'`, `compaction`, `soilNitrateKgHa`, and compact `amendments` / `intercrop` summaries (ids, until-day, current uptake/water/N factors). Keep absent seams omitted so standard hashes stay stable.
2. Add regenerative entries to `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts`): `set_tillage_system` (requires a field), `plant_intercrop` (requires seed/cash), `terminate_intercrop` (requires standing cover), `apply_soil_amendment` (requires cash).
3. Upgrade `intercropAlerts` (`src/farmbench/engine/intercropping.ts:292-310`) to name `terminate_intercrop` and escalate to medium once a termination window is past.
