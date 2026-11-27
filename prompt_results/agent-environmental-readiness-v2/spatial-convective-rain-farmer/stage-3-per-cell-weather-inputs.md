# Stage 3 — Per-cell weather inputs

**Design intent.** `lat.md/spatial-realism.md#Grid truth` says rasters hold per-cell layers advanced in dirty chunks; the prompt asks whether cells feed real per-field simulation inputs.

**Exposed / reachable / functional**

- `cellWeatherInputs` (`src/farmbench/engine/spatial/weather-field.ts:140-155`) converts a day-level precip/temp slice plus a `CellWeatherDelta` into per-cell inputs; `cellDelta` (`:96-133`) draws seeded temperature (±0.5 °C) and precip (×[0.9,1.1]) noise and hail/drift masks.
- It is **called in the live realism grid tick**: `src/farmbench/engine/spatial/grid-tick.ts:577`, feeding `waterCellTick` cell moisture (`:581-590`) and thermal quality; the grid tick runs at the tail of the agronomy slot (`agronomy.ts:1299-1309`) but only when `gridTickEnabled(state)` (`grid-tick.ts:291`, `:817`).
- Standard runs allocate no grid (`lat.md/spatial-realism.md:5`), so this path is realism_v1-only by design.

**Broken / missing for an AI agent**

- **No distance decay in the cell path.** `cellDelta.precipFactor` is independent per-cell noise (`weather-field.ts:111-112`); it never calls `convectiveRainCorrelation`, so neighbouring cells are not correlated by distance — they merely share a small ±10% band. The headline mechanic (convective correlation) lives only in `fieldWeather`.
- The cell inputs are hidden: `get_zone_detail` returns zone-level pest/disease/vigour summaries, not cell weather; `buildObservation` publishes zone rollups, not raster truth. An agent cannot read a specific cell's rain.
- Cell weather is realism_v1-gated, while the prompt's persona uses the default standard ruleset (no `--ruleset realism_v1` flag), so the cell-level mechanism is not on the agent's live path.

**Fix.** Derive the cell precip factor from `convectiveRainCorrelation(distanceKm)` (shared with `fieldWeather`), expose bounded cell/zone weather through a read tool, and document the realism_v1 requirement for cell-level exposure.
