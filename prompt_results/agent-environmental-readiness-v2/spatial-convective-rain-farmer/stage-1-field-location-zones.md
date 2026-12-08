# Stage 1 - Field location and zones

Question: does the agent see where each field sits, so it can reason about correlated rain?

## Design intent

`lat.md/spatial-realism.md` says field zones are always on (`SPATIAL_DEFAULTS`, `cellM: 1`) and `lat.md/weather.md` says field geometry is derived, not persisted: `fieldLocationFromId` hashes the field id into a +/-5,000 m centroid, while `set_field_microclimate` can persist a bounded `locationM` on the field microclimate profile. `get_field_status` and `get_fields` are the observation entry points.

## What works

- `fieldLocationFromId` (`src/farmbench/engine/weather.ts:1499`) is a stable FNV-1a hash of the field id into a +/-5,000 m centroid. It is deterministic and needs no stored geometry.
- `fieldWeatherProfileForField` (`weather.ts:902`) resolves a persisted `locationM` when present and otherwise falls back to the id-derived centroid.
- `set_field_microclimate` persists `locationM` through `src/farmbench/tools/registry/quotes.ts`, so an agent can deliberately place a field.
- Zones exist on every opening field (`buildOpeningStripZonesForField`), and `get_field_status`/`get_zone_detail` read them.
- `get_spatial_exposure` (`quotes.ts:931`) is a read-only observe tool that returns each field's location and every pairwise distance/correlation.

## What is broken or missing for an AI agent

- The default observation carries field coordinates (`locationM`, `src/farmbench/engine/observe.ts:913`; filled at `observe-views.ts:2350-2362`) but not correlation. An agent must know to call `get_spatial_exposure` before it can reason about correlated risk. Nothing in `buildObservation` hints that correlation is available.
- Two separate FNV-1a hashes exist: `microclimateForIdentity` hashes `${parcelId}:${fieldId}` while `fieldLocationFromId` hashes the field id alone. `microclimateCentroidGapM` (`weather.ts:827`) exists precisely because they diverge. An agent comparing a frost profile identity to a swath centroid can see two different "locations" for one field.
- Field ids in this benchmark are few per run, so the +/-5,000 m spread interacts with the 8.5 km decay: some fields are nearly independent while others are nearly identical, and the agent has no summary until it calls the exposure tool.

## How to fix

- Add a compact `spatialWeather` slice to `buildObservation`: nearest-field distance/correlation, mean pairwise correlation, and `enablingTool: 'get_spatial_exposure'`.
- Document (or collapse) the two hash bases; prefer one identity basis for microclimate and geometry.
- Expose field `locationM` in the compact field status row, not only in `get_spatial_exposure`.
