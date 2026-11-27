# 01 — Stream isolation

**Intent.** `lat.md/design-decisions.md#Determinism first` and `lat.md/simulation.md#Determinism` require every stochastic path to be seed-addressed through isolated streams; `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure:51` says each seed "addresses its own isolated vertebrate field before any noise or control math applies."

**Trace.** `src/farmbench/core/rng.ts#RNG_STREAMS:72` lists `'wildlife'` as a dedicated canonical stream. `src/farmbench/core/rng.ts#uniform` frames seed, stream, day, `phase` and `index` into a BLAKE2b digest; `rngPhaseCoordinate(yearIndex, 'wildlife', 'field', field.id)` adds year and field identity to `phase`. `src/farmbench/engine/wildlife.ts#wildlifePressure:164-177` uses exactly that coordinate and `uniform(seed, 'wildlife', clock.day, phase, index)`; `wildlifeObservation:197-208` reuses the same stream with a distinct `'scout'` phase coordinate and index offset `20 + index`.

**Observed (`probes/probe-main.ts`, seed 1).** `hasWildlifeStream: true`; `phaseCoordinate: [0,"wildlife","field","F-001"]`; raw `uniform('1','wildlife',210,…,0) = 0.039186592431320943` vs seed 2 `0.11638361292675248` and seed 1 day 211 `0.9411508606575592` — one coordinate change moves the draw, so seed/day/field addressing is real. Two identical seed-1 builds produced identical clock and hidden pressure (stage 7).

**Verdict.** Works. The `wildlife` stream is isolated and seed-addressed by day, year and field; changing the seed or day changes the draw without touching other domains.

**Fix.** None for isolation. The only adjacent defect is that the phase coordinate contains no observation counter, so repeat scouting on one day reuses the identical noise draw — see [03-noisy-sightings.md](03-noisy-sightings.md) and finding F6.
