# Stage 1 - Field location and zones

## What works (source-verified)

- Every field has a stable identity and acreage; zones are materialised on the
  opening farm (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`,
  322/731) and readable through `get_field_status` / `get_zone_detail`
  (`src/farmbench/tools/registry/observability.ts` 495+, 1224).
- Field position is derived, not persisted: `src/farmbench/engine/weather.ts#fieldLocationFromId`
  (1556-1568) hashes the field id (FNV-1a) into a +/-5,000 m centroid, and
  `fieldWeather`, `hailSwathIntensity` and `cellGeometryFor` all use it or a
  supplied profile location.
- Position is now readable by the agent in three places:
  `buildObservation`'s field view (`src/farmbench/engine/observe-views.ts`
  3766-3777, `locationM` plus the resolved microclimate),
  `get_field_microclimate` (`observability.ts` 2375-2447, resolved profile per
  field) and `get_spatial_exposure` (`src/farmbench/tools/registry/quotes.ts`
  947-999, every field centroid plus pairwise distances).
- A caller can override the centroid with `microclimate.locationM` through
  `set_field_microclimate` (quotes.ts 1001-1093). The grid path only consumes
  that override when `microclimateGridCouplingEnabled` is on
  (`src/farmbench/engine/run-config.ts` 352-355, default off); the scalar
  weather path always uses it.

## Gaps for an agent

- **`get_field_status` still does not publish `locationM`.** The primary field
  read builds its own row (`observability.ts` 495+) and never includes position,
  even though the observation view does. An agent that only calls
  `get_field_status` cannot map fields (S12).
- **The location override is not in the tool's advertised schema.**
  `set_field_microclimate`'s provider schema (`docs/reference/tools/field-work-15.json`)
  omits `locationM` although the handler reads it; the description says
  "optional centroid" but the generated schema keeps only keys whose words
  appear in the description, and "location" does not (S4).
- **Geometry is not a property of the parcel.** Parcel records have no location
  (`src/farmbench/catalog/parcels.ts` 40-59), and `buy_land` mints a field id at
  purchase (`leases.ts` 919-995, `ids.ts` 221-244), so the location is a hash of
  an id the agent only learns after buying. Afterwards the centroid can be moved
  freely, with no cost or parcel-coherence check (S6).
- **Two hash bases.** `fieldLocationFromId` (field id) and
  `locationForMicroclimateIdentity` (`parcelId:fieldId`, weather.ts 838-852)
  disagree by design; `microclimateCentroidGapM` (879-888) reports the gap but
  has no caller (S9, previous L2).

## Re-audit delta

The previous report's first gap ("the centroid is not published anywhere") is
now resolved for the observation and two read tools; it remains open for
`get_field_status`. The second gap (two hashes) is unchanged.

## Verdict

**Exposed** for zones, identity and position (via observation /
`get_field_microclimate` / `get_spatial_exposure`); **still not exposed** in
`get_field_status`, and the advertised centroid mutation is schema-unreachable.
