# Stage 3 — Per-cell weather inputs

The persona reads each cell's weather and expects it to drive simulation. At **field level** this partly works: `fieldWeather` is called in the agronomy tick and its `precipMm` reaches soil water flux and yield. At **cell level** the named helper `cellWeatherInputs` is unreferenced and its module is explicitly marked `@intentional-unwired`; only the `realism_v1` grid tick does similar math inline, and zone crops receive one shared field-level temperature, not per-cell rain.

## What works

- `fieldWeather` (`src/farmbench/engine/weather.ts:348-394`) is a real, seeded per-field transform of regional weather (`tMinC`, `tMaxC`, `precipMm`, optional elevation/frost/drydown/hail profile at `:330-341`). It is called in the live nightly agronomy tick (`agronomy.ts:551-556`) and its `localWeather.precipMm` genuinely mutates soil via `updateSoilWithFlux` (`agronomy.ts:694-702`) and influences tile blowout (`:585`), erosion (`:830-837`), blight (`:838-850`) and pollination (`:731-743`). [[lat.md/crops#Crop development]]
- Soil water does carry to yield: `waterStress` (`soil.ts:438-445`) derives stress from `waterMm` vs field capacity, and the stress factors feed `yield.ts#yieldPotential` / `harvestedYield` ([[lat.md/crops#Yield and harvest]]).
- The realism grid tick computes per-cell water on a fixed cadence: `cellDelta` and `hailSwathForDay` (`spatial/weather-field.ts:65-134`) are imported by `grid-tick.ts:98`, used at `:401-435`, and feed `waterCellTick` (`:437-446`), with dirty chunks and canonical addressing ([[lat.md/spatial-internals#Cell kernels]]).
- Scouting and runoff advisories do read field weather: `scoutingObservation` focus `moisture` sums 7 days of `fieldWeather(...).precipMm` (`scouting.ts:96-121`), and `field-work.ts:1473-1483` returns `precipitationPastSevenDaysMm`. These are observation tools, so the read surface for *field* rain is not entirely empty.

## What is broken or missing for an AI agent

- **F-03 — `cellWeatherInputs` is dead code.** `cellWeatherInputs` (`spatial/weather-field.ts:141-156`) has zero callers in `src/` or `tests/`. The module header states `@intentional-unwired`: "deterministic cell deltas/swaths are reserved for the realism_v1 grid tick and not yet consumed by any tick or tool" (`:11-14`). The persona's "read each cell's weather" has no named production path.
- **Dead/duplicate math.** `grid-tick.ts:431-435` recomputes exactly what `cellWeatherInputs` returns (`precipMm: dayPrecipMm/4 * delta.precipFactor`, `tMinC/tMaxC + delta.tempDeltaC`) instead of calling the helper, so the helper can drift unnoticed. The cell precip factor is independent noise `0.9 + 0.2 * uniform(...)` (`weather-field.ts:112-113`), not a distance-decayed storm.
- **Cells are inside one field, not across fields (F-01/F-02).** Even in `realism_v1`, `cellDelta` addresses `grid/<field>/chunk/...` within a single field and `dayPrecipMm` comes from that field's `local.precipMm` (`grid-tick.ts:760-789`). There is no cross-field cell or convective footprint, so an "adjacent field" never shares a rain cell.
- **Zones get one field-level weather, not per-cell rain.** `advanceAllZones` is called with `localWeather.tMinC/tMaxC` only (`agronomy.ts:1185-1200`); `crop-zones.ts` has no weather/precip import. Zone soil water is not advanced by per-zone rain, and `get_field_status` zone rows contain `yieldPotentialPct` but no rain (stage 1).
- **The live field path ignores the provided profile.** The agronomy call passes no `FieldWeatherProfile` (`agronomy.ts:551-556`), so the elevation/frost-pocket modifiers in `fieldWeather` (`:369-384`) never apply to settlement; they are only reachable from advisory callers that also omit it.
- Rain enters soil at `precipMm / 4` per phase (`agronomy.ts:694-702`), and the wet/dry extremes from stage 2 are unreachable, so the per-cell/per-field differences that do exist are too small to create a flood/dry signal (F-05).

## How to fix

1. Call `cellWeatherInputs(dayPrecipMm, tMin, tMax, delta)` from `grid-tick.ts:431-435` instead of duplicating its body, and delete the inline copy so one formula is authoritative.
2. Feed the correlated convective-cell rain from stage 2 as `dayPrecipMm` (and pass the field's real `locationM`), so neighbouring fields share storm water instead of independent multipliers.
3. Thread per-cell/per-zone precip into `advanceAllZones` (`agronomy.ts:1185-1200`) and expose `cellPrecipMm`/`zoneRainMm` in `get_field_status` zones so an agent can read what it paid to observe.
4. Provide a real `FieldWeatherProfile` from field state (or remove the dead profile branch at `weather.ts:369-384`) so field-level microclimate is either live or honestly documented as reserved.
5. Add a realism-rain integration test asserting two fields within 8.5 km receive correlated rain and that a cell's `precipMm` reaches `waterCellTick`.

## Evidence

Source-verified: `weather-field.ts:1-15,65-156`; `grid-tick.ts:98,390-446,664,760-789`; `agronomy.ts:551-556,694-702,731-743,830-850,1185-1202`; `crop-zones.ts` (no weather import); `scouting.ts:96-121`; `tools/registry/field-work.ts:515-525,1473-1483`; caller grep for `cellWeatherInputs` (definition only). Refs: [[lat.md/weather#Field weather]], [[lat.md/spatial-realism#Grid truth]], [[lat.md/spatial-internals#Cell kernels]].
