# Stage 1 — Orientation: does the agent see per-field profiles and regional weather?

Purpose: the agent must read each field's profile before differentiating risk. **Verdict: a dedicated tool publishes resolved profiles; the general observation still hides implicit ones.**

## Design intent

`lat.md/weather.md#Field weather`:19-24 and `lat.md/spatial-realism.md#Grid truth`:15; `lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `tools/registry/observability.ts:2144` `get_field_microclimate` publishes resolved profiles `[source-verified]`.
- `observe-views.ts:1963-1995` resolves `fieldWeatherProfileForField(field)` and always publishes `locationM`, but the `microclimate` block requires an explicit seam `[source-verified]`.
- `weather.ts:789-800` `fieldWeatherProfileForField` supplies defaults; `scenario.ts:508` profiles only `F-001` (L6) `[source-verified]`.

## What works

A dedicated read tool gives the agent frost-pocket offset, elevation, hail multiplier and drydown rate per field, alongside regional weather from `get_climate`.

## What is broken or missing for an AI agent

- **M5:** agents relying on `get_field_status`/`get_observation` see no profile for default fields because the implicit defaults are not published `[source-verified]`.
- **L6:** only one field is profiled in the shipped scenario `[source-verified]`.

## How to fix

Publish resolved profiles in `FieldObservation` with an `explicit` flag; profile every field or document the setup tool. See `findings-and-fixes.md` M5, L6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
