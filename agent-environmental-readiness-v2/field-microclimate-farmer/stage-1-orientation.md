# Stage 1 — Orientation (field-microclimate farmer)

**Stage question:** do `get_field_status` / `get_climate` show per-field profiles and the regional weather?

Verdict: **Surface exists, data absent.** The read tool and observation fields are wired, but with no populated profile the agent sees only neutral defaults and ID-derived location noise.

## What works

- `get_field_microclimate` is a registered read tool (`src/farmbench/tools/registry/observability.ts#getFieldMicroclimate:979-1052`, `phase:'*'`, `readOnly:true`, registered in `observabilityToolEntries` at `:1399`, assembled at `src/farmbench/tools/registry.ts:114`). It accepts `fieldId`/`field_id` and returns each field's `profile`, `rainMmLast24h/48h`, `seasonPrecipMm`, `localWeather` (tMin/tMax/precip/wind from `weatherForField`), `regionalPrecipMm`, work-window verdict and `enablingTool: 'manage_work_windows'` (`:1002-1047`).
- `FieldObservation` carries `locationM` and an optional `microclimate` block with all four attributes (`src/farmbench/engine/observe.ts:160-166`), populated from `fieldWeatherProfileForField` in `src/farmbench/engine/observe-views.ts:1230-1266`.
- `get_climate` exposes the regional regime (`advanced-systems.ts:1667-1698`), and `get_field_status` exposes local weather/soil through the same field view.

## What is broken / missing

1. **No field has a profile (Critical).** `fieldWeatherProfileForField` (`weather.ts#fieldWeatherProfileForField:671-682`) returns `relativeElevationM:0, frostPocketOffsetC:0, drydownRatePctPerDay:0, hailRiskMultiplier:1` for every field whose `microclimate` is undefined. A whole-tree search finds no assignment of `microclimate:` to a field in any opening scenario, catalog JSON, tool handler or scenario transform. `observe-views.ts:1247-1264` only emits the `microclimate` observation block when `explicit !== undefined`, so the agent sees **no** microclimate block at all in a shipped run.
2. **Location is ID noise, not catalog data (Medium-High).** `locationM` always comes from `fieldLocationFromId` (`weather.ts:1132-1144`, FNV hash of id); there is no catalog-sourced field location. Two fields differ only by an arbitrary hash-derived centroid.
3. **No tool to author a profile (High).** The four keys exist in `input-schema-fallbacks.ts:100-104,554-557`, but no mutation tool consumes them. The persona cannot set a frost pocket/hail multiplier/drydown rate even for experimentation.

## How to fix

- Populate `FieldState.microclimate` in `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState` (or a new per-field catalog table loaded via `catalog/loader.ts`) with distinct frost/elevation/hail/drydown values for the opening fields.
- Add a `set_field_microclimate` tool in `src/farmbench/tools/registry/field-work.ts` with the four numeric args (already present in the fallback vocabulary).
- Source `locationM` from the same per-field table, falling back to `fieldLocationFromId`.

Cross-refs: [[lat.md/weather#Field weather]], [[lat.md/spatial-realism#Field zones]], [[lat.md/tool-domains#Schema fallbacks]].
