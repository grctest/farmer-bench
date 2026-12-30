# Stage 2 — Seeded seasonal pressure

## Scope

Verify `wildlifePressure` uses the dedicated `wildlife` stream and a seeded uniform draw
times the triangular seasonal band `max(0, 1 − |day − 60| / 110)`, rounded to 2 dp,
with no baseline term, so rabbit is reproducible for a fixed seed.

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| `wildlife` stream is a canonical RNG stream | `src/farmbench/core/rng.ts#RNG_STREAMS` (line 74) | source-verified |
| Draw addressed by seed, stream, day, phase, index | `uniform(...)` call at `src/farmbench/engine/wildlife.ts#wildlifePressure` lines 254–258; `rngPhaseCoordinate` at lines 246–251 | source-verified |
| Stable species order | `src/farmbench/engine/wildlife.ts#WILDLIFE_IDS` (line 121) | source-verified |
| Non-host crop yields 0 | `wildlifePressure` lines 252–256 | source-verified |
| Out-of-window days yield 0 | `wildlifePressure` lines 260–269 | source-verified |
| Triangular band, no baseline, 2 dp | `wildlifePressure` lines 270–274 | source-verified |
| Replay determinism | `uniform` is stateless and seed-addressed (`src/farmbench/core/rng.ts`) | source-verified |
| Observation noise is independent | `wildlifeObservation` lines 291–304 uses a `'scout'` phase coordinate and indices 20+ | source-verified |

## Trace

- **Handler / caller**: `scout_wildlife` invoke (`registry/wildlife.ts` lines 68–73)
  calls `wildlifeObservation(field, state.clock, seed, 1)`, which calls
  `wildlifePressure`. `get_wildlife_status` and `wildlifeFieldFactor` also call
  `wildlifePressure`.
- **Engine mutation**: none direct; the noisy values are persisted by
  `recordWildlifeObservation` into `FieldState.wildlife.observations`.
- **Scheduler / Night caller**: none required — the seasonal pressure is derived on
  demand from `state.clock` on every agronomy tick and observation read.
- **Persisted state**: clock + field crop stand + optional `wildlife` seam; pressure
  itself is not persisted (derived).
- **Observation/alert**: `observe.ts#buildObservation` publishes the catalogue with
  per-species `peakDay`, `spreadDays`, `vulnerableFromDay/ToDay`, `damagePerAnimalDay`,
  `economicThreshold` and `flockPhase` from the same profile.
- **Ledger/NAV**: none (pure derived).
- **Invariants**: observation values must be finite in 0..1
  (`invariants-extra.ts` lines 637–646); the pressure draw itself is symmetric and
  reproducible.

## Source arithmetic

For a rabbit host on run day `d ∈ [0, 90]`:

```
raw      = uniform(seed, 'wildlife', day, rngPhaseCoordinate(yearIndex,'wildlife','field',fieldId), 4)
seasonal = max(0, 1 - |d - 60| / 110)
pressure = round(100 * raw * seasonal) / 100
```

`d = 60` gives the maximum band (1.0); `d < 0` or `d > 90` is gated to 0 by the
vulnerable-window check; `d = 0` and `d = 90` give 0.4545 and 0.7273 respectively.

## Gate result

- **Exposed** — Pass (noise keys admitted; see RAB-08).
- **Executed** — Pass (source): seeded, stream-isolated, window-clipped.
- **Observable** — `wildlifeObservation` never returns the hidden draw, and an
  all-zero draw stays exactly zero (`wildlifeObservation` lines 284–290).
- **Repeatable** — Yes by construction for any fixed seed; not runtime-probed.

## Findings

- RAB-06 (Low): the band (`peak 60 ± 110 = −50..170`) is 79 days wider than the
  `0..90` vulnerable window; the window gate hides it at runtime but the profiles
  disagree with each other.
- RAB-08 (Low): `wildlifeObservation` noise spans ±0.25, so a low positive pressure
  can round to 0 and the unseamed-field shortcut then skips seam activation.
