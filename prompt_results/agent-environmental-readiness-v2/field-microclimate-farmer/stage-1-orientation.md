# Stage 1 - Orientation

Goal: the agent can see, before acting, each field's microclimate profile, the regional
weather and climate regime, work windows, and the tools that change a profile.

## What the agent can read

- `get_field_status` (`tools/registry/observability.ts#observabilityToolEntries`) publishes
  per field `locationM` and `microclimate` with `relativeElevationM`,
  `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier` and an `explicit`
  flag. The values come from `observe-views.ts#publishedFieldWeatherForField`
  (`src/farmbench/engine/weather.ts#publishedFieldWeatherForField`), so an implicit
  id-derived profile is shown as `explicit: false` rather than hidden.
- `get_field_microclimate` (`tools/registry/observability.ts#getFieldMicroclimate`,
  order 1.9, phase `*`, read-only) returns per field: the resolved `profile`, `rainMmLast24h`,
  `rainMmLast48h`, `seasonPrecipMm`, `localWeather` (`tMinC`, `tMaxC`, `precipMm`, `windMs`)
  from `weather.ts#weatherForField` versus `regionalPrecipMm`, a spray/outdoor
  `workWindow` from `work-windows.ts#assessWorkWindow`, and
  `enablingTool: 'set_field_microclimate'`. It accepts `fieldId`/`field_id`.
- `get_climate` (`tools/registry/advanced-systems.ts#advancedSystemsToolEntries`) exposes
  the active regime, bounded history and catalog definition; `weather.ts#climateRegimeForYear`
  is the regime authority.
- `get_field_harvest_outlook` (`tools/registry/quotes.ts#getFieldHarvestOutlook`) adds the
  per-field drydown and hail read that `get_field_microclimate` does not show: predicted
  moisture from `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` and
  `hailRiskMultiplier`, with `enablingTool: 'get_field_microclimate'`.

## What works

- The opening field `F-001` receives a catalog profile at state build:
  `scenario.ts#buildStartingState` calls `weather.ts#microclimateForIdentity('F-001',
  lease.id, coherentMicroclimateIdentityEnabled)`. The catalog entry is one of
  `MICROCLIMATE_CATALOG` (ridge-south, low-frost-pocket, east-draw, benchmark-loam,
  exposed-west-knoll), each carrying all four attributes.
- Readouts publish the profile even when the field never had one explicitly set
  (`explicit: false`), so an agent can distinguish "neutral because unset" from "neutral
  because chosen".
- The mutation tool is advertised with its enabling tool: `set_field_microclimate`
  (`tools/registry/quotes.ts#setFieldMicroclimate`, order 75.7, phase `M/A/E`) is named by
  both microclimate readouts.
- Schema surface exists for the four attributes: `relativeElevationM`,
  `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier`, `locationM` and
  `latitudeDeg` are in `COMMON_TOOL_ARG_KEYS` (`tools/input-schema-fallbacks.ts`), so a
  native caller can send them.

## What is broken or missing

- Orientation is per-field in name only for expansion fields: `leases.ts` (both lease
  creation paths) and `land-auctions.ts#fieldForParcel` create fields without a
  `microclimate`, so `weather.ts#fieldWeatherProfileForField` resolves neutral values and
  an id-derived location. Only the opening field carries a catalog profile. See FMC-02.
- `get_field_microclimate` reports `localWeather` but not the hail or drydown effect, and
  the work-window verdict is today's, not a forecast. The harvest outlook covers the
  missing pieces but is a separate call.
- `latitudeDeg` is advertised by the generated schema yet `set_field_microclimate` neither
  reads nor echoes it. See FMC-06.
- `context.seed` is required for `localWeather`; without it the row returns
  `localWeather: null` with no explanation. In a normal dispatch the seed is present.

## Evidence

`src/farmbench/tools/registry/observability.ts#getFieldMicroclimate` (lines 2377-2449),
`src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` (1001-1093),
`src/farmbench/engine/observe-views.ts` (3169-3181),
`src/farmbench/engine/weather.ts#publishedFieldWeatherForField` (929-941),
`src/farmbench/engine/scenario.ts#buildStartingState` (703-721),
`src/farmbench/tools/registry/leases.ts` (490-540, 640-685),
`src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (53-81).
