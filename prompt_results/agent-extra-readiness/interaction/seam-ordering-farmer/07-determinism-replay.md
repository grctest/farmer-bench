# Stage 7 — Determinism replay

**Status: WORKS.** Replays are bit-identical; the defect is semantic, not nondeterminism.
*Evidence: source-verified (full-year hash replay not run).*

`src/farmbench/core/rng.ts#uniform` is stateless and seed/stream/day/phase/index
addressed; `core/canonical.ts#canonicalHash` orders keys by UTF-16 code units.
`tick.ts#validateSystemOrder` and `assertSameSystemSet` guarantee the same slot set on
every replay. `lat.md/simulation.md#Determinism` states this contract.
(committed-artifact + source-verified.)

Because the stale read is a fixed one-slot offset, two identical --seed 1 runs produce
the same (lagged) decisions. Determinism therefore cannot expose the bug — an agent
replaying seasons sees identical but consistently stale scheduling.
