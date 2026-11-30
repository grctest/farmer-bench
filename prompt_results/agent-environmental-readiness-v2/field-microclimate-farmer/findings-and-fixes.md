# Findings and fixes — field-microclimate farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: per-field frost/elevation/hail/drydown profiles.

## Current findings

### F1 — Medium [S] Grid/cell weather ignores the field profile
`cellWeatherInputs` (`engine/spatial/weather-field.ts:156-171`) applies only a precip factor and temperature delta with no `FieldWeatherProfile`, and `standardCellWeatherFor` (`:205-251`) resolves only `fieldLocationFromId`. Frost-pocket offset, elevation, hail multiplier and drydown rate are absent from the cell path even though `fieldWeather`/`agronomy-field-weather.ts:94-104` apply them on the field path. **Fix:** accept `FieldWeatherProfile` in the cell input, apply elevation/frost to `tempDeltaC` and hail multiplier to the swath factor before `cellWeatherInputs`. **Positive regression:** two fields with different frost offsets get different cell `tempDeltaC`. **Negative regression:** fields with identical profiles get identical cell deltas.

### F2 — Medium [S] General observation hides implicit profiles
`observe-views.ts:1693-1721` publishes `locationM` always but the `microclimate` block only when the explicit `field.microclimate` seam exists, while `get_field_microclimate` (`observability.ts:2144`) publishes resolved profiles. An agent comparing fields via `get_field_status` understates differences. **Fix:** always publish resolved profile fields with an `explicit: boolean` marker. **Positive regression:** a field with no explicit seam still reports its resolved frost/hail/drydown profile. **Negative regression:** an explicitly profiled field reports `explicit: true`.

### F3 — Low [S] Only one canonical field ships profiled
`scenario.ts:528` assigns `microclimateForIdentity('F-001', lease.id)` only; no other field-creation path assigns a profile, and the resolved drydown default is 0 (`weather.ts:810`). Differential harvest mostly requires an explicit paid `set_field_microclimate` call. **Fix:** derive profiles for every canonical field or document the paid tool as required. **Positive regression:** two unmodified shipped fields show different frost/hail/drydown profiles. **Negative regression:** a single-field farm still resolves one stable profile.

### F4 — Low [S] Prompt-cited drydown symbol is the wrong mechanism
`aerationEquilibriumMoisturePct` (`drying.ts:642-657`) takes only temperature/RH; the drydown driver is `harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct` (`:136-174`). **Fix:** cite `harvest-moisture.ts` in the prompt/doc set or add a `drydownRatePctPerDay` parameter to `drying.ts` and delegate. **Positive regression:** the cited symbol accepts or delegates the rate. **Negative regression:** aeration equilibrium behavior is unchanged.

## Resolved since the prior audit

- **Former M4 — `frostHarvestGate` had no live caller:** RESOLVED. `tools/registry-work-orders.ts:483-487` and `registry-work-order-harvest.ts:461-466` call `frostHarvestGateForField`/`frostHarvestGate` and return `FROST_RISK` with `protectedBufferC: frostBufferC(field)` and an enabling tool. The prompt's cited caveat is no longer reproducible. [S]
- **Former M2 — explicit-only drydown at settlement:** RESOLVED. `crop-completion-harvest.ts:478-487` uses `resolvedProfile.drydownRatePctPerDay` when the explicit seam is absent, preserving explicit override precedence. [S]

## Verified working (not findings)

`fieldWeather`/`fieldLocationFromId`/`hailDamageForField` are live; all four `FieldWeatherProfile` fields are read and applied in the field path; `frostPocketOffsetForProfile` affects field night temperature (`agronomy-field-weather.ts:104`); `get_field_microclimate`/`set_field_microclimate` are registered; `fieldWeatherProfileForField` resolves defaults. No runtime probe or artifact regeneration.
