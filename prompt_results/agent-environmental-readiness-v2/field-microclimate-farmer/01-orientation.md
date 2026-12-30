# Stage 1 — Orientation (`get_field_status`, `get_climate`, per-field profiles)

What a microclimate-aware agent needs at turn 0: the regional sky **and** each field's own
`relativeElevationM`, `frostPocketOffsetC`, `hailRiskMultiplier`, `drydownRatePctPerDay` and location.

## What the docs promise

- `lat.md/weather.md#Field weather` — `fieldWeather` derives field conditions, `fieldLocationFromId` assigns a stable centroid, `setFieldMicroclimate` persists a bounded `locationM` that `fieldWeatherProfileForField` reads back.
- `lat.md/environmental-systems.md` — `MICROCLIMATE_CATALOG` "gives each opening field a seeded frost/hail/drydown profile".
- `lat.md/tool-catalog.md` / `lat.md/tool-domains.md` — field observation lives in the `observe` domain (`get_field_status`, `get_observation`).

## What works (`runtime-probed`, seed `1`)

- `get_field_microclimate` (`src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`) is registered, phase `*`, and returns per field: resolved `profile` (elevation, frost pocket, drydown, hail multiplier, `locationM`), `localWeather` (tMin, tMax, precip, wind), `regionalPrecipMm`, and the work-window verdict.
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation` → `observe-views.ts#projectFieldBlocks`) publishes a `microclimate` block **with `explicit: true/false`** and a field-resolved `weatherOutlook` with p10/p50/p90 bands and a `settled` field-weather read.
- `get_climate` is registered and returns `{ regime, history, definition, lastUpdateYearIndex, lastUpdateDay }`.
- `get_spatial_exposure` returns per-field `locationM` and pairwise convective-rain correlations, with `enablingTool: 'set_field_microclimate'`.
- Hail and frost damage alerts point the agent at `get_field_microclimate` (`src/farmbench/engine/observe-alerts.ts` `crop:hail:<field>`, `crop:frost:<field>`).

## What is broken / missing

1. **The opening farm has exactly one field and it is always neutral.** (`runtime-probed`)
   `scenario.ts#buildStartingState` assigns `microclimateForIdentity('F-001', 'home_place_40')`.
   That hash maps to the catalog's `benchmark-loam` entry:
   `{ relativeElevationM: 0, frostPocketOffsetC: 0, drydownRatePctPerDay: 0, hailRiskMultiplier: 1 }`.
   Because both the parcel id and field id are constants, this is true on **every seed**.
   The probe read the opening `field.microclimate` straight off `state.fields[0]` and confirmed it.
2. **`get_field_status` does not publish the profile or local weather.** (`runtime-probed`)
   The row exposes 80+ keys but no `microclimate`, no `locationM` and no `weatherOutlook`.
   An agent that orients with the documented default `get_field_status` never learns a field has a
   microclimate; it has to discover `get_field_microclimate` (order 1.9) separately.
   The `FieldObservation.microclimate` block exists in `observe.ts` but is only attached in the
   `get_observation` path (`observe-views.ts:5874-5884`).
3. **`get_climate` returns `regime: null` in year 0.** (`runtime-probed`)
   The description says "Returns an empty regime when the run is still in neutral year zero", but
   `lat.md/weather.md` says "year zero reports a real regime instead of `neutral`". One of the two
   is wrong for an agent reading the docs.
4. **`get_field_microclimate` omits `explicit`.** A neutral-hash field and a deliberately neutral
   profile look identical there (`get_observation` distinguishes them).
5. **`get_field_microclimate.localWeather` omits `windDirectionDeg`, `relativeHumidityPct` and
   `isWetDay`**, so the agent cannot see the local spray/wind or wet-day flags that settlement uses.

## Fixes

- `src/farmbench/engine/scenario.ts#buildStartingState` — seed the opening field from a
  **non-neutral** catalog slot (e.g. a salted `microclimateForIdentity` so `F-001` on
  `home_place_40` does not resolve to `benchmark-loam`), or split the opening lease into 2–3
  smaller fields with distinct catalog slots so the persona starts with a real contrast.
- `src/farmbench/tools/registry/observability.ts#getFieldStatus` — add
  `microclimate: publishedFieldWeatherForField(field)` and a compact `localWeather`/`regional`
  pair (or the `weatherOutlook` snippet used in `observe-views.ts`).
- `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate` — include `explicit`,
  `windDirectionDeg`, `relativeHumidityPct` and `isWetDay` in `localWeather`, and a regional
  comparator (`regionalTMinC`, `regionalTMaxC`).
- Align `get_climate`'s description with `createClimateSystem` (or initialise the year-0 regime in
  `scenario.ts`) so the docs and the tool agree.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-orientation.ts`, `probe-surface.ts`, `probe-status-keys.ts`, `probe-observation.ts`, `probe-identity.ts` (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/scenario.ts:716`; `src/farmbench/engine/weather.ts:810-938, 1015-1056`; `src/farmbench/tools/registry/observability.ts:500-620, 2528-2600`; `src/farmbench/tools/registry/quotes.ts:985-1037`.

