# Stage 2 — Infiltration of a rain event

**Question:** does rain enter at texture-limited capacity with excess running off? **Verdict: broken — the texture-limited infiltration path is dead code.**

## Design intent
`lat.md/crops.md#Soil` states texture drives `infiltrationCapacityMm` and `hydraulicConductivityMmPerHour`; `lat.md/enterprise-economics.md`/`lat.md/weather.md` make rain and runoff agronomically consequential.

## What works
- The curves exist and are correct in isolation: `hydraulicConductivityMmPerHour` returns a texture base × OM factor (sand 120 → clay 3 mm/h) and `infiltrationCapacityMm = 2 × Ksat` (`src/farmbench/engine/soil.ts:273-297`).
- `updateSoilWithFlux` *can* use them: when `update.hours` is supplied, `infiltrationCapacityMm(texture, OM) × hours` bounds infiltration; otherwise it falls back to a flat 50 mm cap (`:448-456`). Runoff is computed as `precipMm − infiltrated` (`:456`).

## What is broken for an AI agent
- **No production caller passes `hours`.** Source-wide grep: `infiltrationCapacityMm(` and `hydraulicConductivityMmPerHour(` have no callers outside their definitions, and no `hours:` is passed to any soil update. The sole live flux call is `src/farmbench/engine/agronomy-field-weather.ts:203-211` with `{ precipMm, et0Mm, airTempC, drainageRetentionFactor }` only.
- **Rain is quartered per phase.** `precipMm: localWeather.precipMm / 4` (`:204`), so with probe max 16.1 mm/day on seed 1 each update sees ≤4.1 mm; the flat 50 mm cap never binds, `runoffMm` is always 0, and texture makes no difference to infiltration or runoff.
- The spatial path is the same: `updateSoil` at `src/farmbench/engine/spatial-nutrients-spray-health.ts:451` also omits `hours`.
- No observation exposes infiltration/runoff by texture: `runoffPKgHa/runoffKKgHa` in `observe-views.ts:1188-1199` are nutrient-loss estimates with hard-coded `slopePct: 0`, not water runoff from texture.

## How to fix
1. Determine event duration (hours) from the daily weather/event and pass `hours` into `updateSoilWithFlux` at `agronomy-field-weather.ts:203-211`; stop dividing a daily total by four for flux calculations that need the day's full rain.
2. Persist `waterFlux.infiltrationMm`, `runoffMm` and `tileDrainageMm` on the field nightly and expose them in `get_field_status`/`get_drainage_risk` with the texture-limited capacity that produced them.
3. Add a seeded assertion: for the same rain event, a clay field infiltrates less and produces more runoff than a sand field, and runoff is nonzero in at least one fixed-seed year.
