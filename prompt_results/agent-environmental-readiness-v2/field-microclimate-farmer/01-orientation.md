# Stage 1 — Orientation

Does the agent see per-field profiles and regional weather at the start of the season?

## What works

- `get_field_microclimate` is registered (`src/farmbench/tools/registry/observability.ts:2334`, order 1.9, phase `*`, read-only). It returns, per field: the resolved `profile`, local weather (`tMinC`, `tMaxC`, `precipMm`, `windMs`) versus `regionalPrecipMm`, and the spray/outdoor work-window verdict with `enablingTool: manage_work_windows`.
- `get_field_status` surfaces the microclimate block through `publishedFieldWeatherForField` (`src/farmbench/engine/observe-views.ts:2350-2362`): `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier` and an `explicit` flag. Correction from the enhancement pass: the block is published, but implicit (catalog/id-derived) profiles are *not* - `publishedFieldWeatherForField` (`src/farmbench/engine/weather.ts:924-936`) delegates to `fieldWeatherProfileForField` (`:902-913`), which never falls back to `microclimateForIdentity`; a field without an explicit profile reads as neutral with `explicit: false`.
- `get_climate` exposes the active regime and bounded history (`src/farmbench/tools/registry/advanced-systems.ts`, documented in `lat.md/weather.md`).
- `set_field_microclimate` (`src/farmbench/tools/registry/quotes.ts:982`) and `get_field_harvest_outlook` (`quotes.ts:1076`) give the agent a write and a planning read for the same profile.

## What is missing or weak for an agent

- The two read surfaces disagree on *defaults*: `get_field_microclimate` returns the resolved profile (with id-derived location) while `get_field_status` adds an `explicit` flag. An agent must inspect `explicit` to know whether a value is a persisted choice or a neutral/catalog default.
- `get_field_microclimate` returns `enablingTool: manage_work_windows` even when the profile itself is the thing being inspected; the enabling-tool hint is about the work window, not the microclimate read.
- No orientation surface publishes the *pairwise* correlation the agent could use to decide which fields to treat as independent; that lives in a separate tool (see `quotes.ts` around line 940-978, `enablingTool: set_field_microclimate`).

## Evidence

- `src/farmbench/engine/observe-views.ts:2350` (`publishedFieldWeatherForField`)
- `src/farmbench/engine/weather.ts:924` (`publishedFieldWeatherForField`)
- `src/farmbench/tools/registry/observability.ts:2334` (`get_field_microclimate`)
- `src/farmbench/tools/registry/quotes.ts:982` (`set_field_microclimate`)
