# Stage 2 — Seeded seasonal pressure

## Stage verdict

**Fully functional (source-verified).** `wildlifePressure` uses the dedicated `wildlife` RNG stream, a seeded uniform draw multiplied by the triangular seasonal band and rounded to 2 dp, with no baseline term, so `vole` is reproducible for a fixed seed and genuinely absent outside its band.

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Stream membership | `RNG_STREAMS` includes `'wildlife'` (`src/farmbench/core/rng.ts:74`). | source-verified |
| Draw addressing | `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)` + `uniform(seed, 'wildlife', clock.day, phase, index)` (`wildlife.ts:239-272`). Index is the species' stable position in `WILDLIFE_IDS` (vole = 3). | source-verified |
| Formula | `raw = uniform(...)`; `seasonal = Math.max(0, 1 - |day - peakDay| / spreadDays)`; `values[id] = Math.round(raw * seasonal * 100) / 100`. No additive baseline. | source-verified |
| Crop gating | If `field.cropStand?.cropId` is not in the profile's `crops` (or `'fallow'` when unplanted), `values[id] = 0` before any draw. Vole hosts: `alfalfa, corn, soybean, potato, sugar_beet`. | source-verified |
| Window gating | If `clock.day < vulnerableFromDay || clock.day > vulnerableToDay`, `values[id] = 0`. Vole window is 0–365, so the `spreadDays` band is the effective seasonal cut. | source-verified |
| Peak-day value | At day 30, `seasonal = 1`, so `pressure = round(raw*100)/100` ∈ [0, 1] at 0.01 resolution. | source-verified |
| Off-band absence | Day 150 has `|150−30| = 120 = spreadDays`, so `seasonal = 0` and `pressure = 0` exactly. Days 1–149 give a positive band of width up to 1. | source-verified |
| Reproducibility | `uniform` is a stateless hash of seed/stream/day/phase/index; the phase coordinate includes `clock.yearIndex`, so a fixed seed reproduces per field and per year, and a new year re-draws. | source-verified |
| Observation noise does not equal pressure | `wildlifeObservation` (`wildlife.ts:278`) draws a second independent uniform at index `20 + index`, adds `(raw−0.5)*0.5*noiseMultiplier` clamped to 0.5–2, clamps to [0,1] and rounds to 2 dp. An all-zero truth returns all-zero (no invented species). | source-verified |

## Source trace

`tick` advances clock (`clock.ts#advancePhase`) → `agronomy` system calls `fieldPestQuality(..., wildlifeFieldFactor(field, completedClock, seed), ...)` (`agronomy.ts:1700`, `:2196`) → `wildlifeFieldFactor` → `wildlifePressure(seed, clock, field)`. `wildlifePressure` has no mutable accumulator; pressure is a pure function of state, so it survives tick/copy semantics without a Night writer.

## Source-derived check (vole)

For a corn field at seed `farmbench` in year 0:

- Day 1: `|1−30| = 29`, band `1 − 29/120 = 0.7583`.
- Day 30: band `1.0`.
- Day 90: band `1 − 60/120 = 0.5`.
- Day 120: band `0.25`.
- Day 149: band `0.0083`.
- Day 150 and later: band `0`.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — pure exported function, no hidden arguments. |
| Reachable | Pass — called from `wildlifeFieldFactor` and from the wildlife tool handlers. |
| Executed | Pass by source trace (no live dispatcher probe). |
| Effective | Pass — pressure feeds damage (Stage 4), observation (Stage 6) and the status surface. |
| Observable | Pass — via scouting estimate and `buildObservation` species readings; exact truth intentionally not published. |
| Settled / durable | Pass — no persisted accumulator; deterministic recomputation. |
| Repeatable / economical | N/A at this stage; note the seasonal window (day 0–149) is narrow relative to a typical row-crop growing season (see Stage 8). |

## Notes

- The prompt references "active days 0–365"; the profile does carry 0–365 as the vulnerability window, but the triangular band with `peakDay 30 / spreadDays 120` makes the effective damage season day 0–149. This is internally consistent (the band is the pressure; the window is a hard outer clamp).
- `wildlifeVulnerableOnDay` (`wildlife.ts:577`) additionally requires `daysPlantedFor(field, clock) >= 0`, i.e. a planted stand, so an unplanted field never carries damage even inside the band.
