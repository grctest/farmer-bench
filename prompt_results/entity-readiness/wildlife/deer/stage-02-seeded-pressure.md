# Stage 2 — Seeded seasonal pressure

## Stage verdict

**Fully functional (source-verified) for determinism and seasonality; runtime replay not re-probed.** `deer` pressure is a pure function of `(seed, fieldId, day, phase/year)` using the dedicated `wildlife` stream and a baseline-free triangular band.

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — function | `wildlifePressure` in [`wildlife.ts`](/workspace/farmer-bench/src/farmbench/engine/wildlife.ts:239). Signature: `(seed: string, clock: SimClock, field: FieldState) => Readonly<Record<string, number>>`. Evidence: `source-verified`. |
| Exposed — stream | `'wildlife'` is declared in `RNG_STREAMS` (`core/rng.ts:74`). The phase coordinate is `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)`; the draw is `uniform(seed, 'wildlife', clock.day, phase, index)` (`wildlife.ts:242-257`). Evidence: `source-verified`. |
| Seeded draw and seasonal band | For each `id` in `WILDLIFE_IDS` (stable insertion order), a non-host crop yields `0`; days outside `vulnerableFromDay..vulnerableToDay` yield `0`; otherwise `seasonal = max(0, 1 - |clock.day - peakDay| / spreadDays)` and `values[id] = Math.round(raw * seasonal * 100) / 100`. For `deer`, this is exactly `day 210`, `spread 150`, window `0..365`. Evidence: `source-verified`. |
| No baseline | There is no additive constant or non-zero floor. A non-season species is genuinely `0`; an all-zero field (fallow or fully out of season) is returned as `0` for every species by `wildlifeObservation` (`wildlife.ts:278-299`). Evidence: `source-verified`. |
| Determinism / isolation | Draws are stateless and addressed by seed, stream, day, phase coordinate and species index; no state is mutated and no shared RNG counter is advanced. The same seed/day/field replays identically; a different seed changes the draw. Evidence: `source-verified`. |
| Observation noise | `wildlifeObservation` computes `truth = wildlifePressure(...)`; if all truth entries are zero it returns zero for every species; otherwise it draws noise on a separate `scout` phase coordinate at indices `20 + index`, uses `(raw - 0.5) * 0.5 * clampedNoise` with `clampedNoise` in `0.5..2`, clamps to `0..1` and rounds to 2 dp. It never returns the truth map. Evidence: `source-verified`. |
| Persistence / caller | Pressure is not persisted; it is recomputed from seed, clock and field. `obs` and status use the same function; `fieldPestQuality`/`wildlifeFieldFactor` use it in the agronomy tick. No scheduler/Night caller is required. Evidence: `source-verified`. |
| Ledger / NAV | Not applicable; no money moves in pressure generation. Evidence: `source-verified`. |

## Exact deer formula

For a corn/corn_early/soybean/alfalfa/wheat stand on day `d`:

```text
raw        = uniform(seed, "wildlife", d, rngPhaseCoordinate(yearIndex, "wildlife", "field", fieldId), deerIndex)
seasonal   = max(0, 1 - |d - 210| / 150)
deer       = round(raw * seasonal * 100) / 100
```

Consequences:

- Day 1: `seasonal = max(0, 1 - 209/150) = 0` → deer pressure `0`.
- Day 210 (peak): `seasonal = 1` → pressure is the seeded uniform draw rounded to 2 dp.
- Day 360: `seasonal = 0`; days 361–365 are `0`.
- A fallow field or a crop outside `deer.crops` returns `0` for deer before the draw.

This matches the prompt formula and `lat.md/precision-agronomy.md#Seeded pressure`.

## Observation noise sample formula

```text
raw_noise  = uniform(seed, "wildlife", d, rngPhaseCoordinate(yearIndex, "wildlife", "scout", fieldId), 20 + deerIndex)
noise      = (raw_noise - 0.5) * 0.5 * clamp(noiseMultiplier, 0.5, 2)
observed   = clamp(round((truth + noise) * 100) / 100, 0, 1)
```

`noiseMultiplier` is fixed to `1` by `scout_wildlife`; a caller-supplied value is echoed under `ignoredArgs`, not applied.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — one pure exported function and one stream. |
| Reachable | Pass — called by the live agronomy tick and observation tools. |
| Executed | Pass by source trace; runtime replay not probed. |
| Effective | Pass — pressure feeds damage and observations. |
| Observable | Pass for noisy pressure; hidden-truth leak is in Stage 3/4 (DEER-02). |
| Settled / durable | Pass — deterministic recomputation, no mutable state. |
| Repeatable / economical | Deterministic by construction; no runtime proof of a 365-day replay. |

## Findings tied to this stage

- None specific to the seeded pressure formula. The published observation path's hidden-truth leak is **DEER-02**.
