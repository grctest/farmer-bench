# Stage 7 — Determinism replay

Replay with the same fixed seed and confirm ordering produces identical results across runs.

## Verdict: Functional (source-verified; not executed)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | tick + RNG |
| Registration/availability | `runTick` |
| Handler | `tick.ts:87-120` |
| Engine mutation | deterministic fold |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | run hash |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/core/rng.ts` (`uniform`, `rngPhaseCoordinate`); `lat.md/simulation.md:25-31` |
| Evidence class | source-verified |

## Trace

Ordering is a fixed array (`tick.ts:33-50`) and RNG draws are stateless and addressed by seed/stream/day/phase/index (`lat.md/simulation.md:29-31`), so the same seed and system set produce the same fold order and the same result. Determinism is a property of the fixed order; it is unaffected by the producer/consumer question in stage 6. No replay was executed here (runtime not re-probed).
