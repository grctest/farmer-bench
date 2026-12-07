# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that producers precede consumers, or is the ordering cosmetic?

## Verdict: Not verifiable in this environment (runtime not re-probed); source shows the ordering is real and, for trafficability, reversed.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | season loop |
| Registration/availability | 365-day horizon |
| Handler | `runTick` |
| Engine mutation | deterministic |
| Scheduler/Night caller | `endPhase` (`facade.ts:344`) |
| Persisted state/invariants | run hash |
| Observation/alert | field status |
| Ledger/NAV | via scheduler settlement |
| Source symbol | `src/farmbench/engine/tick.ts:33-50` |
| Evidence class | source-verified; runtime not re-probed |

## Trace and limits

Ordering is not cosmetic: it is the literal iteration order and it is validated (`tick.ts:97`, `144-163`). For the trafficability dependency it is reversed (scheduler index 3 before agronomy index 4). A seeded replay was not run, so the observable drift is not measured. Evidence label: **source-verified**; runtime **not re-probed**.
