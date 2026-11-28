# Step 2 — Draw addressing

Draws are keyed by seed, stream, day, phase and index; the same-seed/day/stream draw is stable and varying any coordinate changes it.

## Evidence

- **source-verified:** `src/farmbench/core/rng.ts#uniform` frames seed+stream as a cached prefix and hashes the day/phase/index suffix; `prefixBytes` at `:149` is the bounded cache.
- **runtime-probed** (fixed seed `'1'`, stream `weather.temperature`, day 100, phase `morning`, index 0):
  ```
  UNIFORM_SAME      true    (same coordinates → same draw)
  UNIFORM_DAY_DIFF  true    (day 100 vs 101 → different draw)
  UNIFORM_STREAM_DIFF true   (weather.temperature vs markets.price → different draw)
  ```
- **source-verified:** `lat.md/simulation.md#Determinism` records `rngPhaseCoordinate` for folding entity identity (year, phase, type, id) into the phase coordinate.

## Proposed work

None. Any new draw site must pass all five coordinates; do not let one domain consume another domain's sequence.
