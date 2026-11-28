# Stage 1 — Field location and zones

The agent must see where each field sits before judging correlated exposure.

**Design intent:** `lat.md/spatial-realism.md#Field zones`/`#Grid truth` and `lat.md/weather.md#Field weather` state positions are hash-derived and stable, never caller-supplied.

**What works (source-verified):** `fieldLocationFromId` (`weather.ts:1253`) hashes field IDs to ±5,000 m centroids; `fieldWeather` uses `profile.locationM ?? fieldLocationFromId(fieldId)` (`weather.ts:748`), and `buildObservation` publishes `locationM: {xM, yM}` (`observe-views.ts:1964-1978`). Zone truth is described in `lat.md/spatial-realism.md`.

**What is broken (source-verified, Medium-High):** no `get_field_weather` read tool exists and the observation does not expose the convective cell centroid, field-to-cell `distanceKm`, `correlation` or `precipFactor`; `convectiveRainCorrelation` is used only by `fieldWeather` and by `quotes.ts:904` for contract pricing. The agent can see positions but cannot see the storm geometry that determines shared exposure (F-3).

**Verdict:** positions visible; correlation geometry not observable.
