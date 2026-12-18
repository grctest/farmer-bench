# Stage 5 — Hail swath (seeded contiguous band that reaches quality?)

## Intent from the docs

- `lat.md/weather.md#Field weather` — `hailSwathIntensity` places a seeded band perpendicular
  to storm motion (±3,000 m offset, ±10,000 m along, default 600 m width, minimum 50 m);
  `hailDamageForField` multiplies regional intensity by swath intensity and a per-field risk
  multiplier; outside the swath only a background share applies.
- `lat.md/spatial-internals.md#Cell kernels` — tissue damage is debited into physical quality.
- `lat.md/weather.md` — "Convective rain correlation decays as exp(-d/8.5 km)"; this is a
  **correlation**, not a field-local storm generator (do not claim field-local storms from it).

## What works (source-verified)

- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (:147-193) returns a
  `SwathGeometry` with `centreU`, `halfWidthU`, `peak`, `active`. It is seeded on the `weather`
  stream with phase `grid/<fieldId>/swath` and salts 40/41/42/43; neighbouring fields have
  different id-hashed centroids (`fieldLocationFromId`), so they need not share a hit.
- `cellDelta` maps a cell's `geometry.columnFraction` onto the band:
  `dist = |columnFraction - centreU| / halfWidthU`,
  `hailSwath01 = min(1, max(0, 1-dist) * peak * shelter)` (:280-289). Cells near the seeded
  centre receive a contiguous, smoothly-tapering intensity — not speckle noise.
- The live tick calls `hailSwathForDay` inline once per field/tick
  (`grid-tick.ts:940-947`) and passes the result to `cellDelta` (:1009). The swath value is
  applied to physical quality as `(1 - 0.5*hailSwath01)*(1-damage01)` (:1156-1158), then to the
  `physical` quality channel and the closed `qDay`. Hail activity also marks every chunk dirty
  (`grid-tick.ts:1813-1815`), so the swath actually runs.
- The field-level storm/hail helpers are live too (not dead docs): `agronomy.ts:1775,1791`
  uses `hailSwathIntensity`/`hailDamageForField`, and
  `infrastructure-assets.ts#applyStructureWeatherDamage` uses `hailSwathIntensity` (:1386).

## What is broken or missing for an agent

- **L1 — live hail probability is collapsed to 0/1.** The tick passes
  `input.hailActive ? 1 : 0` as `hailProbability` (`grid-tick.ts#updateDirtyChunks`, :940-944).
  `hailSwathForDay` still draws its geometry roll, but with probability 1 the `roll >= 1` guard
  is never true (uniform is `[0,1)`) and with 0 it is always true. The seeded probability from
  the catalog/event (`events.json` hail 0.20) never shapes the swath; geometry varies only when
  a hail event is already active.
- **L2 — the swath is a full-height column band.** `cellDelta` uses only
  `geometry.columnFraction` (`cellX`-derived column, `weather-field.ts:246-247,282-283`). There
  is no along-row extent and the wind direction only rotates the *centre* offset
  (`hailSwathForDay`, :173-181), not the band itself. Every row of a swath column is hit
  identically — the "band" spans the entire field length, unlike the docs' bounded ±10,000 m
  along-storm extent.
- The per-field `hailRiskMultiplier` is only honoured when the opt-in
  `microclimateGridCouplingEnabled` flag supplies it (`grid-tick.ts:933-935`, from
  `run-config.ts`); by default the grid tick uses id-derived geometry with shelter 1
  (`weather-field.ts:284-288`). This matches `lat.md/weather.md`, which calls the coupling
  opt-in, so it is a documented seam, not a defect.

## How to fix

- L1: pass the field's actual seeded/catalog hail probability into `hailSwathForDay`, e.g.
  derive a per-day `hailProbability` from the event system or weather catalog and thread it
  through `updateDirtyChunks` instead of the boolean `hailActive`. Keep `hailActive` only as the
  dirty-mask trigger.
- L2: give `SwathGeometry` a row/along-axis extent and compute distance in 2-D (a rotated
  rectangle from `windDirectionDeg`), using both `columnFraction` and a row fraction in
  `cellDelta`. Preserve the default-geometry hash unless the feature is explicitly enabled, to
  avoid an unannounced golden change.

## Evidence

- **source-verified** caller chain:
  `grid-tick.ts#applyGridTickToState:1675` (`isEventActive` boolean) →
  `updateDirtyChunks:940` → `weather-field.ts#hailSwathForDay` → `cellDelta:1002` →
  `grid-tick.ts:1156-1158` → `accumulateQualityTick` → `closeNightChunks` →
  `state.gridQuality` → `gridQualityFactorFor`.
- Docs cross-check: `lat.md/weather.md#Field weather`, `lat.md/spatial-internals.md#Cell kernels`.
- **No runtime probe**: swath contiguity and 0/1 probability are read from source, not observed.
