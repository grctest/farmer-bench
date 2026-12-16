# Stage 1 - Field location and zones

## What works (source-verified)

- Every field has a stable identity and acreage; zones are materialised on the
  opening farm (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`)
  and readable through `get_field_status` / `get_zone_detail`
  (`src/farmbench/tools/registry/observability.ts`).
- Field position is derived, not persisted: `src/farmbench/engine/weather.ts#fieldLocationFromId`
  hashes the field id (FNV-1a) into a `+-5,000 m` centroid, and
  `fieldWeather`/`hailSwathIntensity`/`cellGeometryFor` all use it. A caller can
  override with `microclimate.locationM` via `setFieldMicroclimate`
  (`src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`).

## Gaps for an agent

- The centroid is not published anywhere the agent can read: `get_field_status`
  shows zones, acres and soil, not `locationM`. The agent cannot map "where
  each field sits" even though the engine knows it (Medium, shared with
  stage 2).
- Two different hashes exist for a field's position: `fieldLocationFromId`
  (field id only) and `locationForMicroclimateIdentity` (parcel + field id),
  with `microclimateCentroidGapM` reporting their metre gap
  (`lat.md/weather.md#Field weather`). A frost profile and a storm centroid can
  therefore disagree about where a field is (Low, documented).

## Verdict

**Exposed** for zones and identity; **not exposed** for position.
