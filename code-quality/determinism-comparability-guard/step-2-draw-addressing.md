# Step 2 — Draw addressing

Confirm each draw is keyed by seed, stream, day, phase, and index so weather on day *d* is stable even if another domain adds or removes a draw.

## Intent from the docs

`lat.md/simulation.md#Determinism` says draws are addressed by seed, stream, day, phase and index "so changing one domain never perturbs another"; `lat.md/design-decisions.md#Resource discipline` notes a bounded prefix cache.

## Addressing implementation

`uniform(seed, stream, day, phase, index)` (`src/farmbench/core/rng.ts:97-105`) delegates to `drawUniform` (`:179-213`), which:

1. Validates coordinates are non-empty, safe, and non-negative (`:186`, `:517-539`).
2. Frames three length-prefixed parts — domain `farmbench-rng-v2-blake2b-64`, seed, stream — via `prefixBytes` (`:147-171`), with a 1,024-entry insertion-order `Map` evicting the oldest (`:127-130,165-169`).
3. Frames the day, phase and index suffix per draw (`:188-203`) and hashes the concatenated bytes with single-vendor `blake2b(..., {dkLen: 8})` (`:205`).
4. Converts the high 53 digest bits to `[0,1)` (`:211-212`).

Because each coordinate is length-prefixed, the encoding is injective: adding a draw at a different phase or index cannot change the bytes of an existing draw. The comment at `:173-178` documents that the cached prefix is byte-identical to hashing all six framed parts at once.

`rngPhaseCoordinate(yearIndex, phase, entityType, entityId)` (`:107-121`) provides a stable string phase coordinate (JSON of `[yearIndex, phase, entityType, entityId]`) so entity- and year-addressed draws are reproducible without index shifting; callers use it for market crop/year coordinates (`markets.ts:384,411`), event ids (`events.ts:142`), and Night finance lots.

## Evidence the addressing is stable

`tests/unit/rng-isolation.test.ts:28-49` draws from every reserved realism stream at a fixed coordinate and asserts `uniform('seed','weather',12,'morning',0)` is unchanged; `:51-65` asserts entity-addressed draws are stable and worker-order independent; `:67-81` locks wave-1 phase coordinates. `tests/unit/core/rng.test.ts` and `tests/unit/core/rng-distributions.test.ts` pin distribution stability. All pass (27/27 across the determinism/parallel/RNG test set — see [step-6](step-6-validation.md)).

Empirical check: the probe in [step-3](step-3-dated-occurrences.md) ran the same seed twice and compared 1,460 per-tick hashes and 365 per-day occurrences; zero diffs. Adding a draw in another domain (realism) does not move standard draws — confirmed by the grid tick's self-gate (`grid-tick.ts:217-223`) and by standard runs having no zone/grid state ([step-5](step-5-ruleset-isolation.md)).

## Candidate gap

`WET_STATE_CACHE` (`weather.ts:197-258`) and `prefixCache` (`rng.ts:127`) are module-level mutable state. They are keyed by seed and their contents are pure functions of the key, so they cannot change a draw's value; eviction only changes recomputation cost. No determinism fix is needed. (Informational — no finding raised.)

## Conclusion

**Draw addressing: PASS.** Every draw is a pure function of five explicit coordinates with injective framing and a bounded, output-neutral cache.
