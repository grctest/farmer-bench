# Stream isolation

Checks that RNG streams are addressed by seed/stream/day/phase/index with no cross-domain bleed.

## Documented intent
- `lat.md/simulation.md#Determinism`, `lat.md/architecture.md`: 80 seed-addressed streams, no mutable cursor.

## Current source
- `RNG_STREAMS` declares seed-addressed streams; draws take `(seed, stream, day, phase, index)` arguments. `[source-verified]` (`core/rng.ts`).
- No mutable cursor is present in the stream API; each draw is a pure function of its coordinates. `[source-verified]`.

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**
