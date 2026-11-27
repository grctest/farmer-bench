# Stage 2 — Swath geometry

**Verdict: The geometry is genuinely directional and deterministic, but no hail event arms on the example seed, so the swath is never computed in a live tick.** A sub-field swath helper exists behind the realism ruleset only.

## Design intent

`lat.md/weather#Field weather` describes a seeded band offset perpendicular to storm motion and a field centroid hash; the persona insists damage differ field by field.

## Traced caller chain

`agronomy.ts:1197-1212` (`hailActive = isEventActive(state.events,'hail',tick)`) → `hailSwathIntensity({seed, day, fieldId, windDirectionDeg: localWeather.windDirectionDeg, locationM})` (`weather.ts:1273-1315`) → `hailFieldIntensity` (`:1217-1231`). Parallel realism path: `spatial/weather-field.ts#hailSwathForDay:70-104` → `cellDelta:112-149`.

## What works (source-verified)

- `hailSwathIntensity` converts wind direction to a storm-track axis, offsets the band up to ±3000 m perpendicular and ±10000 m along track, uses a 600 m default width (min 50 m), returns 0 outside and 0–1 inside with a band-strength/core ramp (`weather.ts:1291-1314`).
- `fieldLocationFromId` gives a stable ±5000 m centroid from the field id, and `microclimate.locationM` can override it (`weather.ts:1253-1265`; `agronomy.ts:1208-1210`).
- `hailSwathForDay` (`spatial/weather-field.ts:70-104`) provides a cell-level band keyed by field/day, gated by `hailProbability` and `windDirectionDeg`.

## What is broken / missing for an AI agent (source-verified / probed)

- `[runtime-probed]` Catalog roll for seed `"1"` produced **0** `hail` events (p=0.20, 365 days × 4 phases), so `hailActive` is always false and `swathIntensity01` is 0 in the example year; the geometry is dead code in that season.
- `hailSwathForDay` is called only through the realism grid tick (`spatial/grid-tick.ts`), not in `standard` runs; `standard` fields never receive a sub-field swath (`lat.md/spatial-realism`, source scan).
- `[runtime-probed]` Even when an event exists, the event severity bands (`crop-zones.ts#HAIL_EVENT_INTENSITY` low .45 / med .7 / high 1) are independent of wind geometry; the swath supplies only the spatial mask.

## How to fix

Add a fixed-seed hail scenario/`arm_hail` tool so the swath fires on the audit seed, and expose the computed band via `get_hail_outlook`. Wire the realism `hailSwathForDay` result to standard-run field damage if per-field differentiation is intended outside realism.
