# Stage: replay determinism

## Claim under test

"A fresh run from the same seed reproduces the recovered state exactly."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Seeded RNG keyed by `(seed, stream, day, phase, index)` (`lat.md/design-decisions.md#Determinism first`). |
| Registration/availability | `src/farmbench/core/rng.ts#RNG_STREAMS`, `uniform`. |
| Handler | Deterministic tick systems run in canonical order (`src/farmbench/engine/tick.ts#runTick:87-120`, `validateSystemOrder:144-163`). |
| Engine mutation | Same seed + same inputs ⇒ same state graph. |
| Scheduler/Night caller | System order validated; duplicates and out-of-order systems throw. |
| Persisted state/invariants | `assertStateInvariants` runs at each validated tick (`tick.ts:116-118`). |
| Observation/alert | `runReplayResume` compares resumed vs uninterrupted `stateHash` (`replay.ts:249-252`). |
| Ledger/NAV | `canonicalHash` is locale-independent and deterministic (`core/canonical.ts:56-64`, `213-215`). |
| Source symbol | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/core/canonical.ts#canonicalHash`. |
| Evidence class | source-verified (not runtime-probed) |

## Trace

1. Nightly harness determinism check exists for day-granularity drivers
   (`lat.md/validity.md#Nightly harness`), requiring equal terminal hashes over double runs.
2. The resume path re-executes the same systems from the same snapshot.
3. Divergence is reported, not silently accepted.

## Verdict

Satisfied by design and by the existing determinism harness. Not re-probed at runtime here.
