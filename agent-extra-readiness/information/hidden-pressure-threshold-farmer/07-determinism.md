# 07 — Determinism

**Intent.** `lat.md/design-decisions.md#Determinism first:9-11` and `lat.md/testing.md#Determinism and parallelism` require bit-identical replays with seed-addressed paths and no wall-clock influence.

**Trace.** `src/farmbench/core/rng.ts#uniform:97-105` → `drawUniform:179-213` hashes framed `(domain, seed, stream, day, phase, index)` with BLAKE2b and reuses a bounded prefix cache keyed by seed+stream. `rngPhaseCoordinate:108-121` serializes `[yearIndex, phase, entityType, entityId]` deterministically. Both `wildlifePressure` and `wildlifeObservation` are pure functions of `(seed, clock, field[, noiseMultiplier])`.

**Observed (`probe-main.ts`).** Two independent builds that each did `createRun({seed})` → 96 × `advance_one_day` → `plant_field(corn)` → scheduler settle → scouting produced:

| Check | Result |
|---|---|
| `sameSeedClockEqual` | `true` |
| `sameSeedHiddenEqual` | `true` — both `{deer 0.34, goose 0.14, crow 0.07, vole 0.02, rabbit 0}` |
| `sameSeedObservationEqual` | `true` — both noisy vectors identical |
| `differentSeedHiddenEqual` | `false` — seed 2 gave `{deer 0.32, goose 0.36, crow 0.21, vole 0.16, rabbit 0}` |
| raw `uniform` coordinate sensitivity | seed/day changes move the draw (stage 1) |

**Verdict.** Works. `--seed 1` reproduces the same pressure and the same noisy sightings; seed 2 diverges as intended. The observed values are identical across clean runs, so an agent's season is replayable.

**Caveat.** Determinism also means repeat scouting on the same day yields the *same* noisy number (stage 3 / F6) — the phase coordinate has no observation counter. That is deterministic but prevents an agent from sampling to reduce uncertainty.

**Fix.** None for replay integrity. Add the observation counter to the noise coordinate when fixing F6; keep it seed-derived so determinism is preserved.
