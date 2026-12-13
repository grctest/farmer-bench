# Stage 1 - Field location and zones

Goal: the agent can tell where each field sits, how fields are split into zones, and which
spatial identity the weather draw will use.

Status: **works, with a discoverability gap.**

## What works

- Field centroids are deterministic and on one farm plane.
  `fieldLocationFromId` hashes the field id with FNV-1a into `xM/yM` in ±5,000 m
  (`src/farmbench/engine/weather.ts:1530`). Nothing else in the draw uses a different plane:
  the convective cell is drawn in ±10,000 m (`weather.ts:329`, `:339`), so field and storm
  share coordinates.
- Every opening field carries realism zones. `buildOpeningStripZonesForField` splits a field
  into `OPENING_ZONE_COUNT` strips with largest-remainder acres (`src/farmbench/engine/scenario.ts:326`)
  and opening fields are attached through `attachRealismZonesToField` (`scenario.ts:735`).
- `get_field_status` publishes zones (id, acres, cropId, yieldPotentialPct) by default
  (`include_zones !== false`) and paginates at 25 (`src/farmbench/tools/registry/observability.ts:497`).
- The observation publishes each field's resolved centroid and microclimate profile:
  `locationM` and `microclimate` are projected from `publishedFieldWeatherForField`
  (`src/farmbench/engine/observe-views.ts:3169`), which falls back to the id-derived centroid
  only when no explicit `locationM` is persisted (`weather.ts:929`).
- `get_spatial_exposure` lists each field's location and pairwise distances
  (`src/farmbench/tools/registry/quotes.ts:961`), and `get_grid_status` publishes grid
  geometry (`lat.md/tool-plumbing.md#Grid observability tool`).

## What is missing or awkward for an AI agent

- `get_field_status` does not publish `locationM` or `gridRef`. To learn where a field is,
  the agent must cross-call `get_observation` (field rows), `get_spatial_exposure` and
  `get_grid_status`. There is no single orientation call.
- The field row's `microclimate` block in the observation omits `locationM` (it publishes
  elevation, frost pocket, drydown, hail multiplier and `explicit` only,
  `observe-views.ts:3173`), even though the sibling `locationM` key exists one line above.
- Two centroid bases coexist by design: `microclimateForIdentity` hashes
  `${parcelId}:${fieldId}` (`weather.ts:807`) while `fieldLocationFromId` hashes the field id
  alone (`weather.ts:1530`). `microclimateCentroidGapM` reports the gap
  (`weather.ts:832`), but the agent-facing rows do not publish which basis is in force beyond
  the `explicit` boolean.

## Fix

Add `locationM` (and a compact `gridRef` summary: `cellM`, `widthCells`, `heightCells`) to
each `get_field_status` row in `getFieldStatus` (`observability.ts:577`), sourced from
`publishedFieldWeatherForField(field).locationM` and `field.gridRef`. Keep the existing
keys unchanged so the addition is optional.

Positive regression: a text-only agent can orient a field in one call and the values equal
the observation's `locationM`.

Negative regression: fields without `gridRef` or an explicit microclimate keep the
id-derived centroid and no invented geometry appears.
